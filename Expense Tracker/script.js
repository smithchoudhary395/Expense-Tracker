// Expense Tracker Application
// This is a complete finance management app using only vanilla JavaScript

// ========== APPLICATION STATE AND CONFIG ==========
const appState = {
    transactions: [],
    currentFilter: 'all',
    searchQuery: '',
    chart: null,
    transactionToDelete: null,
    isDarkMode: false
};

// ========== DOM ELEMENTS ==========
const DOM = {
    // Form elements
    transactionForm: document.getElementById('transactionForm'),
    titleInput: document.getElementById('title'),
    amountInput: document.getElementById('amount'),
    typeInput: document.getElementById('type'),
    dateInput: document.getElementById('date'),
    typeButtons: document.querySelectorAll('.type-btn'),
    
    // Summary elements
    totalBalance: document.getElementById('totalBalance'),
    totalIncome: document.getElementById('totalIncome'),
    totalExpense: document.getElementById('totalExpense'),
    
    // Transaction list
    transactionsList: document.getElementById('transactionsList'),
    emptyState: document.getElementById('emptyState'),
    
    // Filter and search
    filterButtons: document.querySelectorAll('.filter-btn'),
    searchInput: document.getElementById('searchInput'),
    
    // Chart
    financeChart: document.getElementById('financeChart'),
    
    // Monthly summary
    currentMonth: document.getElementById('currentMonth'),
    monthlyIncome: document.getElementById('monthlyIncome'),
    monthlyExpense: document.getElementById('monthlyExpense'),
    monthlyBalance: document.getElementById('monthlyBalance'),
    
    // UI Controls
    clearFormButton: document.getElementById('clearForm'),
    themeToggle: document.getElementById('themeToggle'),
    currentDate: document.getElementById('currentDate'),
    currentYear: document.getElementById('currentYear'),
    
    // Modal
    deleteModal: document.getElementById('deleteModal'),
    cancelDelete: document.getElementById('cancelDelete'),
    confirmDelete: document.getElementById('confirmDelete'),
    closeModal: document.querySelector('.close-modal')
};

// ========== APPLICATION INITIALIZATION ==========
function initApp() {
    console.log('Initializing Expense Tracker...');
    
    // Set current date
    setCurrentDate();
    
    // Load saved transactions from localStorage
    loadTransactions();
    
    // Initialize event listeners
    setupEventListeners();
    
    // Initialize the chart
    initChart();
    
    // Update UI with loaded data
    updateUI();
    
    // Check for saved theme preference
    checkSavedTheme();
}

// ========== DATE AND TIME FUNCTIONS ==========
function setCurrentDate() {
    const now = new Date();
    const options = { weekday: 'long', year: 'numeric', month: 'long', day: 'numeric' };
    DOM.currentDate.textContent = now.toLocaleDateString('en-US', options);
    DOM.currentYear.textContent = now.getFullYear();
    
    // Set current month in summary
    const monthNames = ["January", "February", "March", "April", "May", "June",
                        "July", "August", "September", "October", "November", "December"];
    DOM.currentMonth.textContent = monthNames[now.getMonth()];
    
    // Set default date in form to today
    const today = now.toISOString().split('T')[0];
    DOM.dateInput.value = today;
    DOM.dateInput.max = today; // Prevent future dates
}

// ========== LOCAL STORAGE FUNCTIONS ==========
// Time Complexity: O(1) for getItem/setItem
function saveTransactions() {
    try {
        localStorage.setItem('expenseTracker_transactions', JSON.stringify(appState.transactions));
        console.log('Transactions saved to localStorage');
    } catch (error) {
        console.error('Error saving transactions:', error);
        alert('Could not save transactions. Local storage may be full.');
    }
}

function loadTransactions() {
    try {
        const savedTransactions = localStorage.getItem('expenseTracker_transactions');
        if (savedTransactions) {
            appState.transactions = JSON.parse(savedTransactions);
            console.log(`Loaded ₹{appState.transactions.length} transactions from localStorage`);
        }
    } catch (error) {
        console.error('Error loading transactions:', error);
        appState.transactions = [];
    }
}

