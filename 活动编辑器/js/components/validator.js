/**
 * 配置校验器组件
 * 校验活动配置数据的正确性和完整性
 */

const Validator = (function() {
    // 校验规则定义
    const RULES = {
        // 基础校验规则
        required: (value, fieldName) => {
            if (value === undefined || value === null || value === '') {
                return { valid: false, message: `${fieldName} 不能为空` };
            }
            return { valid: true };
        },
        
        number: (value, fieldName) => {
            if (value === undefined || value === null || value === '') return { valid: true };
            const num = Number(value);
            if (isNaN(num)) {
                return { valid: false, message: `${fieldName} 必须是数字` };
            }
            return { valid: true };
        },
        
        positiveInt: (value, fieldName) => {
            if (value === undefined || value === null || value === '') return { valid: true };
            const num = parseInt(value, 10);
            if (isNaN(num) || num < 0) {
                return { valid: false, message: `${fieldName} 必须是非负整数` };
            }
            return { valid: true };
        },
        
        positiveNumber: (value, fieldName) => {
            if (value === undefined || value === null || value === '') return { valid: true };
            const num = Number(value);
            if (isNaN(num) || num < 0) {
                return { valid: false, message: `${fieldName} 必须是非负数` };
            }
            return { valid: true };
        },
        
        idFormat: (value, fieldName) => {
            if (!value) return { valid: true };
            // ID格式：字母数字下划线，不能以数字开头
            if (!/^[a-zA-Z_][a-zA-Z0-9_]*$/.test(value)) {
                return { valid: false, message: `${fieldName} 格式错误：只能包含字母、数字、下划线，且不能以数字开头` };
            }
            return { valid: true };
        },
        
        rewardFormat: (value, fieldName) => {
            if (!value) return { valid: true };
            const parts = value.split(',');
            for (const part of parts) {
                if (!/^[a-zA-Z0-9_]+:\d+$/.test(part.trim())) {
                    return { valid: false, message: `${fieldName} 格式错误：应为 "类型:数量,类型:数量" 格式` };
                }
            }
            return { valid: true };
        },
        
        jsonFormat: (value, fieldName) => {
            if (!value) return { valid: true };
            try {
                JSON.parse(value);
                return { valid: true };
            } catch (e) {
                return { valid: false, message: `${fieldName} JSON格式错误：${e.message}` };
            }
        }
    };

    /**
     * 执行单个字段校验
     */
    function validateField(value, rules, fieldName) {
        const errors = [];
        
        for (const rule of rules) {
            const ruleFunc = typeof rule === 'string' ? RULES[rule] : rule;
            if (!ruleFunc) continue;
            
            const result = ruleFunc(value, fieldName);
            if (!result.valid) {
                errors.push(result.message);
            }
        }
        
        return errors;
    }

    /**
     * 校验收藏活动配置
     */
    function validateCollection(data) {
        const results = {
            errors: [],
            warnings: [],
            valid: true
        };
        
        // 校验 collection 基础配置
        if (data.collection) {
            const collection = data.collection;
            
            // ID校验
            const idErrors = validateField(collection.id, ['required', 'idFormat'], '活动ID');
            results.errors.push(...idErrors);
            
            // 等级校验
            const levelErrors = validateField(collection.openLevel, ['required', 'positiveInt'], '解锁等级');
            results.errors.push(...levelErrors);
            
            // 金币积分比
            const ratioErrors = validateField(collection.coin2Point, ['required', 'positiveNumber'], '金币积分比');
            results.errors.push(...ratioErrors);
            
            // 奖励校验
            if (collection.rewards) {
                const rewardErrors = validateField(collection.rewards, ['rewardFormat'], '任务奖励');
                results.errors.push(...rewardErrors);
            }
        }
        
        // 校验 collectionTasks 任务配置
        if (data.collectionTasks && data.collectionTasks.length > 0) {
            const taskIds = new Set();
            
            data.collectionTasks.forEach((task, index) => {
                // 检查阶段ID重复
                if (task.stageId) {
                    if (taskIds.has(task.stageId)) {
                        results.errors.push(`任务列表：第${index + 1}行阶段ID "${task.stageId}" 重复`);
                    }
                    taskIds.add(task.stageId);
                }
                
                // 校验所需积分
                const pointErrors = validateField(task.needPoint, ['required', 'positiveInt'], `任务${index + 1}所需积分`);
                results.errors.push(...pointErrors);
                
                // 校验奖励
                if (task.rewards) {
                    const rewardErrors = validateField(task.rewards, ['rewardFormat'], `任务${index + 1}奖励`);
                    results.errors.push(...rewardErrors);
                }
            });
            
            // 检查积分递增
            for (let i = 1; i < data.collectionTasks.length; i++) {
                const prev = parseInt(data.collectionTasks[i - 1].needPoint, 10) || 0;
                const curr = parseInt(data.collectionTasks[i].needPoint, 10) || 0;
                if (curr <= prev) {
                    results.warnings.push(`任务列表：第${i + 1}行所需积分(${curr})不大于前一阶段(${prev})`);
                }
            }
        } else {
            results.warnings.push('任务列表为空');
        }
        
        // 校验 collectionRule AB测试规则
        if (data.collectionRule && data.collectionRule.length > 0) {
            data.collectionRule.forEach((rule, index) => {
                const ratioErrors = validateField(rule.ratio, ['required', 'positiveInt'], `规则${index + 1}比例`);
                results.errors.push(...ratioErrors);
            });
        }
        
        results.valid = results.errors.length === 0;
        return results;
    }

    /**
     * 通用校验函数
     */
    function validate(moduleType, data) {
        switch (moduleType) {
            case 'collection':
                return validateCollection(data);
            default:
                return {
                    errors: [],
                    warnings: [`暂不支持 ${moduleType} 类型的校验`],
                    valid: true
                };
        }
    }

    /**
     * 渲染校验结果
     */
    function renderResults(results) {
        let html = '';
        
        if (results.errors.length > 0) {
            html += `
                <div class="validation-result error">
                    <h4>❌ 发现 ${results.errors.length} 个错误</h4>
                    <ul>
                        ${results.errors.map(e => `<li>• ${e}</li>`).join('')}
                    </ul>
                </div>
            `;
        }
        
        if (results.warnings.length > 0) {
            html += `
                <div class="validation-result warning">
                    <h4>⚠️ ${results.warnings.length} 个警告</h4>
                    <ul>
                        ${results.warnings.map(w => `<li>• ${w}</li>`).join('')}
                    </ul>
                </div>
            `;
        }
        
        if (results.errors.length === 0 && results.warnings.length === 0) {
            html += `
                <div class="validation-result success">
                    <h4>✅ 校验通过，配置正确！</h4>
                </div>
            `;
        }
        
        return html;
    }

    return {
        validate,
        validateField,
        renderResults,
        RULES
    };
})();
