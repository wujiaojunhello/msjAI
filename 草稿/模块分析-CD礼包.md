# 模块分析-CD礼包

## 1. 系统概述

CD礼包(Cooldown Gift)是在玩家发射器进入CD状态时触发的限时礼包。当棋盘上有足够数量的发射器同时进入CD时,触发CD礼包,提供立即恢复发射器或获得道具的选择。

## 2. 核心功能

### 2.1 触发条件
- **CD发射器数量**: 棋盘上进入CD的发射器数量达到配置阈值
- **每日次数**: 有每日触发次数上限
- **解锁条件**: 需要解锁指定等级的抽屉

### 2.2 礼包内容
- 钻石礼包: 包含钻石
- 道具礼包: 包含体力、道具等
- 礼包内容根据配置随机或固定

### 2.3 新手引导
- 首次触发时提供引导道具
- 在特定抽屉解锁时触发引导

## 3. 代码实现

### 3.1 核心文件
| 文件路径 | 功能说明 |
|---------|---------|
| `gift/cdGift/CdGiftEntrance.ts` | 礼包入口组件 |
| `gift/cdGift/CdGiftUtil.ts` | 工具类,触发检测和数据管理 |
| `gift/cdGift/CdGiftWindow.ts` | 礼包购买窗口 |

### 3.2 触发检测逻辑
```typescript
public static checkCdGiftAvailable(): boolean {
    // 1. 检查每日次数
    const dailyCount = CdGiftUtil.GetGiftData()?.todayCount ?? 0;
    if (dailyCount >= CdGiftUtil.DailyLimit) return false;
    
    // 2. 检查是否在主棋盘
    if (board.boardType != BoardType.main) return false;
    
    // 3. 检查解锁条件
    if (!UnlockUtil.CheckUnlock(["UnlockDrawer"+minDrawer])) return false;
    
    // 4. 检查CD发射器数量
    let inCDCount = 0;
    board.forEachAvailableOnBoard(cell => {
        if (cell.isInCD) inCDCount++;
    });
    return inCDCount >= CdGiftUtil.TriggerNum;
}
```

### 3.3 事件监听
```typescript
public static init() {
    // 监听发射器CD事件
    Eventbus.on(EventType.BoardItemCDStart, this.onBoardItemCd, this);
    // 监听新一天开始
    Eventbus.on(EventType.LastDayEnd, this.onNewDayBegin, this);
    // 监听日刷新
    Eventbus.on(EventType.DayRefresh, this.onDayEndRefresh, this);
}
```

## 4. 配置依赖

| 配置表 | 说明 |
|-------|------|
| `CDGiftConfig` | 基础配置(每日次数、触发数量、最小抽屉等级、引导抽屉ID) |
| `CDGiftList` | 礼包配置(goodsId、名称、内容、价格、折扣标签) |
| `ExtType.cDGiftTutorial` | 引导完成标记 |

### 4.1 配置项
```typescript
CDGiftConfig: {
  dailyTimes: number;    // 每日触发次数上限
  triggerNum: number;    // 触发所需的CD发射器数量
  minDrawer: number;     // 最小解锁抽屉等级
  tutorialDrawer: number;// 触发引导的抽屉ID
}
```

## 5. 与其他系统交互

| 系统 | 交互方式 |
|-----|---------|
| 发射器系统 | EventType.BoardItemCDStart 监听CD事件 |
| 解锁系统 | UnlockUtil.CheckUnlock 检查解锁条件 |
| 支付系统 | GameService.shopBuyGift 购买礼包 |
| 合成系统 | MergeController.Board 获取棋盘数据 |

## 6. 数据结构

### 6.1 服务端数据
```typescript
CdGift: {
  id: number;         // 当前礼包商品ID
  expireTime: number; // 过期时间戳
  todayCount: number; // 今日已触发次数
}
```

## 7. 界面表现

### 7.1 入口
- 动态创建的入口节点
- 根据礼包类型显示不同Spine动画
  - 钻石礼包: `idle` 动画
  - 道具礼包: `idle2` 动画

### 7.2 窗口
- 两种背景样式(钻石/道具)
- 道具列表
- 倒计时
- 折扣标签

## 8. 注意事项

1. 每日次数在日刷新时重置
2. 必须在主棋盘才触发
3. 引导道具免费发放,不计入礼包触发
4. 倒计时使用本地计时器管理
