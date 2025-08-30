// Мобильное приложение для создания приемки в МойСклад
class MoyskladApp {
    constructor() {
        this.selectedDate = null;
        this.selectedShipment = null;
        this.shipmentsData = [];
        this.deferredPrompt = null;
        
        // CORS прокси для GitHub Pages
        this.corsProxy = "https://cors-anywhere.herokuapp.com/";
        this.moyskladBaseUrl = "https://api.moysklad.ru/api/remap/1.2";
        
        this.init();
    }
    
    init() {
        this.setupServiceWorker();
        this.setupInstallPrompt();
        this.setDate(0); // Устанавливаем сегодняшнюю дату по умолчанию
        this.log('Приложение запущено');
        
        // Проверяем доступность CORS прокси
        this.checkCorsProxy();
    }
    
    async checkCorsProxy() {
        try {
            const response = await fetch(this.corsProxy + 'https://httpbin.org/get');
            if (response.ok) {
                this.log('CORS прокси доступен');
            } else {
                this.log('CORS прокси недоступен, используем альтернативные методы');
                this.setupAlternativeMethods();
            }
        } catch (error) {
            this.log('CORS прокси недоступен: ' + error.message);
            this.setupAlternativeMethods();
        }
    }
    
    setupAlternativeMethods() {
        // Альтернативные методы для работы с API
        this.log('Настройка альтернативных методов...');
        
        // Добавляем кнопку для ручного ввода данных
        this.addManualDataInput();
    }
    
    addManualDataInput() {
        const content = document.querySelector('.content');
        if (!content) return;
        
        const manualSection = document.createElement('div');
        manualSection.className = 'manual-section';
        manualSection.innerHTML = `
            <div class="section-title">📝 Ручной ввод данных (для тестирования)</div>
            <div style="background: #f8f9fa; border-radius: 12px; padding: 15px; margin: 20px 0;">
                <p style="color: #666; margin-bottom: 15px;">
                    <strong>⚠️ Внимание:</strong> Приложение работает на GitHub Pages и не может 
                    напрямую обращаться к API МойСклад из-за CORS ограничений.
                </p>
                <p style="color: #666; margin-bottom: 15px;">
                    Для полноценной работы используйте локальную версию или настройте прокси-сервер.
                </p>
                <div style="display: grid; grid-template-columns: 1fr 1fr; gap: 10px;">
                    <button onclick="app.showDemoData()" class="date-btn" style="background: #28a745; color: white;">
                        🎯 Показать демо-данные
                    </button>
                    <button onclick="app.showLocalSetup()" class="date-btn" style="background: #007bff; color: white;">
                        🔧 Настройка локально
                    </button>
                </div>
            </div>
        `;
        
        // Вставляем после кнопки поиска
        const searchBtn = document.getElementById('searchBtn');
        if (searchBtn && searchBtn.parentNode) {
            searchBtn.parentNode.insertBefore(manualSection, searchBtn.nextSibling);
        }
    }
    
    showDemoData() {
        this.log('Показ демо-данных...');
        
        // Создаем демо-данные для тестирования
        this.shipmentsData = [
            {
                id: 'demo-1',
                name: 'Отгрузка №001',
                moment: '2025-09-10T10:00:00',
                agent: { name: 'ООО "Демо Контрагент"' },
                sum: 1500000
            },
            {
                id: 'demo-2',
                name: 'Отгрузка №002',
                moment: '2025-09-10T14:30:00',
                agent: { name: 'ИП Иванов' },
                sum: 750000
            },
            {
                id: 'demo-3',
                name: 'Отгрузка №003',
                moment: '2025-09-10T16:45:00',
                agent: { name: 'ООО "Тестовая компания"' },
                sum: 2200000
            }
        ];
        
        this.displayShipments();
        this.log('Демо-данные загружены');
    }
    
