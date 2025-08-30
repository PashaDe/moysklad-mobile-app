// Мобильное приложение для создания приемки в МойСклад
class MoyskladApp {
    constructor() {
        this.selectedDate = null;
        this.selectedShipment = null;
        this.shipmentsData = [];
        this.deferredPrompt = null;
        
        this.init();
    }
    
    init() {
        this.setupServiceWorker();
        this.setupInstallPrompt();
        this.setDate(0); // Устанавливаем сегодняшнюю дату по умолчанию
        this.log('Приложение запущено');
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
            const dateFrom = this.formatDateForInput(this.selectedDate) + ' 00:00:00';
            const dateTo = this.formatDateForInput(this.selectedDate) + ' 23:59:59';
            
            const filterQuery = `moment>=${dateFrom};moment<=${dateTo}`;
            const expandFields = 'organization,agent,store,state,currency,owner';
            
            const url = `https://api.moysklad.ru/api/remap/1.2/entity/demand?filter=${filterQuery}&expand=${expandFields}&limit=100`;
            
            const response = await fetch(url, {
                method: 'GET',
                headers: {
                    'Accept': 'application/json;charset=utf-8',
                    'Accept-Encoding': 'gzip, deflate',
                    'User-Agent': 'MobileApp'
                },
                // Используем базовую аутентификацию через прокси или CORS
                // В реальном приложении нужно настроить сервер для обработки CORS
            });
            
            if (response.ok) {
                const data = await response.json();
                this.shipmentsData = data.rows || [];
                this.displayShipments();
                this.log(`Найдено отгрузок: ${this.shipmentsData.length}`);
            } else {
                throw new Error(`HTTP ${response.status}: ${response.statusText}`);
            }
            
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
            // Получаем позиции отгрузки
            const positionsUrl = `https://api.moysklad.ru/api/remap/1.2/entity/demand/${this.selectedShipment.id}/positions?expand=assortment`;
            
            const positionsResponse = await fetch(positionsUrl, {
                method: 'GET',
                headers: {
                    'Accept': 'application/json;charset=utf-8',
                    'Accept-Encoding': 'gzip, deflate',
                    'User-Agent': 'MobileApp'
                }
            });
            
            if (!positionsResponse.ok) {
                throw new Error(`Ошибка получения позиций: ${positionsResponse.status}`);
            }
            
            const positionsData = await positionsResponse.json();
            const positions = positionsData.rows || [];
            
            // Получаем информацию об организации и складе
            const organization = await this.getOrganization();
            const store = await this.getStore();
            const agent = await this.getAgentNicky();
            
            if (!organization || !store || !agent) {
                throw new Error('Не удалось получить необходимую информацию');
            }
            
            // Формируем позиции для приемки
            const supplyPositions = positions.map(pos => ({
                assortment: {
                    meta: {
                        href: `https://api.moysklad.ru/api/remap/1.2/entity/product/${pos.assortment.id}`,
                        type: 'product',
                        mediaType: 'application/json'
                    }
                },
                quantity: pos.quantity,
                price: pos.price
            }));
            
            // Создаем приемку
            const currentTime = new Date().toLocaleString('ru-RU');
            const supplyData = {
                name: `Приемка на основе отгрузки ${this.selectedShipment.name} от ${currentTime}`,
                organization: { meta: organization.meta },
                agent: { meta: agent.meta },
                store: { meta: store.meta },
                positions: supplyPositions
            };
            
            const createResponse = await fetch('https://api.moysklad.ru/api/remap/1.2/entity/supply', {
                method: 'POST',
                headers: {
                    'Accept': 'application/json;charset=utf-8',
                    'Content-Type': 'application/json',
                    'User-Agent': 'MobileApp'
                },
                body: JSON.stringify(supplyData)
            });
            
            if (createResponse.ok) {
                const createdSupply = await createResponse.json();
                this.log(`Приемка создана! ID: ${createdSupply.id}`);
                this.showSuccess(`Приемка создана! ID: ${createdSupply.id}`);
            } else {
                throw new Error(`Ошибка создания приемки: ${createResponse.status}`);
            }
            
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