// ========== TRANSACTION MANAGEMENT ==========
// Time Complexity: O(1) for adding a transaction
function addTransaction(title, amount, type, date) {
    // Validate inputs
    if (!validateTransactionInputs(title, amount, type, date)) {
        return false;
    }
    
    // Create transaction object
    const transaction = {
        id: Date.now(), // Simple unique ID using timestamp
        title: title.trim(),
        amount: parseFloat(amount),
        type: type,
        date: date
    };
    
    // Add to transactions array
    appState.transactions.unshift(transaction); // Add to beginning for newest first
    
    // Save to localStorage
    saveTransactions();
    
    // Update UI
    updateUI();
    
    // Reset form
    resetForm();
    
    // Show success feedback
    showFeedback('Transaction added successfully!', 'success');
    
    return true;
}

function validateTransactionInputs(title, amount, type, date) {
    let isValid = true;
    
    // Clear previous errors
    clearErrors();
    
    // Validate title
    if (!title || title.trim().length === 0) {
        showError('titleError', 'Title is required');
        isValid = false;
    } else if (title.trim().length > 50) {
        showError('titleError', 'Title must be less than 50 characters');
        isValid = false;
    }
    
    // Validate amount
    if (!amount || amount.trim().length === 0) {
        showError('amountError', 'Amount is required');
        isValid = false;
    } else if (isNaN(amount) || parseFloat(amount) <= 0) {
        showError('amountError', 'Amount must be a positive number');
        isValid = false;
    } else if (parseFloat(amount) > 1000000) {
        showError('amountError', 'Amount is too large');
        isValid = false;
    }
    
    // Validate date
    if (!date) {
        alert('Please select a date');
        isValid = false;
    }
    
    return isValid;
}

function deleteTransaction(id) {
    // Find transaction index
    const index = appState.transactions.findIndex(transaction => transaction.id === id);
    
    if (index !== -1) {
        // Remove transaction from array
        appState.transactions.splice(index, 1);
        
        // Save to localStorage
        saveTransactions();
        
        // Update UI
        updateUI();
        
        // Show feedback
        showFeedback('Transaction deleted successfully!', 'success');
    }
}

// ========== UI UPDATE FUNCTIONS ==========
// Time Complexity: O(n) where n is the number of transactions
function updateUI() {
    console.log('Updating UI...');
    
    // Update summary cards
    updateSummaryCards();
    
    // Update transaction list
    updateTransactionList();
    
    // Update monthly summary
    updateMonthlySummary();
    
    // Update chart
    updateChart();
}

function updateSummaryCards() {
    // Calculate totals
    const totals = calculateTotals();
    
    // Format and display
    DOM.totalBalance.textContent = formatCurrency(totals.balance);
    DOM.totalIncome.textContent = formatCurrency(totals.income);
    DOM.totalExpense.textContent = formatCurrency(totals.expense);
    
    // Color code balance
    if (totals.balance < 0) {
        DOM.totalBalance.style.color = 'var(--danger-color)';
    } else {
        DOM.totalBalance.style.color = 'var(--success-color)';
    }
}

function calculateTotals() {
    let income = 0;
    let expense = 0;
    
    // Calculate income and expense totals
    appState.transactions.forEach(transaction => {
        if (transaction.type === 'income') {
            income += transaction.amount;
        } else {
            expense += transaction.amount;
        }
    });
    
    // Calculate balance
    const balance = income - expense;
    
    return { income, expense, balance };
}

function updateTransactionList() {
    // Clear current list
    DOM.transactionsList.innerHTML = '';
    
    // Filter transactions based on current filter and search
    const filteredTransactions = filterTransactions();
    
    // Show empty state if no transactions
    if (filteredTransactions.length === 0) {
        DOM.emptyState.classList.remove('hidden');
        
        // Create appropriate empty state message
        if (appState.searchQuery) {
            DOM.emptyState.innerHTML = `
                <i class="fas fa-search"></i>
                <h3>No matching transactions</h3>
                <p>Try adjusting your search or filter</p>
            `;
        } else if (appState.currentFilter !== 'all') {
            DOM.emptyState.innerHTML = `
                <i class="fas fa-filter"></i>
                <h3>No ₹{appState.currentFilter} transactions</h3>
                <p>Add a ₹{appState.currentFilter} transaction using the form</p>
            `;
        } else {
            DOM.emptyState.innerHTML = `
                <i class="fas fa-receipt"></i>
                <h3>No transactions yet</h3>
                <p>Add your first transaction using the form</p>
            `;
        }
        
        return;
    }
    
    // Hide empty state
    DOM.emptyState.classList.add('hidden');
    
    // Add each transaction to the list
    filteredTransactions.forEach(transaction => {
        const transactionElement = createTransactionElement(transaction);
        DOM.transactionsList.appendChild(transactionElement);
    });
}

