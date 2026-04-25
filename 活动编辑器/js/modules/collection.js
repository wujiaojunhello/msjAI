/**
 * 收藏活动 (Collection) 配置模块
 */

const CollectionModule = (function() {
    // 模块数据
    let moduleData = {
        collection: {},
        collectionTasks: [],
        collectionRule: [],
        collectionProTasks: [],
        collectionProRule: []
    };
    
    // 当前激活的工作表
    let activeSheet = 'collection';
    
    // 编辑中的任务索引
    let editingTaskIndex = -1;

    /**
     * 获取模块名称
     */
    function getName() {
        return '收藏冲刺活动';
    }

    /**
     * 获取模块标签
     */
    function getTag() {
        return 'collection';
    }

    /**
     * 渲染主界面
     */
    function render(container) {
        container.innerHTML = `
            <!-- 工作表切换标签 -->
            <div class="sheet-tabs">
                <button class="sheet-tab ${activeSheet === 'collection' ? 'active' : ''}" data-sheet="collection">
                    📋 基础配置
                </button>
                <button class="sheet-tab ${activeSheet === 'collectionTasks' ? 'active' : ''}" data-sheet="collectionTasks">
                    📊 阶段任务
                </button>
                <button class="sheet-tab ${activeSheet === 'collectionRule' ? 'active' : ''}" data-sheet="collectionRule">
                    🧪 AB测试规则
                </button>
                <button class="sheet-tab ${activeSheet === 'collectionProTasks' ? 'active' : ''}" data-sheet="collectionProTasks">
                    ⭐ Pro版本任务
                </button>
            </div>
            
            <!-- 工作表内容 -->
            <div class="sheet-content" id="sheet-content">
                ${renderSheetContent()}
            </div>
        `;
        
        // 绑定工作表切换事件
        container.querySelectorAll('.sheet-tab').forEach(tab => {
            tab.addEventListener('click', () => {
                activeSheet = tab.dataset.sheet;
                render(container);
            });
        });
        
        // 绑定表单事件
        bindFormEvents(container);
    }

    /**
     * 渲染工作表内容
     */
    function renderSheetContent() {
        switch (activeSheet) {
            case 'collection':
                return renderCollectionSheet();
            case 'collectionTasks':
                return renderTasksSheet();
            case 'collectionRule':
                return renderRuleSheet();
            case 'collectionProTasks':
                return renderProTasksSheet();
            default:
                return renderCollectionSheet();
        }
    }

    /**
     * 渲染基础配置工作表
     */
    function renderCollectionSheet() {
        const data = moduleData.collection;
        
        return `
            <div class="card">
                <div class="card-header">
                    <h3>📋 收藏活动基础配置</h3>
                </div>
                <div class="card-body">
                    <div class="form-row">
                        <div class="form-group">
                            <label>活动ID <span class="required">*</span></label>
                            <input type="text" class="form-control" id="col-id" 
                                value="${data.id || ''}" placeholder="如：Collection_A">
                        </div>
                        <div class="form-group">
                            <label>解锁等级 <span class="required">*</span></label>
                            <input type="number" class="form-control" id="col-openLevel" 
                                value="${data.openLevel || ''}" min="1" placeholder="如：7">
                        </div>
                    </div>
                    
                    <div class="form-row">
                        <div class="form-group">
                            <label>金币积分比 <span class="required">*</span> <span class="hint">1金币 = X积分</span></label>
                            <input type="number" class="form-control" id="col-coin2Point" 
                                value="${data.coin2Point || ''}" step="0.1" placeholder="如：1">
                        </div>
                        <div class="form-group">
                            <label>活动类型</label>
                            <select class="form-control" id="col-type">
                                <option value="default" ${data.type === 'default' ? 'selected' : ''}>默认</option>
                                <option value="pro" ${data.type === 'pro' ? 'selected' : ''}>Pro版本</option>
                            </select>
                        </div>
                    </div>
                    
                    <div class="form-row">
                        <div class="form-group">
                            <label>任务奖励 <span class="hint">点击编辑</span></label>
                            <div class="form-control" id="col-rewards-display" style="cursor:pointer;min-height:40px;display:flex;align-items:center;">
                                ${RewardEditor.renderRewardTags(data.rewards)}
                            </div>
                            <input type="hidden" id="col-rewards" value="${data.rewards || ''}">
                        </div>
                    </div>
                    
                    <div class="form-row">
                        <div class="form-group">
                            <label>活动标题 <span class="hint">i18n多语言键</span></label>
                            <input type="text" class="form-control" id="col-title" 
                                value="${data.title || ''}" placeholder="如：ts,i18n">
                        </div>
                        <div class="form-group">
                            <label>活动描述 <span class="hint">i18n多语言键</span></label>
                            <input type="text" class="form-control" id="col-desc" 
                                value="${data.desc || ''}" placeholder="如：ts,i18n">
                        </div>
                    </div>
                    
                    <div class="form-row">
                        <div class="form-group">
                            <label>开始对话 <span class="hint">对话配置ID</span></label>
                            <input type="text" class="form-control" id="col-startDialog" 
                                value="${data.startDialog || ''}" placeholder="如：dlgid_1">
                        </div>
                        <div class="form-group">
                            <label>结束对话 <span class="hint">对话配置ID</span></label>
                            <input type="text" class="form-control" id="col-endDialog" 
                                value="${data.endDialog || ''}" placeholder="如：dlgid_2">
                        </div>
                    </div>
                    
                    <div class="form-row">
                        <div class="form-group">
                            <label>额外数据 <span class="hint">JSON格式</span></label>
                            <textarea class="form-control" id="col-extra" rows="3" 
                                placeholder='{"key": "value"}'>${data.extra || ''}</textarea>
                        </div>
                    </div>
                </div>
            </div>
        `;
    }

    /**
     * 渲染阶段任务工作表
     */
    function renderTasksSheet() {
        const tasks = moduleData.collectionTasks;
        
        let tableRows = '';
        tasks.forEach((task, index) => {
            tableRows += `
                <tr data-index="${index}">
                    <td>${task.stageId || ''}</td>
                    <td>${task.needPoint || ''}</td>
                    <td>${RewardEditor.renderRewardTags(task.rewards)}</td>
                    <td>${task.phase || ''}</td>
                    <td class="actions">
                        <button class="btn btn-secondary btn-sm btn-edit-task" data-index="${index}">编辑</button>
                        <button class="btn btn-danger btn-sm btn-delete-task" data-index="${index}">删除</button>
                    </td>
                </tr>
            `;
        });
        
        return `
            <div class="card">
                <div class="card-header">
                    <h3>📊 阶段任务配置</h3>
                    <button class="btn btn-primary btn-sm" id="btn-add-task">➕ 添加任务</button>
                </div>
                <div class="card-body">
                    <table class="data-table">
                        <thead>
                            <tr>
                                <th>阶段ID</th>
                                <th>所需积分</th>
                                <th>奖励</th>
                                <th>阶段标识</th>
                                <th>操作</th>
                            </tr>
                        </thead>
                        <tbody>
                            ${tableRows || '<tr><td colspan="5" style="text-align:center;color:#999;">暂无任务，点击"添加任务"开始配置</td></tr>'}
                        </tbody>
                    </table>
                </div>
            </div>
            
            <!-- 任务编辑表单（默认隐藏） -->
            <div class="card" id="task-edit-card" style="display:none;">
                <div class="card-header">
                    <h3>${editingTaskIndex >= 0 ? '✏️ 编辑任务' : '➕ 添加任务'}</h3>
                </div>
                <div class="card-body">
                    <div class="form-row">
                        <div class="form-group">
                            <label>阶段ID <span class="required">*</span></label>
                            <input type="text" class="form-control" id="task-stageId" placeholder="如：Stage_1">
                        </div>
                        <div class="form-group">
                            <label>所需积分 <span class="required">*</span></label>
                            <input type="number" class="form-control" id="task-needPoint" min="1" placeholder="如：100">
                        </div>
                    </div>
                    
                    <div class="form-row">
                        <div class="form-group">
                            <label>任务奖励 <span class="hint">点击编辑</span></label>
                            <div class="form-control" id="task-rewards-display" style="cursor:pointer;min-height:40px;display:flex;align-items:center;">
                                <span class="text-secondary">点击配置奖励</span>
                            </div>
                            <input type="hidden" id="task-rewards">
                        </div>
                        <div class="form-group">
                            <label>阶段标识</label>
                            <input type="text" class="form-control" id="task-phase" placeholder="如：phase1">
                        </div>
                    </div>
                    
                    <div class="form-row">
                        <button class="btn btn-secondary" id="btn-cancel-task">取消</button>
                        <button class="btn btn-primary" id="btn-save-task">保存任务</button>
                    </div>
                </div>
            </div>
        `;
    }

    /**
     * 渲染AB测试规则工作表
     */
    function renderRuleSheet() {
        const rules = moduleData.collectionRule;
        
        let tableRows = '';
        rules.forEach((rule, index) => {
            tableRows += `
                <tr data-index="${index}">
                    <td>${rule.group || ''}</td>
                    <td>${rule.ratio || ''}%</td>
                    <td>${rule.coin2Point || ''}</td>
                    <td>${rule.type || ''}</td>
                    <td class="actions">
                        <button class="btn btn-secondary btn-sm btn-edit-rule" data-index="${index}">编辑</button>
                        <button class="btn btn-danger btn-sm btn-delete-rule" data-index="${index}">删除</button>
                    </td>
                </tr>
            `;
        });
        
        return `
            <div class="card">
                <div class="card-header">
                    <h3>🧪 AB测试规则配置</h3>
                    <button class="btn btn-primary btn-sm" id="btn-add-rule">➕ 添加规则</button>
                </div>
                <div class="card-body">
                    <table class="data-table">
                        <thead>
                            <tr>
                                <th>分组ID</th>
                                <th>比例(%)</th>
                                <th>金币积分比</th>
                                <th>类型</th>
                                <th>操作</th>
                            </tr>
                        </thead>
                        <tbody>
                            ${tableRows || '<tr><td colspan="5" style="text-align:center;color:#999;">暂无规则</td></tr>'}
                        </tbody>
                    </table>
                </div>
            </div>
        `;
    }

    /**
     * 渲染Pro版本任务工作表
     */
    function renderProTasksSheet() {
        return `
            <div class="card">
                <div class="card-header">
                    <h3>⭐ Pro版本任务配置</h3>
                </div>
                <div class="card-body">
                    <div class="empty-state">
                        <div class="empty-state-icon">🚧</div>
                        <h3>功能开发中</h3>
                        <p>Pro版本任务配置将与普通任务配置类似</p>
                    </div>
                </div>
            </div>
        `;
    }

    /**
     * 绑定表单事件
     */
    function bindFormEvents(container) {
        // 基础配置 - 奖励编辑
        const rewardsDisplay = container.querySelector('#col-rewards-display');
        if (rewardsDisplay) {
            rewardsDisplay.addEventListener('click', () => {
                const currentValue = container.querySelector('#col-rewards').value;
                RewardEditor.open(currentValue, (newValue) => {
                    container.querySelector('#col-rewards').value = newValue;
                    rewardsDisplay.innerHTML = RewardEditor.renderRewardTags(newValue);
                });
            });
        }
        
        // 任务相关事件
        if (activeSheet === 'collectionTasks') {
            bindTaskEvents(container);
        }
        
        // AB规则相关事件
        if (activeSheet === 'collectionRule') {
            bindRuleEvents(container);
        }
    }

    /**
     * 绑定任务相关事件
     */
    function bindTaskEvents(container) {
        // 添加任务
        container.querySelector('#btn-add-task')?.addEventListener('click', () => {
            editingTaskIndex = -1;
            document.getElementById('task-edit-card').style.display = 'block';
            document.getElementById('task-stageId').value = '';
            document.getElementById('task-needPoint').value = '';
            document.getElementById('task-rewards').value = '';
            document.getElementById('task-phase').value = '';
            document.getElementById('task-rewards-display').innerHTML = '<span class="text-secondary">点击配置奖励</span>';
        });
        
        // 编辑任务
        container.querySelectorAll('.btn-edit-task').forEach(btn => {
            btn.addEventListener('click', (e) => {
                const index = parseInt(e.target.dataset.index);
                const task = moduleData.collectionTasks[index];
                editingTaskIndex = index;
                
                document.getElementById('task-edit-card').style.display = 'block';
                document.getElementById('task-stageId').value = task.stageId || '';
                document.getElementById('task-needPoint').value = task.needPoint || '';
                document.getElementById('task-rewards').value = task.rewards || '';
                document.getElementById('task-phase').value = task.phase || '';
                document.getElementById('task-rewards-display').innerHTML = RewardEditor.renderRewardTags(task.rewards);
            });
        });
        
        // 删除任务
        container.querySelectorAll('.btn-delete-task').forEach(btn => {
            btn.addEventListener('click', (e) => {
                const index = parseInt(e.target.dataset.index);
                if (confirm('确定要删除这个任务吗？')) {
                    moduleData.collectionTasks.splice(index, 1);
                    render(document.getElementById('editor-container'));
                }
            });
        });
        
        // 任务奖励编辑
        const taskRewardsDisplay = container.querySelector('#task-rewards-display');
        if (taskRewardsDisplay) {
            taskRewardsDisplay.addEventListener('click', () => {
                const currentValue = container.querySelector('#task-rewards').value;
                RewardEditor.open(currentValue, (newValue) => {
                    container.querySelector('#task-rewards').value = newValue;
                    taskRewardsDisplay.innerHTML = RewardEditor.renderRewardTags(newValue);
                });
            });
        }
        
        // 取消编辑
        container.querySelector('#btn-cancel-task')?.addEventListener('click', () => {
            document.getElementById('task-edit-card').style.display = 'none';
            editingTaskIndex = -1;
        });
        
        // 保存任务
        container.querySelector('#btn-save-task')?.addEventListener('click', () => {
            const task = {
                stageId: document.getElementById('task-stageId').value,
                needPoint: document.getElementById('task-needPoint').value,
                rewards: document.getElementById('task-rewards').value,
                phase: document.getElementById('task-phase').value
            };
            
            if (!task.stageId || !task.needPoint) {
                alert('请填写必填项：阶段ID和所需积分');
                return;
            }
            
            if (editingTaskIndex >= 0) {
                moduleData.collectionTasks[editingTaskIndex] = task;
            } else {
                moduleData.collectionTasks.push(task);
            }
            
            render(document.getElementById('editor-container'));
        });
    }

    /**
     * 绑定规则相关事件
     */
    function bindRuleEvents(container) {
        // 添加规则
        container.querySelector('#btn-add-rule')?.addEventListener('click', () => {
            moduleData.collectionRule.push({
                group: `Group_${moduleData.collectionRule.length + 1}`,
                ratio: 50,
                coin2Point: 1,
                type: 'default'
            });
            render(document.getElementById('editor-container'));
        });
        
        // 删除规则
        container.querySelectorAll('.btn-delete-rule').forEach(btn => {
            btn.addEventListener('click', (e) => {
                const index = parseInt(e.target.dataset.index);
                if (confirm('确定要删除这条规则吗？')) {
                    moduleData.collectionRule.splice(index, 1);
                    render(document.getElementById('editor-container'));
                }
            });
        });
    }

    /**
     * 从表单收集数据
     */
    function collectData() {
        if (activeSheet === 'collection') {
            moduleData.collection = {
                id: document.getElementById('col-id')?.value || '',
                openLevel: document.getElementById('col-openLevel')?.value || '',
                coin2Point: document.getElementById('col-coin2Point')?.value || '',
                type: document.getElementById('col-type')?.value || 'default',
                rewards: document.getElementById('col-rewards')?.value || '',
                title: document.getElementById('col-title')?.value || '',
                desc: document.getElementById('col-desc')?.value || '',
                startDialog: document.getElementById('col-startDialog')?.value || '',
                endDialog: document.getElementById('col-endDialog')?.value || '',
                extra: document.getElementById('col-extra')?.value || ''
            };
        }
        
        return moduleData;
    }

    /**
     * 设置数据
     */
    function setData(data) {
        moduleData = {
            collection: data.collection || {},
            collectionTasks: data.collectionTasks || [],
            collectionRule: data.collectionRule || [],
            collectionProTasks: data.collectionProTasks || [],
            collectionProRule: data.collectionProRule || []
        };
    }

    /**
     * 获取数据
     */
    function getData() {
        return collectData();
    }

    /**
     * 导出为Excel格式
     */
    function exportToExcel() {
        const data = getData();
        const workbook = {
            Sheets: {},
            SheetNames: []
        };
        
        // collection 工作表
        if (data.collection && Object.keys(data.collection).length > 0) {
            const wsData = [
                ['id', 'openLevel', 'coin2Point', 'type', 'rewards', 'title', 'desc', 'startDialog', 'endDialog', 'extra'],
                [
                    data.collection.id,
                    data.collection.openLevel,
                    data.collection.coin2Point,
                    data.collection.type,
                    data.collection.rewards,
                    data.collection.title,
                    data.collection.desc,
                    data.collection.startDialog,
                    data.collection.endDialog,
                    data.collection.extra
                ]
            ];
            workbook.Sheets['collection'] = XLSX.utils.aoa_to_sheet(wsData);
            workbook.SheetNames.push('collection');
        }
        
        // collectionTasks 工作表
        if (data.collectionTasks && data.collectionTasks.length > 0) {
            const wsData = [
                ['stageId', 'needPoint', 'rewards', 'phase'],
                ...data.collectionTasks.map(t => [t.stageId, t.needPoint, t.rewards, t.phase])
            ];
            workbook.Sheets['collectionTasks'] = XLSX.utils.aoa_to_sheet(wsData);
            workbook.SheetNames.push('collectionTasks');
        }
        
        // collectionRule 工作表
        if (data.collectionRule && data.collectionRule.length > 0) {
            const wsData = [
                ['group', 'ratio', 'coin2Point', 'type'],
                ...data.collectionRule.map(r => [r.group, r.ratio, r.coin2Point, r.type])
            ];
            workbook.Sheets['collectionRule'] = XLSX.utils.aoa_to_sheet(wsData);
            workbook.SheetNames.push('collectionRule');
        }
        
        return workbook;
    }

    /**
     * 从Excel导入
     */
    function importFromExcel(workbook) {
        const newData = {
            collection: {},
            collectionTasks: [],
            collectionRule: []
        };
        
        // 解析 collection
        if (workbook.Sheets['collection']) {
            const jsonData = XLSX.utils.sheet_to_json(workbook.Sheets['collection'], { header: 1 });
            if (jsonData.length >= 2) {
                const headers = jsonData[0];
                const values = jsonData[1];
                headers.forEach((header, index) => {
                    newData.collection[header] = values[index] !== undefined ? String(values[index]) : '';
                });
            }
        }
        
        // 解析 collectionTasks
        if (workbook.Sheets['collectionTasks']) {
            const jsonData = XLSX.utils.sheet_to_json(workbook.Sheets['collectionTasks'], { header: 1 });
            if (jsonData.length >= 2) {
                const headers = jsonData[0];
                for (let i = 1; i < jsonData.length; i++) {
                    const row = jsonData[i];
                    const task = {};
                    headers.forEach((header, index) => {
                        task[header] = row[index] !== undefined ? String(row[index]) : '';
                    });
                    newData.collectionTasks.push(task);
                }
            }
        }
        
        // 解析 collectionRule
        if (workbook.Sheets['collectionRule']) {
            const jsonData = XLSX.utils.sheet_to_json(workbook.Sheets['collectionRule'], { header: 1 });
            if (jsonData.length >= 2) {
                const headers = jsonData[0];
                for (let i = 1; i < jsonData.length; i++) {
                    const row = jsonData[i];
                    const rule = {};
                    headers.forEach((header, index) => {
                        rule[header] = row[index] !== undefined ? String(row[index]) : '';
                    });
                    newData.collectionRule.push(rule);
                }
            }
        }
        
        setData(newData);
        return newData;
    }

    return {
        getName,
        getTag,
        render,
        getData,
        setData,
        exportToExcel,
        importFromExcel
    };
})();
