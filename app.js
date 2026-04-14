// App State
let appState = {
    baseline: [],
    inventory: [],
    shoppingList: [],
    scannedItems: []
};

// Local Storage Keys
const STORAGE_KEY = 'pantry_app_state';

// Load app state from localStorage
function loadState() {
    const stored = localStorage.getItem(STORAGE_KEY);
    if (stored) {
        appState = JSON.parse(stored);
    }
}

// Save app state to localStorage
function saveState() {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(appState));
}

// Initialize app
document.addEventListener('DOMContentLoaded', () => {
    loadState();
    setupEventListeners();
    updateDashboard();
    renderBaselineItems();
    renderShoppingList();
    renderRecentActivity();
});

// Setup event listeners
function setupEventListeners() {
    // Navigation
    document.querySelectorAll('.nav-btn').forEach(btn => {
        btn.addEventListener('click', () => {
            const page = btn.dataset.page;
            switchPage(page);
        });
    });

    // Upload area
    const uploadArea = document.getElementById('upload-area');
    uploadArea.addEventListener('click', () => {
        document.getElementById('image-input').click();
    });

    uploadArea.addEventListener('dragover', (e) => {
        e.preventDefault();
        uploadArea.style.background = 'rgba(16, 185, 129, 0.15)';
    });

    uploadArea.addEventListener('dragleave', () => {
        uploadArea.style.background = 'rgba(16, 185, 129, 0.02)';
    });

    uploadArea.addEventListener('drop', (e) => {
        e.preventDefault();
        uploadArea.style.background = 'rgba(16, 185, 129, 0.02)';
        const files = e.dataTransfer.files;
        if (files.length > 0) {
            handleImageUpload(files[0]);
        }
    });

    document.getElementById('image-input').addEventListener('change', (e) => {
        if (e.target.files.length > 0) {
            handleImageUpload(e.target.files[0]);
        }
    });

    // Shopping filters
    document.querySelectorAll('.filter-btn').forEach(btn => {
        btn.addEventListener('click', () => {
            document.querySelectorAll('.filter-btn').forEach(b => b.classList.remove('active'));
            btn.classList.add('active');
            renderShoppingList(btn.dataset.filter);
        });
    });

    // Camera button
    document.getElementById('capture-btn').addEventListener('click', async () => {
        try {
            const stream = await navigator.mediaDevices.getUserMedia({ video: { facingMode: 'environment' } });
            showCameraCapture(stream);
        } catch (error) {
            alert('Camera access denied. Please use file upload instead.');
        }
    });
}

// Handle image upload
function handleImageUpload(file) {
    const reader = new FileReader();
    reader.onload = (e) => {
        const imageData = e.target.result;
        document.getElementById('preview-image').src = imageData;
        
        // Simulate AI detection
        simulateAIDetection(imageData);
        
        // Show results
        document.getElementById('scan-results').style.display = 'block';
        document.getElementById('upload-area').parentElement.scrollIntoView({ behavior: 'smooth' });
    };
    reader.readAsDataURL(file);
}

// Simulate AI detection of food items
function simulateAIDetection(imageData) {
    // Mock AI detection - in real app, this would call Claude API
    const mockItems = [
        { name: 'Milk', confidence: 0.95 },
        { name: 'Eggs', confidence: 0.87 },
        { name: 'Tomatoes', confidence: 0.92 },
        { name: 'Onions', confidence: 0.78 },
        { name: 'Cheese', confidence: 0.88 }
    ];

    appState.scannedItems = mockItems;
    renderDetectedItems();
}

