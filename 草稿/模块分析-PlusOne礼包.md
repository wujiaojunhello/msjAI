# 模块分析-PlusOne礼包

## 1. 系统概述

PlusOne(+1)礼包是一种"买一送N"的付费礼包系统。玩家购买第一个礼包后,可以免费领取后续多个礼包。礼包可以关联特定活动(如挖宝游戏),在活动期间触发。

## 2. 核心功能

### 2.1 礼包结构
- **购买礼包**: 第一个礼包需要付费购买
- **免费礼包**: 购买后可领取后续多个免费礼包
- **组数配置**: 支持2个或3个一组

### 2.2 两种模式
- **常驻模式**: 通过解锁条件触发,与活动无关
- **活动模式**: 关联特定活动(如挖宝),在活动期间触发

### 2.3 活动模式特性
- **触发时机**: 活动开始后满足条件触发
- **持续时间**: 独立倒计时,可能短于活动总时长
- **购买CD**: 购买后有CD时间,CD结束后可再次触发

## 3. 代码实现

### 3.1 核心文件
| 文件路径 | 功能说明 |
|---------|---------|
| `plusOne/PlusOneActivity.ts` | 活动主逻辑 |
| `plusOne/PlusOneEntrance.ts` | 入口组件 |
| `plusOne/PlusOneUtil.ts` | 工具类 |
| `plusOne/PlusOneWindow.ts` | 礼包窗口 |

### 3.2 活动触发逻辑
```typescript
public async triggerGift() {
    // 检查是否在CD中
    if (this.actData.resetTime > UserMgr.serverTime / 1000) {
        return;
    }
    
    // 检查礼包是否未结束
    if (this.actData.startTime + duration + buyCd > now && !isAllRewarded) {
        return;
    }
    
    // 检查活动剩余时间是否足够
    if (this.untilEndAt < availabelTime) {
        return;
    }
    
    // 触发礼包
    await this.tryInit();
    Eventbus.emit(EventType.PlusOne_RefreshActGift);
}
```

### 3.3 领取逻辑
```typescript
private async onClickGet(event, customEventData) {
    const index: number = customEventData; // 0=购买, 1/2=免费
    
    if (!this.isPaid && index > 0) {
        // 未购买时提示锁定
        TipManager.Toast({ title: i18nManager.getLabel('oneplus_lock') });
        return;
    }
    
    // 发送领取请求
    let resp = await OpOGiftService.reward({ aid: aid, id: giftId });
    
    // 播放解锁动画
    if (index == 0 && resp) {
        this.showLockAnim = true;
        this.onData();
    }
}
```

## 4. 配置依赖

| 配置表 | 说明 |
|-------|------|
| `PlusOneInfo` | 活动配置(ID、关联活动、持续时间、购买CD、解锁条件) |
| `PlusOneGift` | 礼包配置(rgID、所属系列、内容、价格) |

### 4.1 数据结构
```typescript
PlusOneInfo: {
  activityID: string;   // 活动配置ID
  activity: string;     // 关联活动(空=常驻, "diggame"=挖宝等)
  duration: number;     // 礼包持续时长(秒)
  buyCd: number;        // 购买后CD(秒)
  availabelTime: number;// 触发所需的最少活动剩余时间
  unlock: string[];     // 解锁条件
}

PlusOneGift: {
  rgID: number;         // 礼包ID
  seriesBelong: number; // 所属系列ID
  content: Map<string, number>; // 奖励内容
  price: Map<string, number>;   // 价格(仅第一个有效)
}
```

## 5. 与其他系统交互

| 系统 | 交互方式 |
|-----|---------|
| 支付系统 | GameService.shopBuyGift 购买礼包 |
| 奖励服务 | OpOGiftService.reward 领取免费礼包 |
| 挖宝活动 | 在挖宝活动期间触发 PlusOneActivity.triggerGift |
| 活动管理器 | 注册为 GlobalActType.onePlusOne |

## 6. 数据结构

### 6.1 服务端数据
```typescript
OpOGift: {
  giftId: number;       // 当前系列ID
  startTime: number;    // 开始时间
  resetTime: number;    // 重置时间(CD结束时间)
  paid: Map<rgID, boolean>;     // 已购买标记
  rewarded: Map<rgID, boolean>; // 已领取标记
}
```

## 7. 界面表现

### 7.1 入口
- 常驻入口显示在主页
- 活动入口显示在活动界面
- 倒计时标签

### 7.2 窗口
- 两种布局: 2个一组 / 3个一组
- 第一个礼包: 显示价格,购买按钮
- 后续礼包: 显示"免费",锁定状态
- 解锁动画: 锁打开特效
- 领取按钮: 黄色(可领) / 绿色(免费)

## 8. 注意事项

1. 常驻礼包和活动礼包是分开配置的
2. 购买后播放解锁动画才能领取后续礼包
3. 活动模式要考虑活动结束时间和礼包持续时间的取小值
4. 挖宝模式的礼包结束时间不超过挖宝活动结束时间
5. 购买CD期间不可再次触发新礼包
