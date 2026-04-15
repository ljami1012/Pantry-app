// App State
let appState = {
    baseline: [],
    inventory: [],
    shoppingList: [],
    scannedItems: []
};

// Google Cloud Vision API Configuration
const GOOGLE_API_KEY = 'AIzaSyDEvM9TyWSs63xr9yKF5lDYnTervPEvn_4';
const GOOGLE_VISION_URL = `https://vision.googleapis.com/v1/images:annotate?key=${GOOGLE_API_KEY}`;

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

// Call Google Cloud Vision API to detect food items
async function simulateAIDetection(imageData) {
    try {
        console.log('🔍 Starting AI detection...');
        console.log('API URL:', GOOGLE_VISION_URL);
        
        // Show loading state
        document.getElementById('items-detected-list').innerHTML = '<p class="empty-state">🤖 Analyzing image with Google AI...</p>';
        
        // Extract base64 without data URL prefix
        const base64Image = imageData.split(',')[1];
        console.log('Base64 image length:', base64Image.length);
        
        // Call Google Vision API
        console.log('📡 Sending request to Google Vision API...');
        console.log('API Key exists:', !!GOOGLE_API_KEY);
        console.log('API Key length:', GOOGLE_API_KEY.length);
        
        let response;
        try {
            console.log('🚀 Starting fetch call...');
            response = await fetch(GOOGLE_VISION_URL, {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json'
                },
                body: JSON.stringify({
                    requests: [
                        {
                            image: {
                                content: base64Image
                            },
                            features: [
                                {
                                    type: 'LABEL_DETECTION',
                                    maxResults: 20
                                }
                            ]
                        }
                    ]
                })
            });
            console.log('✅ Fetch call completed');
        } catch (fetchError) {
            console.error('❌ Fetch error (network issue):', fetchError);
            throw fetchError;
        }

        console.log('📬 Response status:', response.status);
        
        if (!response.ok) {
            throw new Error(`API error: ${response.status} - ${response.statusText}`);
        }

        const data = await response.json();
        console.log('📦 Full API response:', data);
        
        // Check for API errors
        if (data.responses && data.responses[0] && data.responses[0].error) {
            throw new Error(`Google Vision error: ${data.responses[0].error.message}`);
        }
        
        // Extract labels from response
        const labels = (data.responses && data.responses[0] && data.responses[0].labelAnnotations) || [];
        console.log('🏷️ Detected labels:', labels);
        
        console.log('All detected labels:', labels.map(l => `${l.description} (${(l.score*100).toFixed(0)}%)`));
        
        // Filter for food-related items (more strict)
        const foodKeywords = ['food', 'produce', 'vegetable', 'fruit', 'meat', 'dairy', 'drink', 'beverage', 'milk', 'egg', 'cheese', 'bread', 'grain', 'pantry', 'snack', 'ingredient', 'butter', 'yogurt', 'cream', 'juice', 'water'];
        
        const items = labels
            .filter(label => {
                const description = label.description.toLowerCase();
                const isFoodKeyword = foodKeywords.some(keyword => description.includes(keyword));
                const isHighConfidence = label.score > 0.75;
                return isFoodKeyword && isHighConfidence;
            })
            .map(label => ({
                name: label.description.charAt(0).toUpperCase() + label.description.slice(1),
                confidence: Math.round(label.score * 100)
            }))
            .slice(0, 10);
        
        console.log('Filtered food items:', items);
        
        if (items.length > 0) {
            appState.scannedItems = items;
            renderDetectedItems();
        } else {
            appState.scannedItems = [];
            document.getElementById('items-detected-list').innerHTML = `
                <p class="empty-state">🔍 No food items detected</p>
                <p class="empty-state" style="font-size: 0.875rem;">Try uploading a photo of your fridge or pantry</p>
                <p class="empty-state" style="font-size: 0.875rem; color: #6b7280;">Detected: ${labels.map(l => l.description).join(', ') || 'nothing'}</p>
            `;
        }
    } catch (error) {
        console.error('AI Detection error:', error);
        document.getElementById('items-detected-list').innerHTML = `
            <p class="empty-state">❌ API Error</p>
            <p class="empty-state" style="font-size: 0.875rem;">${error.message}</p>
            <p class="empty-state" style="font-size: 0.75rem; color: #6b7280;">Check console (F12) for details</p>`;
    }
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

// Export shopping list as PDF
function exportList() {
    const items = appState.shoppingList
        .map(item => `${item.name}: ${item.toBy} ${item.unit}`)
        .join('\n');
    
    const date = new Date().toLocaleDateString();
    
    // Create HTML for PDF
    const htmlContent = `
        <!DOCTYPE html>
        <html>
        <head>
            <style>
                body { font-family: Arial, sans-serif; padding: 20px; }
                h1 { font-size: 28px; color: #10b981; margin-bottom: 10px; }
                .date { font-size: 14px; color: #666; margin-bottom: 20px; }
                .items { font-size: 18px; line-height: 2; }
                .item { padding: 8px 0; border-bottom: 1px solid #eee; }
            </style>
        </head>
        <body>
            <h1>🥬 Shopping List</h1>
            <div class="date">Date: ${date}</div>
            <div class="items">
                ${items.split('\n').map(item => `<div class="item">${item}</div>`).join('')}
            </div>
        </body>
        </html>
    `;
    
    // Using a simple approach - create a blob and download
    const element = document.createElement('a');
    const file = new Blob([htmlContent], {type: 'text/html'});
    element.href = URL.createObjectURL(file);
    element.download = `shopping-list-${Date.now()}.html`;
    document.body.appendChild(element);
    element.click();
    document.body.removeChild(element);
}

