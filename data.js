

const DawiilData = {
    KEYS: {
        STORE: 'dawiilpos_data',
        SESSION: 'dawiilpos_session'
    },

    state: {
        products: [
            { id: 1, name: 'Caano', category: 'Drinks', price: 12.00, stock: 50 },
            { id: 2, name: 'Pizza', category: 'Food', price: 15.00, stock: 30 },
            { id: 3, name: 'Coke', category: 'Drinks', price: 2.50, stock: 100 },
            { id: 4, name: 'Coffee', category: 'Drinks', price: 4.00, stock: 80 }
        ],
        orders: [],
        purchases: [],
        expenses: [],
        employees: [
            { id: 1, name: 'abdiasis', role: 'admin', salary: 1000, status: 'Active' },
            { id: 2, name: 'Abdirahman', role: 'cashier', salary: 250, status: 'Active' }
        ],
        customers: [],
        categories: ['Food', 'Drinks', 'Supplies']
    },

    init() {
        const saved = localStorage.getItem(this.KEYS.STORE);
        if (saved) {
            const parsed = JSON.parse(saved);
            this.state = { ...this.state, ...parsed };
        }
        this.save();
    },

    save() {
        localStorage.setItem(this.KEYS.STORE, JSON.stringify(this.state));
    }
};


DawiilData.init();
