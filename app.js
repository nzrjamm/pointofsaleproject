


document.addEventListener('DOMContentLoaded', () => {
    initApp();
    setupEventListeners();


    const urlParams = new URLSearchParams(window.location.search);
    const viewParam = urlParams.get('view');

    if (window.location.pathname.includes('dashboard.html')) {
        renderView(viewParam || 'dashboard');
    } else if (window.location.pathname.includes('pos.html')) {
        renderView('pos');
    }

    applyUIPermissions();
});

function initApp() {

    setInterval(updateClock, 1000);
    updateClock();


    if (DawiilData.state.theme) {
        document.body.setAttribute('data-theme', DawiilData.state.theme);
        const icon = document.querySelector('#theme-toggle i');
        if (icon) icon.className = DawiilData.state.theme === 'light' ? 'fas fa-moon' : 'fas fa-sun';
    }
}

function updateClock() {
    const clockEl = document.getElementById('clock');
    if (clockEl) {
        clockEl.textContent = new Date().toLocaleTimeString();
    }
}


function setupEventListeners() {

    document.querySelectorAll('.nav-item[data-view]').forEach(item => {
        item.addEventListener('click', (e) => {
            e.preventDefault();
            const view = item.getAttribute('data-view');

            document.querySelectorAll('.nav-item').forEach(v => v.classList.remove('active'));
            item.classList.add('active');

            renderView(view);
        });
    });


    const themeBtn = document.getElementById('theme-toggle');
    if (themeBtn) {
        themeBtn.addEventListener('click', () => {
            const currentTheme = document.body.getAttribute('data-theme') || 'light';
            const newTheme = currentTheme === 'light' ? 'dark' : 'light';

            document.body.setAttribute('data-theme', newTheme);
            DawiilData.state.theme = newTheme;
            DawiilData.save();

            const icon = themeBtn.querySelector('i');
            icon.className = newTheme === 'light' ? 'fas fa-moon' : 'fas fa-sun';
        });
    }
}

function renderView(view) {
    const contentArea = document.getElementById('content-area');
    const titleArea = document.getElementById('view-title');

    if (titleArea) {
        titleArea.textContent = view.charAt(0).toUpperCase() + view.slice(1).replace('-', ' ');
    }

    switch (view) {
        case 'dashboard': renderDashboard(contentArea); break;
        case 'pos': renderPOS(contentArea); break;
        case 'inventory': renderInventory(contentArea); break;
        case 'purchases': renderPurchases(contentArea); break;
        case 'accounting': renderAccounting(contentArea); break;
        case 'employees': renderEmployees(contentArea); break;
        default:
            contentArea.innerHTML = `<div class="p-4"><h2>Coming Soon: ${view}</h2></div>`;
    }
}



function renderDashboard(container) {
    const totalSales = DawiilData.state.orders.reduce((sum, order) => sum + order.total, 0);
    const lowStock = DawiilData.state.products.filter(p => p.stock < 10).length;

    container.innerHTML = `
        <div class="stats-grid">
            <div class="stat-card">
                <div class="stat-icon sales"><i class="fas fa-dollar-sign"></i></div>
                <div class="stat-content">
                    <div class="label">Total Sales</div>
                    <div class="value">$${totalSales.toFixed(2)}</div>
                </div>
            </div>
            <div class="stat-card">
                <div class="stat-icon orders"><i class="fas fa-shopping-bag"></i></div>
                <div class="stat-content">
                    <div class="label">Total Orders</div>
                    <div class="value">${DawiilData.state.orders.length}</div>
                </div>
            </div>
            <div class="stat-card">
                <div class="stat-icon stock"><i class="fas fa-triangle-exclamation"></i></div>
                <div class="stat-content">
                    <div class="label">Low Stock</div>
                    <div class="value">${lowStock}</div>
                </div>
            </div>
            <div class="stat-card">
                <div class="stat-icon expense"><i class="fas fa-receipt"></i></div>
                <div class="stat-content">
                    <div class="label">Total Expenses</div>
                    <div class="value">$${(
            DawiilData.state.purchases.filter(p => p.status !== 'voided').reduce((sum, p) => sum + p.cost, 0) +
            DawiilData.state.expenses.filter(e => e.status !== 'voided').reduce((sum, e) => sum + e.amount, 0)
        ).toFixed(2)}</div>
                </div>
            </div>
        </div>

        <div class="flex-between mb-2">
            <h2>Recent Orders</h2>
        </div>

        <div class="table-container">
            <table>
                <thead>
                    <tr><th>Order ID</th><th>Date</th><th>Items</th><th>Total</th><th>Status</th></tr>
                </thead>
                <tbody>
                    ${DawiilData.state.orders.slice(-5).reverse().map(order => `
                        <tr>
                            <td>#${order.id}</td>
                            <td>${order.date}</td>
                            <td>${order.itemCount} items</td>
                            <td>$${order.total.toFixed(2)}</td>
                            <td><span class="badge success">Completed</span></td>
                        </tr>
                    `).join('') || '<tr><td colspan="5" style="text-align:center; padding: 2rem;">No orders yet</td></tr>'}
                </tbody>
            </table>
        </div>
    `;
}