// Render detected items from scan
function renderDetectedItems() {
    const list = document.getElementById('items-detected-list');
    list.innerHTML = '';

    appState.scannedItems.forEach(item => {
        const div = document.createElement('div');
        div.className = 'item-detected';
        div.innerHTML = `
            <div>
                <div class="item-detected-name">${item.name}</div>
                <div class="item-detected-confidence">Confidence: ${(item.confidence * 100).toFixed(0)}%</div>
            </div>
            <input type="checkbox" checked style="width: 20px; height: 20px; cursor: pointer;">
        `;
        list.appendChild(div);
    });

    document.getElementById('confirm-scan-btn').onclick = () => {
        const selected = Array.from(document.querySelectorAll('.item-detected input:checked'))
            .map((_, i) => appState.scannedItems[i])
            .filter(item => item);

        selected.forEach(item => {
            const existing = appState.inventory.find(i => i.name === item.name);
            if (existing) {
                existing.quantity += 1;
            } else {
                appState.inventory.push({
                    name: item.name,
                    quantity: 1,
                    unit: 'units',
                    addedDate: new Date().toISOString()
                });
            }
        });

        saveState();
        updateShoppingList();
        alert(`Added ${selected.length} items to inventory!`);
        resetScan();
        updateDashboard();
        renderRecentActivity();
    };
}

// Reset scan
function resetScan() {
    document.getElementById('scan-results').style.display = 'none';
    document.getElementById('image-input').value = '';
    appState.scannedItems = [];
}

// Add baseline item
function addBaselineItem() {
    const name = document.getElementById('item-name').value;
    const quantity = parseInt(document.getElementById('item-quantity').value) || 1;
    const unit = document.getElementById('item-unit').value;

    if (!name.trim()) {
        alert('Please enter an item name');
        return;
    }

    const existing = appState.baseline.find(item => item.name.toLowerCase() === name.toLowerCase());
    
    if (existing) {
        existing.targetQuantity = quantity;
    } else {
        appState.baseline.push({
            id: Date.now(),
            name,
            targetQuantity: quantity,
            unit
        });
    }

    saveState();
    renderBaselineItems();
    updateShoppingList();
    
    // Clear form
    document.getElementById('item-name').value = '';
    document.getElementById('item-quantity').value = '1';
    document.getElementById('item-unit').value = 'units';
}

// Render baseline items
function renderBaselineItems() {
    const list = document.getElementById('baseline-list');
    
    if (appState.baseline.length === 0) {
        list.innerHTML = '<p class="empty-state">No baseline items yet. Add your first item above!</p>';
        return;
    }

    list.innerHTML = '';
    appState.baseline.forEach(item => {
        const div = document.createElement('div');
        div.className = 'item-card';
        
        const currentQty = appState.inventory.find(i => i.name === item.name)?.quantity || 0;
        const status = currentQty > item.targetQuantity ? 'ok' : currentQty > 0 ? 'low' : 'out';
        const statusText = status === 'ok' ? '✓ OK' : status === 'low' ? '⚠ Low' : '✗ Out';
        
        div.innerHTML = `
            <div class="item-info">
                <div class="item-name">${item.name}</div>
                <div class="item-meta">Target: ${item.targetQuantity} ${item.unit} | Current: ${currentQty}</div>
            </div>
            <div class="item-status">
                <span class="status-badge status-${status}">${statusText}</span>
                <button class="btn danger" style="padding: 0.5rem 1rem;" onclick="removeBaselineItem(${item.id})">Remove</button>
            </div>
        `;
        list.appendChild(div);
    });
}

// Remove baseline item
function removeBaselineItem(id) {
    appState.baseline = appState.baseline.filter(item => item.id !== id);
    saveState();
    renderBaselineItems();
    updateShoppingList();
}

// Update shopping list based on baseline vs current inventory
function updateShoppingList() {
    appState.shoppingList = [];

    appState.baseline.forEach(baselineItem => {
        const inventoryItem = appState.inventory.find(i => i.name === baselineItem.name);
        const currentQty = inventoryItem ? inventoryItem.quantity : 0;

        if (currentQty < baselineItem.targetQuantity) {
            appState.shoppingList.push({
                id: baselineItem.id,
                name: baselineItem.name,
                toBuy: baselineItem.targetQuantity - currentQty,
                currentQty: currentQty,
                targetQty: baselineItem.targetQuantity,
                unit: baselineItem.unit,
                status: currentQty === 0 ? 'out' : 'low',
                checked: false
            });
        }
    });

    saveState();
}

