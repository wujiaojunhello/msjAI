# IAA广告系统（In-App Advertising）模块分析文档

> 文档定位：基于代码深度分析的策划视角文档
> 更新时间：2026-04-21
> 代码基准：`mergecook/client/assets/Script/game/module/iaa/` & `framework/manager/IaaManager.ts`

---

## 一、系统概述

### 1.1 系统定位

IAA广告系统是肥鹅美食街的核心商业化收入来源之一，通过激励视频广告为玩家提供额外资源获取途径，同时为游戏创造广告收入。

| 职责 | 说明 |
|------|------|
| **广告展示** | 管理激励视频的加载、展示和回调 |
| **奖励发放** | 广告观看完成后发放对应奖励 |
| **频次控制** | 控制每日广告观看次数上限 |
| **分享降级** | 广告不可用时支持分享作为降级方案 |
| **序列控制** | 分享与广告的交替序列控制 |

### 1.2 系统架构

```
┌─────────────────────────────────────────────────────────────┐
│                        IAA广告系统                            │
├─────────────┬─────────────┬─────────────┬───────────────────┤
│   管理层     │   表现层    │   平台层    │     配置层        │
├─────────────┼─────────────┼─────────────┼───────────────────┤
│ IaaManager  │   ADsItem   │  platform   │  ads.xlsx         │
│(广告管理器)  │ (广告项UI)  │ (平台适配)  │  AdType枚举       │
├─────────────┼─────────────┼─────────────┼───────────────────┤
│ShareOrAdBtn │             │  preload    │                   │
│(分享/广告)   │             │  showVideo  │                   │
└─────────────┴─────────────┴─────────────┴───────────────────┘
```

### 1.3 广告类型

| 广告类型 | 说明 | 典型场景 |
|----------|------|----------|
| **Energy** | 体力广告 | 体力不足时获取额外体力 |
| **Coin** | 金币广告 | 金币不足时获取额外金币 |
| **SpeedUp** | 加速广告 | 加速烹饪/建造等操作 |
| **Revive** | 复活广告 | 小游戏失败后复活 |
| **Reward** | 通用奖励广告 | 各种通用奖励场景 |

---

## 二、核心模块详解

### 2.1 IaaManager（广告管理器）

**定位**：广告系统的核心管理器，封装了广告预加载、展示、回调等全生命周期管理

**核心属性**：

```typescript
public isVideoRunning: boolean = false;   // 是否正在播放视频
public videoAdReady: number = 0;          // 视频准备状态：-1获取中, 0失败, 1成功
public adSeq: number = 1;                 // 分享/视频序列（1-4分享，3-4视频）
```

**核心方法**：

| 方法 | 说明 | 代码要点 |
|------|------|----------|
| `isAvailable(type)` | 检查广告是否可用 | 检查解锁条件+次数限制 |
| `Redeem(adType)` | 领取广告奖励 | 调用服务端接口发放奖励 |
| `showVideoAd()` | 播放激励视频 | 完整的播放流程控制 |
| `preloadVideoAd()` | 预加载视频广告 | 提升广告展示成功率 |
| `shareOrVideo()` | 分享或视频 | 根据序列决定分享或广告 |
| `share()` | 执行分享 | 平台分享功能封装 |

**广告可用性检查**（核心逻辑）：

```typescript
public isAvailable(type: config.AdType): boolean {
    // 1. 检查全局广告开关
    if (GameConfig.switches.closead) {
        return false;
    }
    
    // 2. 检查解锁条件
    const adsConf = config.AdsItem.getByType(type);
    if (!UnlockUtil.CheckUnlock(adsConf.unlock)) {
        return false;
    }
    
    // 3. 检查次数限制
    const counter = UserMgr.role.adCount.get(type) ?? 0;
    return counter < adsConf.dailyLimit;
}
```

**奖励领取**：

```typescript
public async Redeem(adType: config.AdType): Promise<boolean> {
    // 调用服务端接口
    const resp = await GameService.ads({adType: adType, adValue: 0});
    
    if (resp.code) {
        TipManager.Toast({ title: resp.error });
        return false;
    } else {
        // 展示奖励
        RewardManager.ShowRewards(resp.getData().rewards);
        return true;
    }
}
```

**激励视频播放流程**：