// Clear shopping list
function clearShopping() {
    if (confirm('Mark all items as purchased?')) {
        appState.shoppingList.forEach(item => item.checked = true);
        renderShoppingList();
    }
}

// Edit quantity functions
function increaseQuantity(itemName) {
    const item = appState.inventory.find(i => i.name === itemName);
    if (item) {
        item.quantity += 1;
        saveState();
        updateDashboard();
        renderInventoryView('all');
        updateShoppingList();
        renderShoppingList();
    }
}

function decreaseQuantity(itemName) {
    const item = appState.inventory.find(i => i.name === itemName);
    if (item && item.quantity > 0) {
        item.quantity -= 1;
        saveState();
        updateDashboard();
        renderInventoryView('all');
        updateShoppingList();
        renderShoppingList();
    }
}

function updateQuantity(itemName, newQty) {
    const item = appState.inventory.find(i => i.name === itemName);
    if (item) {
        item.quantity = Math.max(0, parseInt(newQty) || 0);
        saveState();
        updateDashboard();
        renderInventoryView('all');
        updateShoppingList();
        renderShoppingList();
    }
}

function removeItem(itemName) {
    if (confirm(`Remove ${itemName} from inventory?`)) {
        appState.inventory = appState.inventory.filter(i => i.name !== itemName);
        saveState();
        updateDashboard();
        renderInventoryView('all');
        updateShoppingList();
        renderShoppingList();
    }
}

// Capture from camera
function showCameraCapture(stream) {
    // Create video element
    const video = document.createElement('video');
    video.srcObject = stream;
    video.play();
    
    // Create modal for camera
    const modal = document.createElement('div');
    modal.style.cssText = `
        position: fixed;
        top: 0;
        left: 0;
        width: 100%;
        height: 100%;
        background: black;
        z-index: 1000;
        display: flex;
        flex-direction: column;
        justify-content: center;
        align-items: center;
        color: white;
    `;
    
    const videoContainer = document.createElement('div');
    videoContainer.style.cssText = `
        width: 90%;
        max-width: 500px;
        border-radius: 8px;
        overflow: hidden;
    `;
    video.style.cssText = 'width: 100%; height: auto; display: block;';
    videoContainer.appendChild(video);
    
    const buttonContainer = document.createElement('div');
    buttonContainer.style.cssText = `
        margin-top: 20px;
        display: flex;
        gap: 10px;
        justify-content: center;
    `;
    
    const captureBtn = document.createElement('button');
    captureBtn.textContent = '📸 Capture';
    captureBtn.style.cssText = `
        padding: 12px 24px;
        background: #10b981;
        color: white;
        border: none;
        border-radius: 6px;
        cursor: pointer;
        font-size: 16px;
    `;
    
    const closeBtn = document.createElement('button');
    closeBtn.textContent = '✕ Close';
    closeBtn.style.cssText = `
        padding: 12px 24px;
        background: #ef4444;
        color: white;
        border: none;
        border-radius: 6px;
        cursor: pointer;
        font-size: 16px;
    `;
    
    buttonContainer.appendChild(captureBtn);
    buttonContainer.appendChild(closeBtn);
    
    modal.appendChild(videoContainer);
    modal.appendChild(buttonContainer);
    document.body.appendChild(modal);
    
    // Capture image from video
    captureBtn.onclick = () => {
        const canvas = document.createElement('canvas');
        canvas.width = video.videoWidth;
        canvas.height = video.videoHeight;
        canvas.getContext('2d').drawImage(video, 0, 0);
        
        // Convert to JPEG
        const imageData = canvas.toDataURL('image/jpeg', 0.8);
        
        // Stop stream
        stream.getTracks().forEach(track => track.stop());
        document.body.removeChild(modal);
        
        // Process image
        document.getElementById('preview-image').src = imageData;
        simulateAIDetection(imageData);
        document.getElementById('scan-results').style.display = 'block';
    };
    
    // Close camera
    closeBtn.onclick = () => {
        stream.getTracks().forEach(track => track.stop());
        document.body.removeChild(modal);
    };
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
                <div class="item-controls" style="margin-top: 0.75rem; display: flex; gap: 0.5rem;">
                    <button class="btn-small" onclick="decreaseQuantity('${item.name}')">−</button>
                    <input type="number" value="${item.quantity}" onchange="updateQuantity('${item.name}', this.value)" class="qty-input" min="0">
                    <button class=\"btn-small\" onclick=\"increaseQuantity('${item.name}')\">+</button>
                    <button class="btn-small danger" onclick="removeItem('${item.name}')">Remove</button>
                </div>
            </div>
            <span class="status-badge ${statusClass}">${statusText}</span>
        `;
        list.appendChild(div);
    });
}