// Render shopping list
function renderShoppingList(filter = 'all') {
    const list = document.getElementById('shopping-list');
    
    let filtered = appState.shoppingList;
    if (filter === 'low') {
        filtered = appState.shoppingList.filter(item => item.status === 'low');
    } else if (filter === 'out') {
        filtered = appState.shoppingList.filter(item => item.status === 'out');
    }

    if (filtered.length === 0) {
        list.innerHTML = '<p class="empty-state">Your shopping list is empty! Items will appear here when stock is low.</p>';
        return;
    }

    list.innerHTML = '';
    filtered.forEach(item => {
        const div = document.createElement('div');
        div.className = 'item-card';
        const badge = item.status === 'out' ? 'Out of Stock' : 'Low Stock';
        div.innerHTML = `
            <div style="display: flex; align-items: center; gap: 1rem; width: 100%;">
                <input type="checkbox" style="width: 20px; height: 20px; cursor: pointer;" onchange="toggleShoppingItem(this)">
                <div class="item-info" style="flex: 1;">
                    <div class="item-name">${item.name}</div>
                    <div class="item-meta">Buy: ${item.toBy} ${item.unit} (have ${item.currentQty}, need ${item.targetQty})</div>
                </div>
                <span class="status-badge status-${item.status}">${badge}</span>
            </div>
        `;
        list.appendChild(div);
    });
}

// Toggle shopping item
function toggleShoppingItem(checkbox) {
    // In a real app, this would mark items as purchased
    if (checkbox.checked) {
        checkbox.parentElement.style.opacity = '0.6';
        checkbox.parentElement.style.textDecoration = 'line-through';
    } else {
        checkbox.parentElement.style.opacity = '1';
        checkbox.parentElement.style.textDecoration = 'none';
    }
}

// Update dashboard
function updateDashboard() {
    const totalItems = appState.inventory.reduce((sum, item) => sum + item.quantity, 0);
    const lowStock = appState.shoppingList.filter(item => item.status === 'low').length;
    const toBuy = appState.shoppingList.length;

    document.getElementById('total-items').textContent = totalItems;
    document.getElementById('low-stock').textContent = lowStock;
    document.getElementById('to-buy').textContent = toBuy;
}

// Render recent activity
function renderRecentActivity() {
    const list = document.getElementById('recent-list');
    
    if (appState.inventory.length === 0) {
        list.innerHTML = '<p class="empty-state">No items yet. Start by creating a baseline inventory.</p>';
        return;
    }

    list.innerHTML = '';
    const recent = appState.inventory.slice(-5).reverse();
    recent.forEach(item => {
        const div = document.createElement('div');
        div.className = 'item-card';
        const date = new Date(item.addedDate).toLocaleDateString();
        div.innerHTML = `
            <div class="item-info">
                <div class="item-name">${item.name}</div>
                <div class="item-meta">Added: ${date} | Qty: ${item.quantity} ${item.unit}</div>
            </div>
        `;
        list.appendChild(div);
    });
}

// Switch between pages
function switchPage(pageName) {
    // Hide all pages
    document.querySelectorAll('.page').forEach(page => {
        page.classList.remove('active');
    });

    // Show selected page
    document.getElementById(pageName).classList.add('active');

    // Update nav buttons
    document.querySelectorAll('.nav-btn').forEach(btn => {
        btn.classList.remove('active');
    });
    document.querySelector(`[data-page="${pageName}"]`).classList.add('active');

    // Refresh data on page switch
    if (pageName === 'shopping') {
        updateShoppingList();
        renderShoppingList();
    }
}

// Export shopping list
function exportList() {
    const items = appState.shoppingList
        .map(item => `${item.name}: ${item.toBy} ${item.unit}`)
        .join('\n');
    
    const text = `SHOPPING LIST\n${new Date().toLocaleDateString()}\n\n${items}`;
    
    const blob = new Blob([text], { type: 'text/plain' });
    const url = window.URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `shopping-list-${Date.now()}.txt`;
    a.click();
}