```typescript
public async showVideoAd(cb: (ok, use?) => void, type: string, shareType: string, 
                         forceVideo: boolean, canShare: boolean) {
    // 1. 检查是否正在播放
    if (this.isVideoRunning) return;
    
    // 2. 检查网络状态
    if (NetworkManager.wsDelegate.connectionState != WebSocketClientState.Running) {
        TipManager.Toast({ title: i18nManager.getLabel("tip_NetError") });
        return;
    }
    
    // 3. 显示加载中
    platform.loading.show({ title: i18nManager.getLabel("tip_dealing"), isShowMask: true });
    
    // 4. 等待广告加载完成
    while (this.videoAdReady == -1) {
        await delay(30);
    }
    
    // 5. 播放广告
    platform.ad.video.show({
        id: this.adId,
        onPlayStart: () => { /* 播放开始 */ },
        onFinishClose: () => { 
            // 广告看完
            this.adSeq++;
            if (this.adSeq >= 5) this.adSeq = 1;
            showCallback(true);
        },
        onQuitClose: () => { 
            // 广告未看完
            TipManager.Toast({ title: i18nManager.getLabel("tip_finishAd") });
            showCallback(false);
        },
        onPlayFail: showFail.bind(this),
    });
}
```

**广告预加载**：

```typescript
public async preloadVideoAd() {
    if (!GameConfig.hasAd) return;
    
    this.videoAdReady = -1;  // 标记为获取中
    let suc = await this.preloadVideoOnce();
    
    if (!suc) {
        this.videoAdReady = 0;  // 失败
    } else {
        this.videoAdReady = 1;  // 成功
    }
}

public async preloadVideoOnce(): Promise<boolean> {
    return new Promise((resolve, reject) => {
        platform.ad.video.preload({ id: this.adId }).then(() => {
            Log.warn('激励视频预加载成功');
            resolve(true);
        }).catch((err) => {
            Log.warn('激励视频预加载失败');
            resolve(false);
        });
    });
}
```

**分享或视频序列**：

```typescript
public async shareOrVideo(cb: (ok, use?) => void, shareType: string, videoType: string, 
                          forceVideo: boolean = false, canShare: boolean = false) {
    // 非强制视频模式：根据序列决定分享或视频
    if (!forceVideo) {
        // adSeq: 1-2分享, 3-4视频
        if (!GameConfig.isProd || this.adSeq == 1 || this.adSeq == 2) {
            this.share(cb, shareType, true);
            return;
        }
    }
    
    // 调试模式直接成功
    if (CC_DEBUG || !GameConfig.isProd) {
        cb && cb(true);
    } else {
        this.showVideoAd(cb, videoType, shareType, forceVideo, canShare);
    }
}
```

---

### 2.2 ADsItem（广告项UI组件）

**定位**：广告奖励项的视觉表现和交互处理

**核心功能**：

| 功能 | 说明 |
|------|------|
| **奖励展示** | 显示广告可获得的奖励 |
| **次数展示** | 显示今日剩余广告次数 |
| **按钮状态** | 根据广告可用性显示/隐藏 |
| **点击处理** | 处理广告观看和奖励领取 |

**属性配置**：

```typescript
@property({type: ItemList, displayName:"奖励"})
rewards: ItemList = null;

@property({type: cc.Enum(config.AdType), displayName:"广告类型"})
adsType: config.AdType = config.AdType.Energy;

@property({type: cc.Label, displayName:"广告剩余次数"})
adCount: cc.Label = null;

@property({type:ShareOrAdButton,displayName:"广告按钮"})
shareOrAd: ShareOrAdButton = null;
```

**视图渲染**：

```typescript
protected renderView() {
    if (iaa.isAvailable(this.adsType)) {
        this.showView();
        
        // 配置分享/广告按钮
        this.shareOrAd.onData({
            shareType: 'default',
            videoType: ''+config.AdType[this.adsType],
            beforeCallback: this.onBefore.bind(this),
            callback: this.onClick.bind(this),
        });
        
        // 显示奖励
        if (this.rewards) {
            this.rewards.onDataConfig(config.AdsItem.getByType(this.adsType)?.rewards);
        }
        
        // 显示剩余次数
        if (this.adCount) {
            const total = config.AdsItem.getByType(this.adsType)?.dailyLimit;
            const count = UserMgr.role.adCount.get(this.adsType) ?? 0;
            this.adCount.string = i18nManager.getLabel("shopItem_count", total - count);
        }
    } else {
        this.hideView();
    }
}
```

**点击前检查**：

```typescript
public onBefore(): boolean {
    // 1. 检查广告是否可用
    if (!iaa.isAvailable(this.adsType)) {
        return false;
    }
    
    // 2. 防止重复点击
    if (this._netting) {
        TipManager.Toast({ title: i18nManager.getLabel("common_wait") });
        return false;
    } else {
        // 锁定点击1秒，避免广告加载慢导致拉起多个
        ShareOrAdButton.lockClick(1);
        Eventbus.emit(EventType.AdsBegin, { adType: this.adsType });
        return true;
    }
}
```