function renderPOS(container) {
    container.innerHTML = `
        <div class="pos-layout">
            <div class="pos-menu">
                <div class="search-bar mb-2">
                    <input type="text" class="form-control" placeholder="Search menu..." onkeyup="filterMenu(this.value)">
                </div>
                <div class="menu-grid" id="menu-grid">
                    ${renderMenuCards(DawiilData.state.products)}
                </div>
            </div>
            <div class="pos-cart">
                <div class="flex-between">
                    <h3>Current Order</h3>
                    <button class="btn btn-icon" onclick="clearCart()"><i class="fas fa-trash"></i></button>
                </div>
                <div class="cart-items" id="cart-items"></div>
                <div class="cart-totals">
                    <div class="flex-between"><span>Subtotal</span> <span id="cart-subtotal">$0.00</span></div>
                    <div class="flex-between"><span>Tax (10%)</span> <span id="cart-tax">$0.00</span></div>
                    <div class="divider"></div>
                    <div class="flex-between total"><span>Total</span> <span id="cart-total">$0.00</span></div>
                </div>
                <button class="btn btn-primary w-100 mt-2" onclick="processCheckout()">Complete Checkout</button>
            </div>
        </div>
    `;
    updateCartDisplay();
}

function renderMenuCards(products) {
    return products.map(product => `
        <div class="menu-card" onclick="addToCart(${product.id})">
            <div class="item-name">${product.name}</div>
            <div class="item-price">$${product.price.toFixed(2)}</div>
            <div class="item-stock">${product.stock} left</div>
        </div>
    `).join('');
}

function filterMenu(query) {
    const filtered = DawiilData.state.products.filter(p => p.name.toLowerCase().includes(query.toLowerCase()));
    document.getElementById('menu-grid').innerHTML = renderMenuCards(filtered);
}


let currentCart = [];

function addToCart(productId) {
    const product = DawiilData.state.products.find(p => p.id === productId);
    if (!product || product.stock <= 0) {
        alert("Item out of stock!");
        return;
    }

    const item = currentCart.find(i => i.id === productId);
    if (item) {
        if (item.quantity < product.stock) item.quantity++;
        else alert("Cannot exceed available stock!");
    } else {
        currentCart.push({ ...product, quantity: 1 });
    }
    updateCartDisplay();
}

function clearCart() {
    currentCart = [];
    updateCartDisplay();
}

function updateCartDisplay() {
    const container = document.getElementById('cart-items');
    if (!container) return;

    container.innerHTML = currentCart.map(item => `
        <div class="cart-item">
            <div>
                <div style="font-weight:600">${item.name}</div>
                <div class="text-muted" style="font-size: 0.8rem">x${item.quantity} ($${item.price.toFixed(2)})</div>
            </div>
            <div style="font-weight:600">$${(item.price * item.quantity).toFixed(2)}</div>
        </div>
    `).join('') || '<div class="text-muted text-center py-4">No items matched</div>';

    const subtotal = currentCart.reduce((s, i) => s + (i.price * i.quantity), 0);
    const tax = subtotal * 0.1;
    const total = subtotal + tax;

    document.getElementById('cart-subtotal').textContent = `$${subtotal.toFixed(2)}`;
    document.getElementById('cart-tax').textContent = `$${tax.toFixed(2)}`;
    document.getElementById('cart-total').textContent = `$${total.toFixed(2)}`;
}