    showLocalSetup() {
        this.log('Инструкция по локальной настройке...');
        
        const instructions = `
            <div style="background: #e3f2fd; border: 1px solid #2196F3; border-radius: 12px; padding: 20px; margin: 20px 0;">
                <h3 style="color: #1976D2; margin-top: 0;">🔧 Настройка локального сервера</h3>
                <p><strong>Для полноценной работы с API МойСклад:</strong></p>
                <ol style="text-align: left; color: #333;">
                    <li>Скачайте проект на компьютер</li>
                    <li>Запустите: <code>python server.py</code></li>
                    <li>Откройте: <code>http://localhost:8000</code></li>
                    <li>Или используйте ngrok для публичного доступа</li>
                </ol>
                <p style="color: #666; font-size: 14px;">
                    Локальный сервер обходит CORS ограничения и может работать с API МойСклад.
                </p>
            </div>
        `;
        
        // Показываем инструкции
        const content = document.querySelector('.content');
        if (content) {
            const existingInstructions = content.querySelector('.local-instructions');
            if (existingInstructions) {
                existingInstructions.remove();
            }
            
            const instructionsDiv = document.createElement('div');
            instructionsDiv.className = 'local-instructions';
            instructionsDiv.innerHTML = instructions;
            
            const searchBtn = document.getElementById('searchBtn');
            if (searchBtn && searchBtn.parentNode) {
                searchBtn.parentNode.insertBefore(instructionsDiv, searchBtn.nextSibling);
            }
        }
    }
    
    setupServiceWorker() {
        if ('serviceWorker' in navigator) {
            navigator.serviceWorker.register('sw.js')
                .then(registration => {
                    this.log('Service Worker зарегистрирован');
                })
                .catch(error => {
                    this.log('Ошибка регистрации Service Worker: ' + error);
                });
        }
    }
    
    setupInstallPrompt() {
        window.addEventListener('beforeinstallprompt', (e) => {
            e.preventDefault();
            this.deferredPrompt = e;
            this.showInstallPrompt();
        });
    }
    
    showInstallPrompt() {
        const prompt = document.getElementById('installPrompt');
        if (prompt) {
            prompt.style.display = 'block';
        }
    }
    
    installApp() {
        if (this.deferredPrompt) {
            this.deferredPrompt.prompt();
            this.deferredPrompt.userChoice.then((choiceResult) => {
                if (choiceResult.outcome === 'accepted') {
                    this.log('Приложение установлено на домашний экран');
                }
                this.deferredPrompt = null;
                this.hideInstallPrompt();
            });
        }
    }
    
    hideInstallPrompt() {
        const prompt = document.getElementById('installPrompt');
        if (prompt) {
            prompt.style.display = 'none';
        }
    }
    
    setDate(daysAgo) {
        const today = new Date();
        const targetDate = new Date(today);
        targetDate.setDate(today.getDate() - daysAgo);
        
        this.selectedDate = targetDate;
        this.updateDateDisplay();
        this.updateDateButtons(daysAgo);
        this.log(`Выбрана дата: ${this.formatDate(targetDate)}`);
    }
    
    showDatePicker() {
        const customDate = document.getElementById('customDate');
        customDate.style.display = 'block';
        customDate.value = this.formatDateForInput(this.selectedDate);
        
        customDate.addEventListener('change', (e) => {
            const selectedDate = new Date(e.target.value);
            this.selectedDate = selectedDate;
            this.updateDateDisplay();
            this.log(`Выбрана дата: ${this.formatDate(selectedDate)}`);
            customDate.style.display = 'none';
        });
    }
    
    updateDateDisplay() {
        const dateDisplay = document.getElementById('selectedDate');
        if (dateDisplay) {
            dateDisplay.textContent = `Выбранная дата: ${this.formatDate(this.selectedDate)}`;
        }
    }
    
    updateDateButtons(activeIndex) {
        const buttons = document.querySelectorAll('.date-btn');
        buttons.forEach((btn, index) => {
            btn.classList.remove('active');
            if (index === activeIndex) {
                btn.classList.add('active');
            }
        });
    }
    
    formatDate(date) {
        return date.toLocaleDateString('ru-RU', {
            day: '2-digit',
            month: '2-digit',
            year: 'numeric'
        });
    }
    
    formatDateForInput(date) {
        return date.toISOString().split('T')[0];
    }
    