function filterTransactions() {
    let filtered = appState.transactions;
    
    // Apply type filter
    if (appState.currentFilter !== 'all') {
        filtered = filtered.filter(transaction => transaction.type === appState.currentFilter);
    }
    
    // Apply search filter
    if (appState.searchQuery) {
        const query = appState.searchQuery.toLowerCase();
        filtered = filtered.filter(transaction => 
            transaction.title.toLowerCase().includes(query) ||
            transaction.amount.toString().includes(query) ||
            transaction.date.includes(query)
        );
    }
    
    return filtered;
}

function createTransactionElement(transaction) {
    const div = document.createElement('div');
    div.className = 'transaction-item fade-in-up';
    div.dataset.id = transaction.id;
    
    const formattedDate = formatDate(transaction.date);
    const amountClass = transaction.type === 'income' ? 'income-text' : 'expense-text';
    const typeClass = transaction.type === 'income' ? 'income' : 'expense';
    const typeIcon = transaction.type === 'income' ? 'fa-arrow-down' : 'fa-arrow-up';
    
    div.innerHTML = `
        <div class="transaction-info">
            <div class="transaction-title">
                ₹{transaction.title}
                <span class="transaction-type ₹{typeClass}">
                    <i class="fas ₹{typeIcon}"></i> ₹{transaction.type.charAt(0).toUpperCase() + transaction.type.slice(1)}
                </span>
            </div>
            <div class="transaction-date">
                <i class="far fa-calendar"></i> ₹{formattedDate}
            </div>
        </div>
        <div class="transaction-amount ₹{amountClass}">
            ₹{transaction.type === 'income' ? '+' : '-'}₹{formatCurrency(transaction.amount)}
        </div>
        <div class="transaction-actions">
            <button class="delete-btn" title="Delete transaction">
                <i class="fas fa-trash"></i>
            </button>
        </div>
    `;
    
    // Add delete event listener
    const deleteBtn = div.querySelector('.delete-btn');
    deleteBtn.addEventListener('click', () => showDeleteModal(transaction.id));
    
    return div;
}

function updateMonthlySummary() {
    const currentMonth = new Date().getMonth();
    const currentYear = new Date().getFullYear();
    
    let monthlyIncome = 0;
    let monthlyExpense = 0;
    
    // Calculate monthly totals
    appState.transactions.forEach(transaction => {
        const transactionDate = new Date(transaction.date);
        if (transactionDate.getMonth() === currentMonth && transactionDate.getFullYear() === currentYear) {
            if (transaction.type === 'income') {
                monthlyIncome += transaction.amount;
            } else {
                monthlyExpense += transaction.amount;
            }
        }
    });
    
    const monthlyBalance = monthlyIncome - monthlyExpense;
    
    // Update UI
    DOM.monthlyIncome.textContent = formatCurrency(monthlyIncome);
    DOM.monthlyExpense.textContent = formatCurrency(monthlyExpense);
    DOM.monthlyBalance.textContent = formatCurrency(monthlyBalance);
    
    // Color code monthly balance
    if (monthlyBalance < 0) {
        DOM.monthlyBalance.style.color = 'var(--danger-color)';
    } else {
        DOM.monthlyBalance.style.color = 'var(--success-color)';
    }
}