function processCheckout() {
    if (currentCart.length === 0) return;

    const subtotal = currentCart.reduce((s, i) => s + (i.price * i.quantity), 0);
    const total = subtotal * 1.1;

    const order = {
        id: Date.now().toString().slice(-6),
        date: new Date().toLocaleString(),
        items: [...currentCart],
        itemCount: currentCart.reduce((s, i) => s + i.quantity, 0),
        total: total
    };


    currentCart.forEach(item => {
        const product = DawiilData.state.products.find(p => p.id === item.id);
        if (product) product.stock -= item.quantity;
    });

    DawiilData.state.orders.push(order);
    DawiilData.save();

    currentCart = [];
    updateCartDisplay();
    alert("Order #" + order.id + " processed successfully!");

    if (location.pathname.includes('pos.html')) {
        renderPOS(document.getElementById('content-area'));
    }
}



function renderInventory(container) {
    container.innerHTML = `
        <div class="flex-between mb-2">
            <h2>Product Inventory</h2>
            <button class="btn btn-primary" onclick="showAddProductModal()">+ Add Item</button>
        </div>
        <div class="table-container">
            <table>
                <thead>
                    <tr><th>Product</th><th>Category</th><th>Price</th><th>Stock</th><th>Action</th></tr>
                </thead>
                <tbody>
                    ${DawiilData.state.products.map(p => `
                        <tr>
                            <td>${p.name}</td>
                            <td>${p.category}</td>
                            <td>$${p.price.toFixed(2)}</td>
                            <td><span class="badge ${p.stock < 10 ? 'danger' : 'success'}">${p.stock}</span></td>
                            <td><button class="btn btn-icon btn-sm"><i class="fas fa-edit"></i></button></td>
                        </tr>
                    `).join('')}
                </tbody>
            </table>
        </div>
    `;
}

function renderPurchases(container) {
    container.innerHTML = `
        <div class="flex-between mb-2">
            <h2>Item Purchase & Expense Records</h2>
            <div class="flex-gap">
                <button class="btn btn-secondary" onclick="showAddExpenseModal()">+ General Expense</button>
                <button class="btn btn-primary" onclick="showAddPurchaseModal()">+ Item Purchase</button>
            </div>
        </div>
        
        <div class="table-container mb-2">
            <h3>Item Purchases</h3>
            <table>
                <thead>
                    <tr><th>Supplier</th><th>Items</th><th>Cost</th><th>Date</th><th>Status</th><th>Action</th></tr>
                </thead>
                <tbody>
                    ${DawiilData.state.purchases.map((p, idx) => `
                        <tr class="${p.status === 'voided' ? 'text-muted strikethrough' : ''}">
                            <td>${p.supplier}</td>
                            <td>${p.items}</td>
                            <td>$${p.cost.toFixed(2)}</td>
                            <td>${p.date}</td>
                            <td><span class="badge ${p.status === 'voided' ? 'danger' : 'success'}">${p.status || 'active'}</span></td>
                            <td>
                                ${p.status !== 'voided' ? `
                                    <button class="btn btn-icon btn-sm" onclick="showEditPurchaseModal(${idx})" title="Edit"><i class="fas fa-edit"></i></button>
                                    <button class="btn btn-icon btn-sm" onclick="voidPurchase(${idx})" title="Void"><i class="fas fa-ban"></i></button>
                                ` : ''}
                            </td>
                        </tr>
                    `).join('') || '<tr><td colspan="6" class="text-center py-4">No records</td></tr>'}
                </tbody>
            </table>
        </div>

        <div class="table-container">
            <h3>General Expenses</h3>
            <table>
                <thead>
                    <tr><th>Description</th><th>Amount</th><th>Date</th><th>Status</th><th>Action</th></tr>
                </thead>
                <tbody>
                    ${DawiilData.state.expenses.map((e, idx) => `
                        <tr class="${e.status === 'voided' ? 'text-muted strikethrough' : ''}">
                            <td>${e.description}</td>
                            <td>$${e.amount.toFixed(2)}</td>
                            <td>${e.date}</td>
                            <td><span class="badge ${e.status === 'voided' ? 'danger' : 'success'}">${e.status || 'active'}</span></td>
                            <td>
                                ${e.status !== 'voided' ? `
                                    <button class="btn btn-icon btn-sm" onclick="showEditExpenseModal(${idx})" title="Edit"><i class="fas fa-edit"></i></button>
                                    <button class="btn btn-icon btn-sm" onclick="voidExpense(${idx})" title="Void"><i class="fas fa-ban"></i></button>
                                ` : ''}
                            </td>
                        </tr>
                    `).join('') || '<tr><td colspan="5" class="text-center py-4">No general expenses</td></tr>'}
                </tbody>
            </table>
        </div>
    `;
}