// Clear shopping list
function clearShopping() {
    if (confirm('Mark all items as purchased?')) {
        appState.shoppingList.forEach(item => item.checked = true);
        renderShoppingList();
    }
}

// Camera capture (placeholder)
function showCameraCapture(stream) {
    alert('Camera feature - please use file upload for now in this demo.');
    stream.getTracks().forEach(track => track.stop());
}

// Show inventory list view
function showInventoryList(filter = 'all') {
    const recentActivity = document.querySelector('.recent-activity');
    const inventoryView = document.getElementById('inventory-view');
    
    // Hide recent activity, show inventory view
    if (recentActivity) recentActivity.style.display = 'none';
    inventoryView.style.display = 'block';
    
    // Update title based on filter
    const titleMap = {
        'all': 'All Items in Pantry',
        'low': 'Low Stock Items'
    };
    document.getElementById('inventory-title').textContent = titleMap[filter] || 'All Items';
    
    // Update active filter button
    document.querySelectorAll('.inventory-filters .filter-btn').forEach(btn => {
        btn.classList.remove('active');
    });
    document.querySelector(`.inventory-filters [data-inv-filter="${filter}"]`).classList.add('active');
    
    // Render filtered inventory
    renderInventoryView(filter);
}

// Filter inventory view
function filterInventory(filter) {
    document.querySelectorAll('.inventory-filters .filter-btn').forEach(btn => {
        btn.classList.remove('active');
    });
    document.querySelector(`.inventory-filters [data-inv-filter="${filter}"]`).classList.add('active');
    
    const titleMap = {
        'all': 'All Items in Pantry',
        'ok': 'In Stock Items',
        'low': 'Low Stock Items'
    };
    document.getElementById('inventory-title').textContent = titleMap[filter] || 'All Items';
    
    renderInventoryView(filter);
}

// Close inventory view and show recent activity
function closeInventoryView() {
    const recentActivity = document.querySelector('.recent-activity');
    const inventoryView = document.getElementById('inventory-view');
    
    inventoryView.style.display = 'none';
    if (recentActivity) recentActivity.style.display = 'block';
}

// Render inventory view with filtering
function renderInventoryView(filter = 'all') {
    const list = document.getElementById('inventory-list');
    
    if (appState.inventory.length === 0) {
        list.innerHTML = '<p class="empty-state">No items in inventory yet.</p>';
        return;
    }

    // Calculate status for each item based on baseline
    const itemsWithStatus = appState.inventory.map(invItem => {
        const baselineItem = appState.baseline.find(b => b.name === invItem.name);
        let status = 'ok';
        
        if (baselineItem) {
            if (invItem.quantity < baselineItem.targetQuantity) {
                status = invItem.quantity === 0 ? 'out' : 'low';
            }
        }
        
        return { ...invItem, status };
    });

    // Filter items
    let filtered = itemsWithStatus;
    if (filter === 'ok') {
        filtered = itemsWithStatus.filter(item => item.status === 'ok');
    } else if (filter === 'low') {
        filtered = itemsWithStatus.filter(item => item.status === 'low' || item.status === 'out');
    }

    // Render filtered items
    list.innerHTML = '';
    filtered.forEach(item => {
        const baselineItem = appState.baseline.find(b => b.name === item.name);
        const targetQty = baselineItem ? baselineItem.targetQuantity : 'N/A';
        
        const statusMap = {
            'ok': { text: '✓ In Stock', class: 'status-ok' },
            'low': { text: '⚠ Low Stock', class: 'status-low' },
            'out': { text: '✗ Out of Stock', class: 'status-out' }
        };
        const { text: statusText, class: statusClass } = statusMap[item.status] || statusMap.ok;
        
        const div = document.createElement('div');
        div.className = 'item-card';
        div.innerHTML = `
            <div class="item-info">
                <div class="item-name">${item.name}</div>
                <div class="item-meta">Current: ${item.quantity} ${item.unit} | Target: ${targetQty}</div>
            </div>
            <span class="status-badge ${statusClass}">${statusText}</span>
        `;
        list.appendChild(div);
    });
}