// ========== CHART FUNCTIONS ==========
function initChart() {
    const ctx = DOM.financeChart.getContext('2d');
    
    // Initial chart data
    const data = {
        labels: ['Income', 'Expense'],
        datasets: [{
            data: [0, 0],
            backgroundColor: [
                'rgba(76, 201, 240, 0.8)',
                'rgba(247, 37, 133, 0.8)'
            ],
            borderColor: [
                'rgba(76, 201, 240, 1)',
                'rgba(247, 37, 133, 1)'
            ],
            borderWidth: 1,
            borderRadius: 8,
            hoverOffset: 15
        }]
    };
    
    // Chart configuration
    const config = {
        type: 'doughnut',
        data: data,
        options: {
            responsive: true,
            maintainAspectRatio: false,
            plugins: {
                legend: {
                    display: false
                },
                tooltip: {
                    callbacks: {
                        label: function(context) {
                            let label = context.label || '';
                            if (label) {
                                label += ': ';
                            }
                            label += formatCurrency(context.raw);
                            return label;
                        }
                    }
                }
            },
            cutout: '70%',
            animation: {
                animateScale: true,
                animateRotate: true
            }
        }
    };
    
    // Create chart
    appState.chart = new Chart(ctx, config);
}

function updateChart() {
    if (!appState.chart) return;
    
    const totals = calculateTotals();
    
    // Update chart data
    appState.chart.data.datasets[0].data = [totals.income, totals.expense];
    
    // Update chart
    appState.chart.update();
}

// ========== FORM HANDLING ==========
function resetForm() {
    DOM.transactionForm.reset();
    DOM.typeInput.value = 'income';
    
    // Reset type buttons to income as default
    DOM.typeButtons.forEach(btn => {
        if (btn.dataset.type === 'income') {
            btn.classList.add('active');
        } else {
            btn.classList.remove('active');
        }
    });
    
    // Set default date to today
    const today = new Date().toISOString().split('T')[0];
    DOM.dateInput.value = today;
    
    // Clear errors
    clearErrors();
}

function clearErrors() {
    document.getElementById('titleError').textContent = '';
    document.getElementById('amountError').textContent = '';
}

function showError(elementId, message) {
    const element = document.getElementById(elementId);
    if (element) {
        element.textContent = message;
    }
}

// ========== MODAL FUNCTIONS ==========
function showDeleteModal(transactionId) {
    appState.transactionToDelete = transactionId;
    DOM.deleteModal.classList.add('show');
}

function hideDeleteModal() {
    DOM.deleteModal.classList.remove('show');
    appState.transactionToDelete = null;
}

// ========== UTILITY FUNCTIONS ==========
function formatCurrency(amount) {
    return new Intl.NumberFormat('en-US', {
        style: 'currency',
        currency: 'USD',
        minimumFractionDigits: 2
    }).format(amount);
}

function formatDate(dateString) {
    const date = new Date(dateString);
    return date.toLocaleDateString('en-US', { 
        year: 'numeric', 
        month: 'short', 
        day: 'numeric' 
    });
}

function showFeedback(message, type) {
    // Create feedback element
    const feedback = document.createElement('div');
    feedback.className = `feedback feedback-₹{type} fade-in`;
    feedback.innerHTML = `
        <i class="fas fa-₹{type === 'success' ? 'check-circle' : 'exclamation-circle'}"></i>
        <span>₹{message}</span>
    `;
    
    // Style the feedback element
    feedback.style.cssText = `
        position: fixed;
        top: 20px;
        right: 20px;
        background: ₹{type === 'success' ? 'var(--success-color)' : 'var(--danger-color)'};
        color: white;
        padding: 15px 20px;
        border-radius: var(--border-radius-sm);
        display: flex;
        align-items: center;
        gap: 10px;
        box-shadow: var(--shadow);
        z-index: 1001;
        animation: fadeIn 0.3s ease, fadeOut 0.3s ease 2.7s forwards;
    `;
    
    // Add to DOM
    document.body.appendChild(feedback);
    
    // Remove after 3 seconds
    setTimeout(() => {
        if (feedback.parentNode) {
            feedback.remove();
        }
    }, 3000);
}

// ========== THEME MANAGEMENT ==========
function toggleTheme() {
    appState.isDarkMode = !appState.isDarkMode;
    document.body.classList.toggle('dark-theme', appState.isDarkMode);
    
    // Update toggle button icon
    const icon = DOM.themeToggle.querySelector('i');
    icon.className = appState.isDarkMode ? 'fas fa-sun' : 'fas fa-moon';
    
    // Save preference to localStorage
    localStorage.setItem('expenseTracker_darkMode', appState.isDarkMode);
    
    // Update chart colors if needed
    if (appState.chart) {
        appState.chart.update();
    }
}