function renderAccounting(container) {
    const revenue = DawiilData.state.orders.reduce((s, o) => s + o.total, 0);
    const purchaseCosts = DawiilData.state.purchases
        .filter(p => p.status !== 'voided')
        .reduce((s, p) => s + p.cost, 0);
    const generalExpenses = DawiilData.state.expenses
        .filter(e => e.status !== 'voided')
        .reduce((s, e) => s + e.amount, 0);
    const totalExpenses = purchaseCosts + generalExpenses;
    const profit = revenue - totalExpenses;

    container.innerHTML = `
        <div class="stats-grid mb-2">
            <div class="stat-card">
                <div class="stat-icon sales"><i class="fas fa-chart-line"></i></div>
                <div class="stat-content">
                    <div class="label">Revenue</div>
                    <div class="value">$${revenue.toFixed(2)}</div>
                </div>
            </div>
            <div class="stat-card">
                <div class="stat-icon expense"><i class="fas fa-file-invoice"></i></div>
                <div class="stat-content">
                    <div class="label">Total Expenses</div>
                    <div class="value">$${totalExpenses.toFixed(2)}</div>
                </div>
            </div>
            <div class="stat-card">
                <div class="stat-icon stock"><i class="fas fa-piggy-bank"></i></div>
                <div class="stat-content">
                    <div class="label">Net Profit</div>
                    <div class="value ${profit >= 0 ? 'success' : 'danger'}">$${profit.toFixed(2)}</div>
                </div>
            </div>
        </div>
        <div class="p-4 bg-card rounded shadow-sm">
            <h3>Financial Summary</h3>
            <div class="flex-between mt-2"><span>Total Sales</span> <span>$${revenue.toFixed(2)}</span></div>
            <div class="flex-between mt-1"><span>Item Purchase Costs</span> <span>-$${purchaseCosts.toFixed(2)}</span></div>
            <div class="flex-between mt-1"><span>General Expenses</span> <span>-$${generalExpenses.toFixed(2)}</span></div>
            <div class="divider"></div>
            <div class="flex-between" style="font-weight:700"><span>Final Profit</span> <span class="${profit >= 0 ? 'text-success' : 'text-danger'}">$${profit.toFixed(2)}</span></div>
        </div>
    `;
}

function renderEmployees(container) {
    container.innerHTML = `
        <div class="flex-between mb-2">
            <h2>Staff Management</h2>
            <button class="btn btn-primary" onclick="showAddEmployeeModal()">+ New Employee</button>
        </div>
        <div class="table-container">
            <table>
                <thead>
                    <tr><th>Name</th><th>Role</th><th>Salary</th><th>Status</th><th>Action</th></tr>
                </thead>
                <tbody>
                    ${DawiilData.state.employees.map(e => `
                        <tr>
                            <td>${e.name}</td>
                            <td>${e.role.toUpperCase()}</td>
                            <td>$${e.salary.toLocaleString()}/mo</td>
                            <td><span class="badge success">${e.status}</span></td>
                            <td><button class="btn btn-icon btn-sm" onclick="deleteEmployee(${e.id})"><i class="fas fa-trash"></i></button></td>
                        </tr>
                    `).join('')}
                </tbody>
            </table>
        </div>
    `;
}