**点击回调**：

```typescript
@Safe
@LockAsync
public async onClick(succeed: boolean) {
    if (succeed) {
        this._netting = true;
        await iaa.Redeem(this.adsType);  // 领取奖励
        this._netting = false;
        this.renderView();  // 刷新视图
        Eventbus.emit(EventType.AdsSucceed, { adType: this.adsType });
    } else {
        Eventbus.emit(EventType.AdsFailed, { adType: this.adsType });
    }
}
```

---

### 2.3 ShareOrAdButton（分享/广告按钮）

**定位**：统一处理分享和广告的按钮组件，支持多种模式

**按钮类型**：

| 类型 | 说明 | 使用场景 |
|------|------|----------|
| `SHARE` | 纯分享 | 无广告配置的场景 |
| `AD` | 纯广告 | 强制广告场景 |
| `SHARE_OR_AD` | 分享或广告（按序列） | 默认场景 |
| `AD_FIRST` | 广告优先 | 优先展示广告 |

**序列逻辑**（SHARE_OR_AD）：

```typescript
// adSeq: 1-2分享, 3-4视频
this._isAd = (PlatformUtil.adSeq == 3 || PlatformUtil.adSeq == 4);
this._adIcon.active = this._isAd;
this._shareIcon.active = !this._isAd;
```

**点击处理**：

```typescript
onClickBtn() {
    if (this.lock) return;
    if (ShareOrAdButton.sLock) return;
    
    switch (this.shareOrAdType) {
        case ShareOrAdType.SHARE:
            this.onJustShare();
            break;
        case ShareOrAdType.AD:
            this.onJustAd();
            break;
        case ShareOrAdType.SHARE_OR_AD:
            this.onShareOrAd();
            break;
        case ShareOrAdType.AD_FIRST:
            this.onAdFirst();
            break;
    }
}
```

**纯广告模式**：

```typescript
onJustAd() {
    if (this._data.beforeCallback && !this._data.beforeCallback()) return;
    
    let cb: Function = async (succ: boolean, useAdcard: boolean) => {
        this._data.callback && this._data.callback(succ, useAdcard);
    }
    
    PlatformUtil.shareOrVideo(cb.bind(this), this._data.shareType, 
        this._data.videoType || 'default', true, false, this.tgaParam);
}
```

**分享或广告模式**：

```typescript
onShareOrAd() {
    if (this._data.beforeCallback && !this._data.beforeCallback()) return;
    
    let cb: Function = async (succ: boolean, useAdcard: boolean) => {
        this._data.callback && this._data.callback(succ, useAdcard);
    }
    
    // forceVideo=false, canShare=false
    PlatformUtil.shareOrVideo(cb.bind(this), this._data.shareType, 
        this._data.videoType || 'default', false, false, this.tgaParam);
}
```

**全局点击锁定**：

```typescript
private static sLock: boolean = false;

public static lockClick(lockTime: number = 0.2) {
    if (!this.sLock) {
        this.sLock = true;
        let clock = TimerManager.addClock("shareOrAdButtonLock", lockTime);
        clock.registCallBack(this, () => this.sLock = false);
    }
}
```

---

## 三、配置表分析

### 3.1 ads.xlsx（广告配置）

| 字段 | 类型 | 代码中访问 | 说明 |
|------|------|------------|------|
| `type` | enum | `config.AdType` | 广告类型枚举 |
| `rewards` | Map | `adsConf.rewards` | 广告奖励配置 |
| `dailyLimit` | int | `adsConf.dailyLimit` | 每日次数上限 |
| `unlock` | string[] | `adsConf.unlock` | 解锁条件 |
| `description` | string | - | 广告描述 |

**广告类型枚举**（config.AdType）：

```typescript
enum AdType {
    Energy = 1,      // 体力广告
    Coin = 2,        // 金币广告
    SpeedUp = 3,     // 加速广告
    Revive = 4,      // 复活广告
    Reward = 5,      // 通用奖励广告
    // ... 其他类型
}
```

**奖励配置格式**：

```typescript
// rewards 字段格式：{物品类型:数量}
{
    "Energy": 20,    // 20体力
    "Coin": 100,     // 100金币
}
```

---

## 四、关键机制详解

### 4.1 分享/广告序列机制

**序列规则**：

```
adSeq = 1 → 分享
adSeq = 2 → 分享
adSeq = 3 → 广告
adSeq = 4 → 广告
adSeq = 5 → 重置为1
```

**序列推进时机**：
- 分享成功/失败后
- 广告看完关闭后
- 广告未看完关闭后