function checkSavedTheme() {
    const savedTheme = localStorage.getItem('expenseTracker_darkMode');
    
    if (savedTheme !== null) {
        appState.isDarkMode = savedTheme === 'true';
        document.body.classList.toggle('dark-theme', appState.isDarkMode);
        
        // Update toggle button icon
        const icon = DOM.themeToggle.querySelector('i');
        icon.className = appState.isDarkMode ? 'fas fa-sun' : 'fas fa-moon';
    }
}

// ========== EVENT LISTENERS SETUP ==========
function setupEventListeners() {
    console.log('Setting up event listeners...');
    
    // Form submission
    DOM.transactionForm.addEventListener('submit', function(e) {
        e.preventDefault();
        
        const title = DOM.titleInput.value;
        const amount = DOM.amountInput.value;
        const type = DOM.typeInput.value;
        const date = DOM.dateInput.value;
        
        addTransaction(title, amount, type, date);
    });
    
    // Type button selection
    DOM.typeButtons.forEach(button => {
        button.addEventListener('click', function() {
            // Update active state
            DOM.typeButtons.forEach(btn => btn.classList.remove('active'));
            this.classList.add('active');
            
            // Update hidden input value
            DOM.typeInput.value = this.dataset.type;
        });
    });
    
    // Clear form button
    DOM.clearFormButton.addEventListener('click', resetForm);
    
    // Filter buttons
    DOM.filterButtons.forEach(button => {
        button.addEventListener('click', function() {
            // Update active state
            DOM.filterButtons.forEach(btn => btn.classList.remove('active'));
            this.classList.add('active');
            
            // Update filter
            appState.currentFilter = this.dataset.filter;
            
            // Update transaction list
            updateTransactionList();
        });
    });
    
    // Search input
    DOM.searchInput.addEventListener('input', function() {
        appState.searchQuery = this.value;
        updateTransactionList();
    });
    
    // Theme toggle
    DOM.themeToggle.addEventListener('click', toggleTheme);
    
    // Modal event listeners
    DOM.cancelDelete.addEventListener('click', hideDeleteModal);
    DOM.closeModal.addEventListener('click', hideDeleteModal);
    DOM.confirmDelete.addEventListener('click', function() {
        if (appState.transactionToDelete) {
            deleteTransaction(appState.transactionToDelete);
            hideDeleteModal();
        }
    });
    
    // Close modal when clicking outside
    DOM.deleteModal.addEventListener('click', function(e) {
        if (e.target === this) {
            hideDeleteModal();
        }
    });
    
    // Close modal with Escape key
    document.addEventListener('keydown', function(e) {
        if (e.key === 'Escape' && DOM.deleteModal.classList.contains('show')) {
            hideDeleteModal();
        }
    });
    
    // Input validation on blur
    DOM.titleInput.addEventListener('blur', function() {
        if (this.value.trim().length === 0) {
            showError('titleError', 'Title is required');
        } else if (this.value.trim().length > 50) {
            showError('titleError', 'Title must be less than 50 characters');
        } else {
            document.getElementById('titleError').textContent = '';
        }
    });
    
    DOM.amountInput.addEventListener('blur', function() {
        if (this.value.trim().length === 0) {
            showError('amountError', 'Amount is required');
        } else if (isNaN(this.value) || parseFloat(this.value) <= 0) {
            showError('amountError', 'Amount must be a positive number');
        } else if (parseFloat(this.value) > 1000000) {
            showError('amountError', 'Amount is too large');
        } else {
            document.getElementById('amountError').textContent = '';
        }
    });
}

// ========== INITIALIZE APPLICATION ==========
// Wait for DOM to be fully loaded before initializing
document.addEventListener('DOMContentLoaded', initApp);

// Add CSS animation for feedback fade out
const style = document.createElement('style');
style.textContent = `
    @keyframes fadeOut {
        from { opacity: 1; transform: translateY(0); }
        to { opacity: 0; transform: translateY(-10px); }
    }
`;
document.head.appendChild(style);