function showAddEmployeeModal() {
    const modal = document.getElementById('modal-container');
    const body = document.getElementById('modal-body');
    document.getElementById('modal-title').textContent = 'Add New Employee';

    body.innerHTML = `
        <form id="add-employee-form">
            <div class="form-group"><label>Full Name</label><input type="text" class="form-control" id="e-name" required></div>
            <div class="form-group">
                <label>Role</label>
                <select class="form-control" id="e-role">
                    <option value="admin">Manager (Admin)</option>
                    <option value="cashier">Cashier</option>
                </select>
            </div>
            <div class="form-group"><label>Monthly Salary ($)</label><input type="number" class="form-control" id="e-salary" required></div>
            <button type="submit" class="btn btn-primary w-100">Add Staff Member</button>
        </form>
    `;

    modal.classList.remove('hidden');
    document.getElementById('add-employee-form').onsubmit = (e) => {
        e.preventDefault();
        DawiilData.state.employees.push({
            id: Date.now(),
            name: document.getElementById('e-name').value,
            role: document.getElementById('e-role').value,
            salary: parseInt(document.getElementById('e-salary').value),
            status: 'Active'
        });
        DawiilData.save();
        modal.classList.add('hidden');
        renderEmployees(document.getElementById('content-area'));
    };
}

function deleteEmployee(id) {
    if (confirm("Are you sure you want to remove this employee?")) {
        DawiilData.state.employees = DawiilData.state.employees.filter(e => e.id !== id);
        DawiilData.save();
        renderEmployees(document.getElementById('content-area'));
    }
}
function showAddProductModal() {
    const modal = document.getElementById('modal-container');
    const body = document.getElementById('modal-body');
    document.getElementById('modal-title').textContent = 'Add New Product';

    body.innerHTML = `
        <form id="add-product-form">
            <div class="form-group"><label>Product Name</label><input type="text" class="form-control" id="p-name" required></div>
            <div class="form-group"><label>Category</label><select class="form-control" id="p-cat">${DawiilData.state.categories.map(c => `<option>${c}</option>`).join('')}</select></div>
            <div class="form-group"><label>Price ($)</label><input type="number" step="0.01" class="form-control" id="p-price" required></div>
            <div class="form-group"><label>In Stock</label><input type="number" class="form-control" id="p-stock" required></div>
            <button type="submit" class="btn btn-primary w-100">Add to Inventory</button>
        </form>
    `;

    modal.classList.remove('hidden');
    document.getElementById('add-product-form').onsubmit = (e) => {
        e.preventDefault();
        DawiilData.state.products.push({
            id: Date.now(),
            name: document.getElementById('p-name').value,
            category: document.getElementById('p-cat').value,
            price: parseFloat(document.getElementById('p-price').value),
            stock: parseInt(document.getElementById('p-stock').value)
        });
        DawiilData.save();
        modal.classList.add('hidden');
        renderInventory(document.getElementById('content-area'));
    };
}

function showAddPurchaseModal() {
    const modal = document.getElementById('modal-container');
    const body = document.getElementById('modal-body');
    document.getElementById('modal-title').textContent = 'Record Item Purchase';

    body.innerHTML = `
        <form id="add-purchase-form">
            <div class="form-group"><label>Supplier Name</label><input type="text" class="form-control" id="s-name" required></div>
            <div class="form-group"><label>Items Description</label><input type="text" class="form-control" id="s-items" required></div>
            <div class="form-group"><label>Cost ($)</label><input type="number" step="0.01" class="form-control" id="s-cost" required></div>
            <button type="submit" class="btn btn-primary w-100">Log Transaction</button>
        </form>
    `;

    modal.classList.remove('hidden');
    document.getElementById('add-purchase-form').onsubmit = (e) => {
        e.preventDefault();
        DawiilData.state.purchases.push({
            id: Date.now(),
            supplier: document.getElementById('s-name').value,
            items: document.getElementById('s-items').value,
            cost: parseFloat(document.getElementById('s-cost').value),
            date: new Date().toLocaleDateString(),
            status: 'active'
        });
        DawiilData.save();
        modal.classList.add('hidden');
        renderPurchases(document.getElementById('content-area'));
    };
}

