# 🎮 肥鹅美食街 - 活动编辑器

一个用于配置肥鹅美食街游戏活动系统的Web编辑器，支持可视化编辑收藏活动、进度棋盘活动等多种活动类型。

## 📁 项目结构

```
活动编辑器/
├── index.html              # 主页面入口
├── css/
│   └── style.css           # 样式文件
├── js/
│   ├── app.js              # 主应用逻辑
│   ├── components/         # 共享组件
│   │   ├── rewardEditor.js # 奖励编辑器
│   │   └── validator.js    # 配置校验器
│   └── modules/            # 活动模块
│       └── collection.js   # 收藏活动模块
├── templates/              # 配置模板
└── data/                   # 示例数据
```

## 🚀 快速开始

### 方式一：直接打开

1. 打开 `index.html` 文件（推荐使用 Chrome/Edge 浏览器）
2. 即可开始编辑活动配置

### 方式二：本地服务器（推荐）

```bash
# 进入项目目录
cd msjAI/活动编辑器

# 使用 Python 启动本地服务器
python3 -m http.server 8080

# 浏览器访问 http://localhost:8080
```

## 📖 使用指南

### 1. 基础配置

在「基础配置」工作表中设置：

| 字段 | 说明 | 示例 |
|------|------|------|
| 活动ID | 唯一标识符 | Collection_A |
| 解锁等级 | 玩家达到此等级解锁 | 7 |
| 金币积分比 | 1金币 = X积分 | 1 |
| 任务奖励 | 点击编辑奖励 | film1:1,Energy:10 |

### 2. 阶段任务配置

在「阶段任务」工作表中添加任务阶段：

| 字段 | 说明 |
|------|------|
| 阶段ID | 如 Stage_1, Stage_2 |
| 所需积分 | 完成此阶段需要的积分 |
| 奖励 | 完成奖励（可视化编辑） |
| 阶段标识 | 可选的阶段分组标识 |

### 3. AB测试规则

在「AB测试规则」工作表中配置分组：

| 字段 | 说明 |
|------|------|
| 分组ID | 如 Group_A, Group_B |
| 比例 | 玩家分配到该组的百分比 |
| 金币积分比 | 该组特定的积分比例 |

## 💾 导入/导出

### 导入现有配置
1. 点击「📂 导入配置」按钮
2. 选择现有的 `.xlsx` 配置文件
3. 自动解析并填充到编辑器

### 导出配置
1. 点击「💾 导出配置」按钮
2. 下载 `.xlsx` 格式的配置文件
3. 可直接放入游戏配置目录使用

## ✅ 配置校验

点击「✅ 校验配置」按钮，系统会检查：

- **错误**：必填项缺失、数据格式错误、ID重复等
- **警告**：积分未递增、规则不完整等
- **通过**：配置正确，可直接使用

## 🎯 核心功能

### 可视化奖励编辑器
- 告别手敲 `film1:1,Energy:10` 格式
- 下拉选择奖励类型，输入数量
- 支持多奖励组合，一键添加/删除

### 多工作表支持
- 基础配置、阶段任务、AB规则分别管理
- 标签式切换，清晰直观

### 实时校验
- 保存前自动检查配置正确性
- 错误即时提示，避免配置出错

## 🔧 扩展开发

### 添加新活动模块

1. 在 `js/modules/` 下创建模块文件（如 `chessBoard7.js`）

```javascript
const ChessBoard7Module = (function() {
    function getName() { return '进度棋盘活动'; }
    function getTag() { return 'chessBoard7'; }
    
    function render(container) {
        // 渲染模块界面
    }
    
    function getData() {
        // 返回配置数据
    }
    
    function setData(data) {
        // 设置配置数据
    }
    
    return { getName, getTag, render, getData, setData };
})();
```

2. 在 `index.html` 中引入模块

```html
<script src="js/modules/chessBoard7.js"></script>
```

3. 在 `app.js` 中注册模块

```javascript
App.registerModule('chessBoard7', ChessBoard7Module);
```

## 📋 支持的活动类型

| 类型 | 状态 | 说明 |
|------|------|------|
| collection | ✅ 已完成 | 收藏冲刺活动 |
| chessBoard7 | 🚧 开发中 | 进度棋盘活动 |
| weightRace | 📝 计划中 | 负重比赛 |
| OneVsOne | 📝 计划中 | 1v1对决 |
| energyGift | 📝 计划中 | 能量礼物 |

## 🐛 常见问题

**Q: 导入Excel文件后数据不对？**  
A: 确保Excel文件的工作表名称正确（如 `collection`, `collectionTasks`），且第一行为表头。

**Q: 奖励编辑器的类型不够？**  
A: 在 `js/components/rewardEditor.js` 中的 `REWARD_TYPES` 数组中添加新类型。

**Q: 如何备份配置？**  
A: 点击「💾 保存更改」按钮会自动下载JSON格式的备份文件。

## 📝 更新日志

### v1.0.0 (2026-04-23)
- ✅ 收藏活动模块完整支持
- ✅ 可视化奖励编辑器
- ✅ Excel导入/导出
- ✅ 配置校验功能

---

**Made with 🧂 for 肥鹅美食街**