**代码实现**：

```typescript
// 分享成功
let succCb = async () => {
    this.adSeq++;
    if (this.adSeq >= 5) this.adSeq = 1;
    cb && cb(true);
};

// 广告看完
onFinishClose: () => {
    this.adSeq++;
    if (this.adSeq >= 5) this.adSeq = 1;
    showCallback(true);
}
```

### 4.2 广告预加载机制

**预加载时机**：
1. 游戏启动后
2. 每次广告播放完成后

**预加载流程**：

```
preloadVideoAd()
├── 检查 GameConfig.hasAd
├── 设置 videoAdReady = -1（获取中）
├── 调用 platform.ad.video.preload()
├── 成功：videoAdReady = 1
└── 失败：videoAdReady = 0
```

**播放时检查**：

```typescript
const showVideo = () => {
    if (this.videoAdReady != 1) {
        showFail(i18nManager.getLabel("tip_NoAd"));
        return;
    }
    // ... 播放广告
}
```

### 4.3 广告失败降级机制

**失败场景**：
1. 广告未加载成功
2. 网络异常
3. 广告播放失败

**降级策略**：

```typescript
let showFail = (err) => {
    this.isVideoRunning = false;
    TipManager.Toast({ title: i18nManager.getLabel("tip_NoAd") });
    
    // 如果不是强制广告，或允许分享，则降级为分享
    if (!forceVideo || canShare) {
        this.share(cb, shareType, true);
    } else {
        showCallback(false);
    }
}
```

### 4.4 频次控制机制

**服务端存储**：

```typescript
// UserMgr.role.adCount: Map<config.AdType, number>
// 存储各类型广告今日已观看次数
```

**次数检查**：

```typescript
const counter = UserMgr.role.adCount.get(type) ?? 0;
return counter < adsConf.dailyLimit;
```

**次数刷新**：
- 每日0点重置（服务端控制）
- 客户端通过 `EventType.DayRefresh` 事件刷新

---

## 五、事件系统

| 事件 | 触发时机 | 参数 |
|------|----------|------|
| `AdsBegin` | 开始播放广告 | `{ adType: config.AdType }` |
| `AdsSucceed` | 广告播放成功 | `{ adType: config.AdType }` |
| `AdsFailed` | 广告播放失败 | `{ adType: config.AdType }` |
| `DayRefresh` | 每日刷新 | - |

**事件监听示例**：

```typescript
@EventbusBind(EventType.AdsSucceed)
onAdsSucceed({adType}: {adType: config.AdType}) {
    if (adType === config.AdType.Energy) {
        // 体力广告成功后的特殊处理
    }
}
```

---

## 六、与外部系统的交互

### 6.1 与平台层的关系

```
IaaManager ←→ platform.ad.video
    ↓              ↓
  调用接口      平台SDK
    ↓              ↓
  播放控制    实际播放
```

**平台接口**：
- `platform.ad.video.preload()` - 预加载广告
- `platform.ad.video.show()` - 播放广告
- `platform.share.shareMsg()` - 分享功能

### 6.2 与奖励系统的关系

```
ADsItem.onClick(succeed)
    ↓
iaa.Redeem(adType)
    ↓
GameService.ads()
    ↓
服务端发放奖励
    ↓
RewardManager.ShowRewards()
```

### 6.3 与体力系统的关系

- **体力广告**：`config.AdType.Energy`
- **成功监听**：`EventType.AdsSucceed` 中处理
- **体力刷新**：广告成功后刷新体力显示

---

## 七、配置检查清单

| 检查项 | 说明 | 重要性 |
|--------|------|--------|
| 广告类型枚举 | AdType 枚举值与配置一致 | 高 |
| 奖励配置 | rewards 格式正确 | 高 |
| 次数限制 | dailyLimit 合理 | 中 |
| 解锁条件 | unlock 条件可达成 | 中 |
| 多语言 | 提示语已配置 | 低 |

---

## 八、总结

IAA广告系统是肥鹅美食街商业化收入的重要组成部分，具有以下设计特点：

1. **激励视频为主**：仅使用激励视频，不影响玩家体验
2. **分享降级**：广告不可用时自动降级为分享
3. **序列控制**：分享与广告交替出现，平衡收入与体验
4. **频次控制**：每日次数上限防止过度广告
5. **预加载机制**：提前加载广告提升展示成功率
6. **多类型支持**：支持体力、金币等多种广告类型

**代码亮点**：
- 完整的广告生命周期管理
- 灵活的分享/广告切换机制
- 完善的错误处理和降级策略
- 与平台层的良好封装

---

*文档结束*