    async searchShipments() {
        if (!this.selectedDate) {
            this.showError('Сначала выберите дату!');
            return;
        }
        
        this.showLoading(true);
        this.hideMessages();
        this.log('Поиск отгрузок...');
        
        try {
            // Показываем информацию о CORS ограничениях
            this.log('⚠️ Приложение работает на GitHub Pages');
            this.log('Для работы с API МойСклад используйте локальную версию');
            
            // Показываем демо-данные вместо реального поиска
            this.showDemoData();
            
        } catch (error) {
            this.log(`Ошибка поиска: ${error.message}`);
            this.showError('Ошибка при поиске отгрузок. Проверьте подключение к интернету.');
        } finally {
            this.showLoading(false);
        }
    }
    
    displayShipments() {
        const shipmentsSection = document.getElementById('shipmentsSection');
        const shipmentsList = document.getElementById('shipmentsList');
        
        if (this.shipmentsData.length === 0) {
            shipmentsList.innerHTML = '<div style="text-align: center; color: #666; padding: 20px;">Отгрузки не найдены</div>';
        } else {
            shipmentsList.innerHTML = this.shipmentsData.map(shipment => `
                <div class="shipment-item" onclick="app.selectShipment('${shipment.id}')">
                    <div class="shipment-number">${shipment.name}</div>
                    <div class="shipment-info">
                        Дата: ${this.formatDateTime(shipment.moment)}<br>
                        Контрагент: ${shipment.agent?.name || 'Не указан'}<br>
                        Сумма: ${this.formatCurrency(shipment.sum)}
                    </div>
                </div>
            `).join('');
        }
        
        shipmentsSection.style.display = 'block';
    }
    
    selectShipment(shipmentId) {
        this.selectedShipment = this.shipmentsData.find(s => s.id === shipmentId);
        
        // Обновляем выделение
        document.querySelectorAll('.shipment-item').forEach(item => {
            item.classList.remove('selected');
        });
        
        event.currentTarget.classList.add('selected');
        
        // Показываем кнопку создания приемки
        const createBtn = document.getElementById('createBtn');
        createBtn.style.display = 'block';
        
        this.log(`Выбрана отгрузка: ${this.selectedShipment.name}`);
    }
    
    async createSupply() {
        if (!this.selectedShipment) {
            this.showError('Сначала выберите отгрузку!');
            return;
        }
        
        this.showLoading(true);
        this.hideMessages();
        this.log('Создание приемки...');
        
        try {
            // Для демо-версии показываем успешное создание
            this.log('🎉 Демо-режим: Приемка успешно создана!');
            this.log('В реальном режиме здесь будет создание приемки в МойСклад');
            
            this.showSuccess('Демо-режим: Приемка создана!');
            
        } catch (error) {
            this.log(`Ошибка: ${error.message}`);
            this.showError(`Ошибка создания приемки: ${error.message}`);
        } finally {
            this.showLoading(false);
        }
    }
    
    async getOrganization() {
        try {
            const response = await fetch('https://api.moysklad.ru/api/remap/1.2/entity/organization', {
                headers: { 'Accept': 'application/json;charset=utf-8' }
            });
            
            if (response.ok) {
                const data = await response.json();
                return data.rows?.[0] || null;
            }
        } catch (error) {
            this.log(`Ошибка получения организации: ${error.message}`);
        }
        return null;
    }
    
    async getStore() {
        try {
            const response = await fetch('https://api.moysklad.ru/api/remap/1.2/entity/store', {
                headers: { 'Accept': 'application/json;charset=utf-8' }
            });
            
            if (response.ok) {
                const data = await response.json();
                return data.rows?.[0] || null;
            }
        } catch (error) {
            this.log(`Ошибка получения склада: ${error.message}`);
        }
        return null;
    }
    
