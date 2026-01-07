

const DawiilAuth = {
    users: [
        { username: 'admin', password: '123', role: 'admin' },
        { username: 'cashier', password: '123', role: 'cashier' }
    ],

    login(username, password) {
        console.log(`Attempting login for: ${username}`);
        const user = this.users.find(u => u.username === username && u.password === password);
        if (user) {
            const session = {
                username: user.username,
                role: user.role,
                loginTime: new Date().getTime()
            };
            localStorage.setItem(DawiilData.KEYS.SESSION, JSON.stringify(session));
            console.log("Login successful, session stored.");
            return true;
        }
        console.warn("Login failed: Invalid credentials.");
        return false;
    },

    logout() {
        localStorage.removeItem(DawiilData.KEYS.SESSION);
        window.location.href = 'index.html';
    },

    getCurrentUser() {
        const session = localStorage.getItem(DawiilData.KEYS.SESSION);
        return session ? JSON.parse(session) : null;
    },

    checkAuth() {
        const user = this.getCurrentUser();
        const currentPage = window.location.pathname.split('/').pop();

        const sessionDuration = 2 * 60 * 60 * 1000; 
        const isSessionExpired = user && (new Date().getTime() - user.loginTime > sessionDuration);

        if (isSessionExpired) {
            this.logout();
            return null;
        }

        if (!user && (currentPage !== 'index.html' && currentPage !== '')) {
            window.location.href = 'index.html';
        } else if (user && (currentPage === 'index.html' || currentPage === '')) {
            window.location.href = user.role === 'admin' ? 'dashboard.html' : 'pos.html';
        }

        return user;
    }
};


DawiilAuth.checkAuth();