function showEditPurchaseModal(idx) {
    const p = DawiilData.state.purchases[idx];
    const modal = document.getElementById('modal-container');
    const body = document.getElementById('modal-body');
    document.getElementById('modal-title').textContent = 'Correct Item Purchase';

    body.innerHTML = `
        <form id="edit-purchase-form">
            <div class="form-group"><label>Supplier Name</label><input type="text" class="form-control" id="s-name" value="${p.supplier}" required></div>
            <div class="form-group"><label>Items Description</label><input type="text" class="form-control" id="s-items" value="${p.items}" required></div>
            <div class="form-group"><label>Cost ($)</label><input type="number" step="0.01" class="form-control" id="s-cost" value="${p.cost}" required></div>
            <p class="text-muted" style="font-size: 0.8rem">Original entry will be updated to ensure financial accuracy.</p>
            <button type="submit" class="btn btn-primary w-100">Update Record</button>
        </form>
    `;

    modal.classList.remove('hidden');
    document.getElementById('edit-purchase-form').onsubmit = (e) => {
        e.preventDefault();
        p.supplier = document.getElementById('s-name').value;
        p.items = document.getElementById('s-items').value;
        p.cost = parseFloat(document.getElementById('s-cost').value);
        DawiilData.save();
        modal.classList.add('hidden');
        renderPurchases(document.getElementById('content-area'));
    };
}

function voidPurchase(idx) {
    if (confirm("Voiding this item purchase will exclude it from accounting totals. Continue?")) {
        DawiilData.state.purchases[idx].status = 'voided';
        DawiilData.save();
        renderPurchases(document.getElementById('content-area'));
    }
}

function showAddExpenseModal() {
    const modal = document.getElementById('modal-container');
    const body = document.getElementById('modal-body');
    document.getElementById('modal-title').textContent = 'Record General Expense';

    body.innerHTML = `
        <form id="add-expense-form">
            <div class="form-group"><label>Description (Rent, Utilities, etc.)</label><input type="text" class="form-control" id="e-desc" required></div>
            <div class="form-group"><label>Amount ($)</label><input type="number" step="0.01" class="form-control" id="e-amount" required></div>
            <button type="submit" class="btn btn-primary w-100">Log Expense</button>
        </form>
    `;

    modal.classList.remove('hidden');
    document.getElementById('add-expense-form').onsubmit = (e) => {
        e.preventDefault();
        DawiilData.state.expenses.push({
            id: Date.now(),
            description: document.getElementById('e-desc').value,
            amount: parseFloat(document.getElementById('e-amount').value),
            date: new Date().toLocaleDateString(),
            status: 'active'
        });
        DawiilData.save();
        modal.classList.add('hidden');
        renderPurchases(document.getElementById('content-area'));
    };
}

function showEditExpenseModal(idx) {
    const ex = DawiilData.state.expenses[idx];
    const modal = document.getElementById('modal-container');
    const body = document.getElementById('modal-body');
    document.getElementById('modal-title').textContent = 'Correct Expense';

    body.innerHTML = `
        <form id="edit-expense-form">
            <div class="form-group"><label>Description</label><input type="text" class="form-control" id="e-desc" value="${ex.description}" required></div>
            <div class="form-group"><label>Amount ($)</label><input type="number" step="0.01" class="form-control" id="e-amount" value="${ex.amount}" required></div>
            <button type="submit" class="btn btn-primary w-100">Update Record</button>
        </form>
    `;

    modal.classList.remove('hidden');
    document.getElementById('edit-expense-form').onsubmit = (e) => {
        e.preventDefault();
        ex.description = document.getElementById('e-desc').value;
        ex.amount = parseFloat(document.getElementById('e-amount').value);
        DawiilData.save();
        modal.classList.add('hidden');
        renderPurchases(document.getElementById('content-area'));
    };
}

function voidExpense(idx) {
    if (confirm("Voiding this expense will exclude it from accounting totals. Continue?")) {
        DawiilData.state.expenses[idx].status = 'voided';
        DawiilData.save();
        renderPurchases(document.getElementById('content-area'));
    }
}

function applyUIPermissions() {
    const user = DawiilAuth.getCurrentUser();
    if (!user) return;

    const nameEl = document.getElementById('user-name');
    const roleEl = document.getElementById('user-role');
    const avatarEl = document.getElementById('user-avatar');

    if (nameEl) nameEl.textContent = user.username.charAt(0).toUpperCase() + user.username.slice(1);
    if (roleEl) roleEl.textContent = user.role.charAt(0).toUpperCase() + user.role.slice(1);
    if (avatarEl) avatarEl.textContent = user.username.charAt(0).toUpperCase();

    if (user.role !== 'admin') {
        const adminElements = document.querySelectorAll('.admin-only');
        adminElements.forEach(el => el.remove());
    } else {

        const adminElements = document.querySelectorAll('.admin-only');
        adminElements.forEach(el => el.style.display = 'flex');
    }
}
