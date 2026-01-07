
const DawiilPerms = {
    routes: {
        'dashboard.html': ['admin'],
        'pos.html': ['admin', 'cashier']
    },

    authorize() {
        const user = DawiilAuth.getCurrentUser();
        if (!user) return;

        const currentPage = window.location.pathname.split('/').pop();
        const allowedRoles = this.routes[currentPage];

        if (allowedRoles && !allowedRoles.includes(user.role)) {
          
            window.location.href = user.role === 'admin' ? 'dashboard.html' : 'pos.html';
        }
    }
};


DawiilPerms.authorize();