    async getAgentNicky() {
        try {
            // Ищем контрагента Nicky
            const searchUrl = 'https://api.moysklad.ru/api/remap/1.2/entity/counterparty?search=Nicky';
            const response = await fetch(searchUrl, {
                headers: { 'Accept': 'application/json;charset=utf-8' }
            });
            
            if (response.ok) {
                const data = await response.json();
                const agents = data.rows || [];
                
                for (const agent of agents) {
                    if (agent.name === 'Nicky') {
                        this.log('Найден контрагент: Nicky');
                        return agent;
                    }
                }
            }
            
            // Если Nicky не найден, создаем его
            this.log('Создание контрагента Nicky...');
            const createResponse = await fetch('https://api.moysklad.ru/api/remap/1.2/entity/counterparty', {
                method: 'POST',
                headers: {
                    'Accept': 'application/json;charset=utf-8',
                    'Content-Type': 'application/json',
                    'User-Agent': 'MobileApp'
                },
                body: JSON.stringify({ name: 'Nicky' })
            });
            
            if (createResponse.ok) {
                const newAgent = await createResponse.json();
                this.log(`Создан контрагент: ${newAgent.name}`);
                return newAgent;
            }
            
        } catch (error) {
            this.log(`Ошибка работы с контрагентом: ${error.message}`);
        }
        
        // Fallback к первому доступному контрагенту
        try {
            const response = await fetch('https://api.moysklad.ru/api/remap/1.2/entity/counterparty', {
                headers: { 'Accept': 'application/json;charset=utf-8' }
            });
            
            if (response.ok) {
                const data = await response.json();
                return data.rows?.[0] || null;
            }
        } catch (error) {
            this.log(`Ошибка получения контрагента: ${error.message}`);
        }
        
        return null;
    }
    
    formatDateTime(dateString) {
        try {
            const date = new Date(dateString);
            return date.toLocaleString('ru-RU', {
                day: '2-digit',
                month: '2-digit',
                year: 'numeric',
                hour: '2-digit',
                minute: '2-digit'
            });
        } catch (error) {
            return dateString;
        }
    }
    
    formatCurrency(amount) {
        if (amount === undefined || amount === null) return '0 руб.';
        const rubles = Math.floor(amount / 100);
        return `${rubles.toLocaleString('ru-RU')} руб.`;
    }
    
    showLoading(show) {
        const loading = document.getElementById('loading');
        const searchBtn = document.getElementById('searchBtn');
        
        if (show) {
            loading.style.display = 'block';
            searchBtn.disabled = true;
        } else {
            loading.style.display = 'none';
            searchBtn.disabled = false;
        }
    }
    
    showSuccess(message) {
        const successMessage = document.getElementById('successMessage');
        if (successMessage) {
            successMessage.style.display = 'block';
            setTimeout(() => {
                successMessage.style.display = 'none';
            }, 5000);
        }
    }
    
    showError(message) {
        const errorMessage = document.getElementById('errorMessage');
        const errorText = document.getElementById('errorText');
        
        if (errorMessage && errorText) {
            errorText.textContent = message;
            errorMessage.style.display = 'block';
            setTimeout(() => {
                errorMessage.style.display = 'none';
            }, 5000);
        }
    }
    
    hideMessages() {
        const successMessage = document.getElementById('successMessage');
        const errorMessage = document.getElementById('errorMessage');
        
        if (successMessage) successMessage.style.display = 'none';
        if (errorMessage) errorMessage.style.display = 'none';
    }
    
    log(message) {
        const logContent = document.getElementById('logContent');
        if (logContent) {
            const timestamp = new Date().toLocaleTimeString('ru-RU');
            const logEntry = document.createElement('div');
            logEntry.textContent = `[${timestamp}] ${message}`;
            logContent.appendChild(logEntry);
            logContent.scrollTop = logContent.scrollHeight;
        }
    }
}

// Инициализация приложения
let app;
document.addEventListener('DOMContentLoaded', () => {
    app = new MoyskladApp();
});

// Глобальные функции для HTML
function setDate(daysAgo) {
    if (app) app.setDate(daysAgo);
}

function showDatePicker() {
    if (app) app.showDatePicker();
}

function searchShipments() {
    if (app) app.searchShipments();
}

function selectShipment(shipmentId) {
    if (app) app.selectShipment(shipmentId);
}

function createSupply() {
    if (app) app.createSupply();
}

function installApp() {
    if (app) app.installApp();
} 
