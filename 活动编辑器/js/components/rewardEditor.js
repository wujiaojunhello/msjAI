/**
 * 全局奖励编辑器组件
 * 将 "film1:1,Energy:10" 格式的奖励字符串转换为可视化编辑器
 */

const RewardEditor = (function() {
    // 奖励类型定义（从 item.xlsx 导出）
    const REWARD_TYPES = [
        { id: 'Coin', name: '金币', icon: '🪙' },
        { id: 'Diamond', name: '钻石', icon: '💎' },
        { id: 'Energy', name: '能量', icon: '⚡' },
        { id: 'SpeedUpCoupon', name: '加速券', icon: '⏩' },
        { id: 'BuildCoin', name: '建造金币', icon: '🏗️' },
        // 影片类型
        { id: 'film1', name: '影片1', icon: '🎬' },
        { id: 'film2', name: '影片2', icon: '🎬' },
        { id: 'film3', name: '影片3', icon: '🎬' },
        { id: 'film4', name: '影片4', icon: '🎬' },
        { id: 'film5', name: '影片5', icon: '🎬' },
        { id: 'film6', name: '影片6', icon: '🎬' },
        // 宝箱类型
        { id: 'CommonChest', name: '普通宝箱', icon: '📦' },
        { id: 'RareChest', name: '稀有宝箱', icon: '🎁' },
        { id: 'EpicChest', name: '史诗宝箱', icon: '💎' },
        // 道具类型
        { id: 'RemoveAds', name: '去广告卡', icon: '🚫' },
        { id: 'DoubleIncome', name: '双倍收益', icon: '2️⃣' },
        { id: 'AutoMerge', name: '自动合成', icon: '🤖' },
    ];

    let currentRewards = [];
    let onConfirmCallback = null;

    /**
     * 解析奖励字符串
     * @param {string} rewardStr - "film1:1,Energy:10"
     * @returns {Array} - [{type: 'film1', amount: 1}, ...]
     */
    function parseRewardString(rewardStr) {
        if (!rewardStr || rewardStr.trim() === '') return [];
        
        const rewards = [];
        const parts = rewardStr.split(',');
        
        for (const part of parts) {
            const match = part.trim().match(/^([^:]+):(\d+)$/);
            if (match) {
                rewards.push({
                    type: match[1],
                    amount: parseInt(match[2], 10)
                });
            }
        }
        
        return rewards;
    }

    /**
     * 生成奖励字符串
     * @param {Array} rewards - [{type: 'film1', amount: 1}, ...]
     * @returns {string} - "film1:1,Energy:10"
     */
    function generateRewardString(rewards) {
        if (!rewards || rewards.length === 0) return '';
        
        return rewards
            .filter(r => r.type && r.amount > 0)
            .map(r => `${r.type}:${r.amount}`)
            .join(',');
    }

    /**
     * 渲染奖励标签（只读显示）
     * @param {string} rewardStr 
     * @returns {string} HTML
     */
    function renderRewardTags(rewardStr) {
        const rewards = parseRewardString(rewardStr);
        if (rewards.length === 0) return '<span class="text-secondary">无奖励</span>';
        
        return rewards.map(r => {
            const typeInfo = REWARD_TYPES.find(t => t.id === r.type) || { name: r.type, icon: '🎁' };
            return `<span class="reward-tag">${typeInfo.icon} ${typeInfo.name} <span class="amount">x${r.amount}</span></span>`;
        }).join('');
    }

    /**
     * 打开奖励编辑器
     * @param {string} rewardStr - 初始奖励字符串
     * @param {Function} onConfirm - 确认回调
     */
    function open(rewardStr, onConfirm) {
        currentRewards = parseRewardString(rewardStr);
        onConfirmCallback = onConfirm;
        renderEditor();
        
        const modal = document.getElementById('reward-modal');
        modal.classList.add('show');
    }

    /**
     * 关闭奖励编辑器
     */
    function close() {
        const modal = document.getElementById('reward-modal');
        modal.classList.remove('show');
        currentRewards = [];
        onConfirmCallback = null;
    }

    /**
     * 渲染编辑器内容
     */
    function renderEditor() {
        const container = document.getElementById('reward-editor');
        container.innerHTML = '';
        
        if (currentRewards.length === 0) {
            container.innerHTML = '<p class="text-secondary" style="text-align:center;padding:20px;">暂无奖励，点击"添加奖励"开始配置</p>';
        } else {
            currentRewards.forEach((reward, index) => {
                const item = createRewardItem(reward, index);
                container.appendChild(item);
            });
        }
    }

    /**
     * 创建单个奖励项
     */
    function createRewardItem(reward, index) {
        const div = document.createElement('div');
        div.className = 'reward-item';
        
        // 类型选择
        const select = document.createElement('select');
        select.className = 'form-control';
        REWARD_TYPES.forEach(type => {
            const option = document.createElement('option');
            option.value = type.id;
            option.textContent = `${type.icon} ${type.name}`;
            if (type.id === reward.type) option.selected = true;
            select.appendChild(option);
        });
        select.addEventListener('change', (e) => {
            currentRewards[index].type = e.target.value;
        });
        
        // 数量输入
        const input = document.createElement('input');
        input.type = 'number';
        input.className = 'form-control';
        input.min = 1;
        input.value = reward.amount;
        input.addEventListener('change', (e) => {
            currentRewards[index].amount = parseInt(e.target.value, 10) || 1;
        });
        
        // 删除按钮
        const deleteBtn = document.createElement('button');
        deleteBtn.className = 'btn btn-danger btn-icon';
        deleteBtn.innerHTML = '🗑️';
        deleteBtn.title = '删除';
        deleteBtn.addEventListener('click', () => {
            currentRewards.splice(index, 1);
            renderEditor();
        });
        
        div.appendChild(select);
        div.appendChild(input);
        div.appendChild(deleteBtn);
        
        return div;
    }

    /**
     * 添加新奖励
     */
    function addReward() {
        currentRewards.push({ type: REWARD_TYPES[0].id, amount: 1 });
        renderEditor();
    }

    /**
     * 确认并返回结果
     */
    function confirm() {
        const result = generateRewardString(currentRewards);
        if (onConfirmCallback) {
            onConfirmCallback(result);
        }
        close();
    }

    // 初始化事件监听
    document.addEventListener('DOMContentLoaded', () => {
        // 关闭按钮
        document.querySelector('#reward-modal .modal-close')?.addEventListener('click', close);
        
        // 取消按钮
        document.getElementById('btn-cancel-reward')?.addEventListener('click', close);
        
        // 确认按钮
        document.getElementById('btn-confirm-reward')?.addEventListener('click', confirm);
        
        // 添加奖励按钮
        document.getElementById('btn-add-reward')?.addEventListener('click', addReward);
    });

    return {
        open,
        close,
        parseRewardString,
        generateRewardString,
        renderRewardTags,
        REWARD_TYPES
    };
})();
