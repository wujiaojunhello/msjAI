/**
 * 肥鹅美食街 - 活动编辑器主应用
 */

const App = (function() {
    // 当前激活的模块
    let currentModule = 'collection';
    
    // 模块注册表
    const modules = {
        collection: CollectionModule
    };
    
    // 模块数据缓存
    const moduleDataCache = {};
    
    // 当前加载的文件路径
    let currentFilePath = null;

    /**
     * 初始化应用
     */
    function init() {
        bindEvents();
        loadModule('collection');
        showMessage('活动编辑器已就绪', 'success');
    }

    /**
     * 绑定全局事件
     */
    function bindEvents() {
        // 导航切换
        document.querySelectorAll('.nav-link').forEach(link => {
            link.addEventListener('click', (e) => {
                e.preventDefault();
                const module = e.target.dataset.module;
                if (module && modules[module]) {
                    switchModule(module);
                } else if (module) {
                    showMessage(`模块 ${module} 正在开发中...`, 'warning');
                }
            });
        });
        
        // 导入按钮
        document.getElementById('btn-import')?.addEventListener('click', () => {
            document.getElementById('file-input').click();
        });
        
        // 文件选择
        document.getElementById('file-input')?.addEventListener('change', handleFileImport);
        
        // 导出按钮
        document.getElementById('btn-export')?.addEventListener('click', handleExport);
        
        // 校验按钮
        document.getElementById('btn-validate')?.addEventListener('click', handleValidate);
        
        // 保存按钮
        document.getElementById('btn-save')?.addEventListener('click', handleSave);
        
        // 校验结果弹窗关闭
        document.querySelector('#validation-modal .modal-close')?.addEventListener('click', closeValidationModal);
        document.getElementById('btn-close-validation')?.addEventListener('click', closeValidationModal);
    }

    /**
     * 切换模块
     */
    function switchModule(moduleName) {
        // 保存当前模块数据
        if (modules[currentModule]) {
            moduleDataCache[currentModule] = modules[currentModule].getData();
        }
        
        // 更新导航状态
        document.querySelectorAll('.nav-link').forEach(link => {
            link.classList.remove('active');
            if (link.dataset.module === moduleName) {
                link.classList.add('active');
            }
        });
        
        // 加载新模块
        currentModule = moduleName;
        loadModule(moduleName);
    }

    /**
     * 加载模块
     */
    function loadModule(moduleName) {
        const module = modules[moduleName];
        if (!module) return;
        
        // 更新标题
        document.getElementById('current-module-title').textContent = module.getName();
        document.getElementById('current-module-tag').textContent = module.getTag();
        
        // 恢复缓存数据
        if (moduleDataCache[moduleName]) {
            module.setData(moduleDataCache[moduleName]);
        }
        
        // 渲染模块
        const container = document.getElementById('editor-container');
        module.render(container);
    }

    /**
     * 处理文件导入
     */
    function handleFileImport(e) {
        const file = e.target.files[0];
        if (!file) return;
        
        const reader = new FileReader();
        reader.onload = (event) => {
            try {
                const data = new Uint8Array(event.target.result);
                const workbook = XLSX.read(data, { type: 'array' });
                
                // 根据当前模块导入
                const module = modules[currentModule];
                if (module && module.importFromExcel) {
                    module.importFromExcel(workbook);
                    loadModule(currentModule);
                    showMessage(`成功导入配置文件：${file.name}`, 'success');
                } else {
                    showMessage('当前模块不支持导入功能', 'error');
                }
            } catch (err) {
                showMessage(`导入失败：${err.message}`, 'error');
            }
        };
        reader.readAsArrayBuffer(file);
        
        // 清空input，允许重复选择同一文件
        e.target.value = '';
    }

    /**
     * 处理导出
     */
    function handleExport() {
        const module = modules[currentModule];
        if (!module || !module.exportToExcel) {
            showMessage('当前模块不支持导出功能', 'error');
            return;
        }
        
        try {
            const workbook = module.exportToExcel();
            const wbout = XLSX.write(workbook, { bookType: 'xlsx', type: 'array' });
            const blob = new Blob([wbout], { type: 'application/octet-stream' });
            
            // 下载文件
            const url = URL.createObjectURL(blob);
            const a = document.createElement('a');
            a.href = url;
            a.download = `${module.getTag()}_config.xlsx`;
            document.body.appendChild(a);
            a.click();
            document.body.removeChild(a);
            URL.revokeObjectURL(url);
            
            showMessage('配置文件已导出', 'success');
        } catch (err) {
            showMessage(`导出失败：${err.message}`, 'error');
        }
    }

    /**
     * 处理校验
     */
    function handleValidate() {
        const module = modules[currentModule];
        if (!module) return;
        
        // 收集当前数据
        const data = module.getData();
        
        // 执行校验
        const results = Validator.validate(currentModule, data);
        
        // 显示结果
        const resultsHtml = Validator.renderResults(results);
        document.getElementById('validation-results').innerHTML = resultsHtml;
        
        // 打开弹窗
        document.getElementById('validation-modal').classList.add('show');
        
        // 显示消息
        if (results.valid) {
            showMessage('校验通过！', 'success');
        } else {
            showMessage(`发现 ${results.errors.length} 个错误，请检查`, 'error');
        }
    }

    /**
     * 关闭校验弹窗
     */
    function closeValidationModal() {
        document.getElementById('validation-modal').classList.remove('show');
    }

    /**
     * 处理保存
     */
    function handleSave() {
        const module = modules[currentModule];
        if (!module) return;
        
        // 收集并缓存数据
        const data = module.getData();
        moduleDataCache[currentModule] = data;
        
        // 同时导出到JSON文件（可选）
        const jsonStr = JSON.stringify(data, null, 2);
        const blob = new Blob([jsonStr], { type: 'application/json' });
        
        const url = URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url;
        a.download = `${module.getTag()}_backup.json`;
        document.body.appendChild(a);
        a.click();
        document.body.removeChild(a);
        URL.revokeObjectURL(url);
        
        showMessage('配置已保存并生成备份文件', 'success');
    }

    /**
     * 显示消息
     */
    function showMessage(message, type = 'info') {
        const area = document.getElementById('message-area');
        const msgDiv = document.createElement('div');
        msgDiv.className = `message ${type}`;
        
        const icon = type === 'success' ? '✅' : type === 'error' ? '❌' : type === 'warning' ? '⚠️' : 'ℹ️';
        msgDiv.innerHTML = `${icon} ${message}`;
        
        area.appendChild(msgDiv);
        
        // 3秒后自动消失
        setTimeout(() => {
            msgDiv.remove();
        }, 3000);
    }

    /**
     * 注册新模块
     */
    function registerModule(name, module) {
        modules[name] = module;
    }

    return {
        init,
        registerModule,
        showMessage
    };
})();

// 启动应用
document.addEventListener('DOMContentLoaded', () => {
    App.init();
});
