'use strict';

/* =========================================
   ARTE EN MADERA · PANEL ADMIN
   ========================================= */

(function () {

    // =========================================
    // UTILIDADES
    // =========================================
    const $ = id => document.getElementById(id);
    const $$ = sel => document.querySelectorAll(sel);
    const $$arr = sel => [...document.querySelectorAll(sel)];

    const escapeHtml = (v) =>
        String(v ?? '')
            .replace(/&/g, '&amp;')
            .replace(/</g, '&lt;')
            .replace(/>/g, '&gt;')
            .replace(/"/g, '&quot;')
            .replace(/'/g, '&#039;');

    const formatPrice = (p) => `$${Number(p).toFixed(2)}`;

    const formatDate = (ts) => new Date(ts).toLocaleString('es-VE', {
        day: '2-digit',
        month: 'short',
        year: 'numeric',
        hour: '2-digit',
        minute: '2-digit'
    });

    const simpleHash = (str) => {
        let hash = 0;
        if (!str.length) return hash.toString();
        for (let i = 0; i < str.length; i++) {
            const chr = str.charCodeAt(i);
            hash = ((hash << 5) - hash) + chr;
            hash |= 0;
        }
        return Math.abs(hash).toString(36);
    };

    const validateEmail = (email) => /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email);

    const PLACEHOLDER = 'data:image/svg+xml;utf8,' + encodeURIComponent(
        '<svg xmlns="http://www.w3.org/2000/svg" width="100" height="100"><rect fill="#f5ede4" width="100" height="100"/><text x="50%" y="50%" fill="#a89684" font-family="sans-serif" font-size="12" text-anchor="middle" dy=".3em">Sin foto</text></svg>'
    );

    const Storage = {
        get(key, fallback = []) {
            try {
                const data = JSON.parse(localStorage.getItem(key));
                return Array.isArray(data) ? data : fallback;
            } catch { return fallback; }
        },
        getObj(key, fallback = {}) {
            try {
                const data = JSON.parse(localStorage.getItem(key));
                return (data && typeof data === 'object' && !Array.isArray(data)) ? data : fallback;
            } catch { return fallback; }
        },
        set(key, value) {
            try {
                localStorage.setItem(key, JSON.stringify(value));
                return true;
            } catch (e) {
                if (e.name === 'QuotaExceededError') UI.toast('Almacenamiento lleno', 'error');
                return false;
            }
        },
        remove(key) {
            try { localStorage.removeItem(key); } catch {}
        }
    };

    // =========================================
    // ESTADO
    // =========================================
    const State = {
        products: Storage.get('maderarteProducts'),
        cart: Storage.get('maderarteCart'),
        orders: Storage.get('maderarteOrders'),
        users: Storage.get('maderarteUsers'),
        settings: Storage.getObj('maderarteSettings', {
            name: 'Arte en Madera',
            phone: '0416-4961515',
            email: 'chevistarmarcano31@gmail.com',
            address: 'El Manglillo, Península de Macanao'
        }),
        editingId: null,
        confirmAction: null,
        selectedImages: [],
        currentView: 'dashboard',
        currentUser: null
    };

    // =========================================
    // DOM
    // =========================================
    const DOM = {
        // Auth
        loginScreen: $('loginScreen'),
        authSubtitle: $('authSubtitle'),
        authTabs: $$arr('.auth-tab'),
        loginForm: $('loginForm'),
        registerForm: $('registerForm'),

        // Login
        loginEmail: $('loginEmail'),
        loginPassword: $('loginPassword'),
        loginError: $('loginError'),
        loginEmailError: $('loginEmailError'),
        loginPasswordError: $('loginPasswordError'),
        loginSubmitBtn: $('loginSubmitBtn'),
        rememberMe: $('rememberMe'),
        forgotPassBtn: $('forgotPassBtn'),

        // Registro
        regName: $('regName'),
        regEmail: $('regEmail'),
        regPassword: $('regPassword'),
        regPasswordConfirm: $('regPasswordConfirm'),
        registerError: $('registerError'),
        acceptTerms: $('acceptTerms'),
        regNameError: $('regNameError'),
        regEmailError: $('regEmailError'),
        regPasswordError: $('regPasswordError'),
        regPasswordConfirmError: $('regPasswordConfirmError'),
        acceptTermsError: $('acceptTermsError'),
        passStrength: $('passStrength'),
        passStrengthText: $('passStrengthText'),
        registerSubmitBtn: $('registerSubmitBtn'),

        // App
        adminApp: $('adminApp'),
        sidebar: $('sidebar'),
        sidebarClose: $('sidebarClose'),
        menuBtn: $('menuBtn'),
        viewTitle: $('viewTitle'),
        viewSubtitle: $('viewSubtitle'),
        logoutBtn: $('logoutBtn'),
        userName: $('userName'),
        userRole: $('userRole'),
        userAvatar: $('userAvatar'),

        // Dashboard
        statProducts: $('statProducts'),
        statOrders: $('statOrders'),
        statRevenue: $('statRevenue'),
        statFeatured: $('statFeatured'),
        recentProductsList: $('recentProductsList'),
        categoryChart: $('categoryChart'),
        navProductsCount: $('navProductsCount'),
        navOrdersCount: $('navOrdersCount'),

        // Productos
        productsTableBody: $('productsTableBody'),
        adminSearch: $('adminSearch'),
        adminFilterCategory: $('adminFilterCategory'),
        newProductBtn: $('newProductBtn'),
        openNewProductBtn: $('openNewProductBtn'),

        // Pedidos
        ordersList: $('ordersList'),
        ordersSearch: $('ordersSearch'),
        clearOrdersBtn: $('clearOrdersBtn'),

        // Configuración
        settingsForm: $('settingsForm'),
        settingName: $('settingName'),
        settingPhone: $('settingPhone'),
        settingEmail: $('settingEmail'),
        settingAddress: $('settingAddress'),
        exportDataBtn: $('exportDataBtn'),
        importDataBtn: $('importDataBtn'),
        importFileInput: $('importFileInput'),
        resetDataBtn: $('resetDataBtn'),

        // Modal producto
        productModal: $('productModal'),
        productModalTitle: $('productModalTitle'),
        closeProductModal: $('closeProductModal'),
        cancelProductBtn: $('cancelProductBtn'),
        productForm: $('productForm'),
        productTitle: $('productTitle'),
        productCategory: $('productCategory'),
        productPrice: $('productPrice'),
        productOldPrice: $('productOldPrice'),
        productImageUrl: $('productImageUrl'),
        productMaterial: $('productMaterial'),
        productMeasures: $('productMeasures'),
        productDescription: $('productDescription'),
        productImages: $('productImages'),
        imagePreview: $('imagePreview'),
        tagNuevo: $('tagNuevo'),
        tagOferta: $('tagOferta'),
        tagDestacado: $('tagDestacado'),

        // Confirmación
        confirmModal: $('confirmModal'),
        confirmMessage: $('confirmMessage'),
        closeConfirmModal: $('closeConfirmModal'),
        cancelConfirmBtn: $('cancelConfirmBtn'),
        confirmActionBtn: $('confirmActionBtn'),

        // Toast
        toast: $('toast'),
        toastMessage: $('toastMessage')
    };

    // =========================================
    // UI HELPERS
    // =========================================
    const UI = {
        toast(msg, type = 'success') {
            if (!DOM.toast || !DOM.toastMessage) return;
            DOM.toastMessage.textContent = msg;
            const icon = DOM.toast.querySelector('i');
            if (icon) {
                icon.className = type === 'error'
                    ? 'fas fa-exclamation-circle'
                    : 'fas fa-check-circle';
            }
            DOM.toast.style.background = type === 'error' ? '#C0392B' : '';
            DOM.toast.classList.add('show');
            clearTimeout(this._t);
            this._t = setTimeout(() => DOM.toast.classList.remove('show'), 2500);
        },

        openModal(el) {
            el.classList.add('open');
            el.setAttribute('aria-hidden', 'false');
            document.body.style.overflow = 'hidden';
        },

        closeModal(el) {
            el.classList.remove('open');
            el.setAttribute('aria-hidden', 'true');
            document.body.style.overflow = '';
        },

        confirm(message, onConfirm) {
            DOM.confirmMessage.textContent = message;
            State.confirmAction = onConfirm;
            this.openModal(DOM.confirmModal);
        },

        setLoading(btn, isLoading) {
            const text = btn.querySelector('.btn-text');
            const loader = btn.querySelector('.btn-loader');
            if (text && loader) {
                text.hidden = isLoading;
                loader.hidden = !isLoading;
            }
            btn.disabled = isLoading;
        },

        showFieldError(el, message) {
            if (!el) return;
            el.textContent = message;
            el.classList.add('visible');
        },

        clearFieldError(el) {
            if (!el) return;
            el.textContent = '';
            el.classList.remove('visible');
        },

        setInputState(input, state) {
            if (!input) return;
            input.classList.remove('error', 'success');
            if (state === 'error') input.classList.add('error');
            if (state === 'success') input.classList.add('success');
        }
    };

    // =========================================
    // AUTH
    // =========================================
    const SESSION_KEY = 'maderarteAdminSession';
    const DEMO_USER = {
        name: 'Enrique Marcano',
        email: 'admin@demo.com',
        password: 'admin123',
        role: 'Administrador',
        isDemo: true
    };

    function isLoggedIn() {
        const persist = localStorage.getItem(SESSION_KEY + '_persist') === 'true';
        const storage = persist ? localStorage : sessionStorage;
        return storage.getItem(SESSION_KEY) === 'true';
    }

    function getCurrentUser() {
        const persist = localStorage.getItem(SESSION_KEY + '_persist') === 'true';
        const storage = persist ? localStorage : sessionStorage;
        try {
            const stored = storage.getItem(SESSION_KEY + '_user');
            return stored ? JSON.parse(stored) : null;
        } catch { return null; }
    }

    function setCurrentUser(user, remember = false) {
        State.currentUser = user;
        const storage = remember ? localStorage : sessionStorage;
        storage.setItem(SESSION_KEY, 'true');
        storage.setItem(SESSION_KEY + '_user', JSON.stringify(user));
        if (remember) localStorage.setItem(SESSION_KEY + '_persist', 'true');
    }

    function clearSession() {
        [localStorage, sessionStorage].forEach(s => {
            s.removeItem(SESSION_KEY);
            s.removeItem(SESSION_KEY + '_user');
        });
        localStorage.removeItem(SESSION_KEY + '_persist');
        State.currentUser = null;
    }

    function switchAuthTab(tab) {
        DOM.authTabs.forEach(t => t.classList.toggle('active', t.dataset.tab === tab));
        $$arr('.auth-form').forEach(f => f.classList.toggle('active', f.dataset.form === tab));
        DOM.authSubtitle.textContent = tab === 'login'
            ? 'Ingresa tus credenciales para continuar'
            : 'Crea tu cuenta para administrar tu tienda';
        clearAllErrors();
    }

    function clearAllErrors() {
        if (DOM.loginError) DOM.loginError.classList.remove('visible');
        if (DOM.registerError) DOM.registerError.classList.remove('visible');
        [
            DOM.loginEmailError, DOM.loginPasswordError,
            DOM.regNameError, DOM.regEmailError,
            DOM.regPasswordError, DOM.regPasswordConfirmError,
            DOM.acceptTermsError
        ].forEach(el => el && UI.clearFieldError(el));
        [
            DOM.loginEmail, DOM.loginPassword,
            DOM.regName, DOM.regEmail,
            DOM.regPassword, DOM.regPasswordConfirm
        ].forEach(el => el && UI.setInputState(el, ''));
    }

    function checkPasswordStrength(pass) {
        let score = 0;
        if (pass.length >= 6) score++;
        if (pass.length >= 10) score++;
        if (/[A-Z]/.test(pass)) score++;
        if (/[0-9]/.test(pass)) score++;
        if (/[^A-Za-z0-9]/.test(pass)) score++;

        if (score <= 1) return 'weak';
        if (score === 2) return 'fair';
        if (score === 3) return 'good';
        return 'strong';
    }

    function updatePasswordStrength() {
        const val = DOM.regPassword.value;
        const level = checkPasswordStrength(val);

        DOM.passStrength.className = 'pass-strength';
        if (val) DOM.passStrength.classList.add(level);

        const texts = {
            weak: '🔴 Contraseña débil — agrega mayúsculas o números',
            fair: '🟠 Contraseña aceptable — puedes mejorarla',
            good: '🟡 Contraseña buena',
            strong: '🟢 Contraseña muy segura'
        };

        DOM.passStrengthText.textContent = val
            ? texts[level]
            : 'Ingresa una contraseña segura';
    }

    // ===== VALIDAR LOGIN =====
    function validateLogin() {
        let valid = true;

        const email = DOM.loginEmail.value.trim();
        UI.clearFieldError(DOM.loginEmailError);
        UI.setInputState(DOM.loginEmail, '');

        if (!email) {
            UI.showFieldError(DOM.loginEmailError, 'El correo es obligatorio');
            UI.setInputState(DOM.loginEmail, 'error');
            valid = false;
        } else if (!validateEmail(email)) {
            UI.showFieldError(DOM.loginEmailError, 'Formato de correo inválido');
            UI.setInputState(DOM.loginEmail, 'error');
            valid = false;
        } else {
            UI.setInputState(DOM.loginEmail, 'success');
        }

        const pass = DOM.loginPassword.value;
        UI.clearFieldError(DOM.loginPasswordError);
        UI.setInputState(DOM.loginPassword, '');

        if (!pass) {
            UI.showFieldError(DOM.loginPasswordError, 'La contraseña es obligatoria');
            UI.setInputState(DOM.loginPassword, 'error');
            valid = false;
        } else if (pass.length < 6) {
            UI.showFieldError(DOM.loginPasswordError, 'Mínimo 6 caracteres');
            UI.setInputState(DOM.loginPassword, 'error');
            valid = false;
        } else {
            UI.setInputState(DOM.loginPassword, 'success');
        }

        return valid;
    }

    // ===== LOGIN =====
    function handleLogin(e) {
        e.preventDefault();
        DOM.loginError.classList.remove('visible');

        if (!validateLogin()) return;

        UI.setLoading(DOM.loginSubmitBtn, true);

        setTimeout(() => {
            const email = DOM.loginEmail.value.trim().toLowerCase();
            const pass = DOM.loginPassword.value;
            const remember = DOM.rememberMe?.checked || false;

            // 1) Demo admin
            if (email === DEMO_USER.email && pass === DEMO_USER.password) {
                setCurrentUser({
                    name: DEMO_USER.name,
                    email: DEMO_USER.email,
                    role: DEMO_USER.role,
                    isDemo: true
                }, remember);
                UI.setLoading(DOM.loginSubmitBtn, false);
                showApp();
                UI.toast('¡Bienvenido, ' + DEMO_USER.name + '!');
                return;
            }

            // 2) Usuarios registrados
            const user = State.users.find(u => u.email === email);
            if (!user) {
                DOM.loginError.textContent = '❌ No existe una cuenta con ese correo';
                DOM.loginError.classList.add('visible');
                UI.setInputState(DOM.loginEmail, 'error');
                UI.setLoading(DOM.loginSubmitBtn, false);
                return;
            }

            if (user.password !== simpleHash(pass)) {
                DOM.loginError.textContent = '❌ Contraseña incorrecta';
                DOM.loginError.classList.add('visible');
                UI.setInputState(DOM.loginPassword, 'error');
                UI.setLoading(DOM.loginSubmitBtn, false);
                return;
            }

            // 🔒 Bloquear CLIENTES en el panel admin
            if (user.role === 'Cliente') {
                DOM.loginError.textContent = '⚠️ Esta cuenta es de cliente. Inicia sesión desde la tienda.';
                DOM.loginError.classList.add('visible');
                UI.setLoading(DOM.loginSubmitBtn, false);
                clearSession();
                return;
            }

            // 3) Admin registrado
            setCurrentUser({
                name: user.name,
                email: user.email,
                role: user.role || 'Administrador',
                isDemo: false
            }, remember);

            UI.setLoading(DOM.loginSubmitBtn, false);
            showApp();
            UI.toast('¡Bienvenido, ' + user.name + '!');
        }, 400);
    }

    // ===== VALIDAR REGISTRO =====
    function validateRegister() {
        let valid = true;

        // Nombre
        const name = DOM.regName.value.trim();
        UI.clearFieldError(DOM.regNameError);
        UI.setInputState(DOM.regName, '');

        if (!name) {
            UI.showFieldError(DOM.regNameError, 'El nombre es obligatorio');
            UI.setInputState(DOM.regName, 'error');
            valid = false;
        } else if (name.length < 2) {
            UI.showFieldError(DOM.regNameError, 'Mínimo 2 caracteres');
            UI.setInputState(DOM.regName, 'error');
            valid = false;
        } else if (!/^[a-zA-ZáéíóúÁÉÍÓÚñÑ\s]+$/.test(name)) {
            UI.showFieldError(DOM.regNameError, 'Solo letras y espacios');
            UI.setInputState(DOM.regName, 'error');
            valid = false;
        } else {
            UI.setInputState(DOM.regName, 'success');
        }

        // Email
        const email = DOM.regEmail.value.trim().toLowerCase();
        UI.clearFieldError(DOM.regEmailError);
        UI.setInputState(DOM.regEmail, '');

        if (!email) {
            UI.showFieldError(DOM.regEmailError, 'El correo es obligatorio');
            UI.setInputState(DOM.regEmail, 'error');
            valid = false;
        } else if (!validateEmail(email)) {
            UI.showFieldError(DOM.regEmailError, 'Formato de correo inválido');
            UI.setInputState(DOM.regEmail, 'error');
            valid = false;
        } else if (email === DEMO_USER.email) {
            UI.showFieldError(DOM.regEmailError, 'Ese correo ya está en uso');
            UI.setInputState(DOM.regEmail, 'error');
            valid = false;
        } else if (State.users.some(u => u.email === email)) {
            UI.showFieldError(DOM.regEmailError, 'Ya existe una cuenta con ese correo');
            UI.setInputState(DOM.regEmail, 'error');
            valid = false;
        } else {
            UI.setInputState(DOM.regEmail, 'success');
        }

        // Password
        const pass = DOM.regPassword.value;
        UI.clearFieldError(DOM.regPasswordError);
        UI.setInputState(DOM.regPassword, '');

        if (!pass) {
            UI.showFieldError(DOM.regPasswordError, 'La contraseña es obligatoria');
            UI.setInputState(DOM.regPassword, 'error');
            valid = false;
        } else if (pass.length < 6) {
            UI.showFieldError(DOM.regPasswordError, 'Mínimo 6 caracteres');
            UI.setInputState(DOM.regPassword, 'error');
            valid = false;
        } else if (checkPasswordStrength(pass) === 'weak') {
            UI.showFieldError(DOM.regPasswordError, 'Contraseña muy débil');
            UI.setInputState(DOM.regPassword, 'error');
            valid = false;
        } else {
            UI.setInputState(DOM.regPassword, 'success');
        }

        // Confirm password
        const passConfirm = DOM.regPasswordConfirm.value;
        UI.clearFieldError(DOM.regPasswordConfirmError);
        UI.setInputState(DOM.regPasswordConfirm, '');

        if (!passConfirm) {
            UI.showFieldError(DOM.regPasswordConfirmError, 'Confirma tu contraseña');
            UI.setInputState(DOM.regPasswordConfirm, 'error');
            valid = false;
        } else if (passConfirm !== pass) {
            UI.showFieldError(DOM.regPasswordConfirmError, 'Las contraseñas no coinciden');
            UI.setInputState(DOM.regPasswordConfirm, 'error');
            valid = false;
        } else {
            UI.setInputState(DOM.regPasswordConfirm, 'success');
        }

        // Terms
        UI.clearFieldError(DOM.acceptTermsError);
        if (!DOM.acceptTerms.checked) {
            UI.showFieldError(DOM.acceptTermsError, 'Debes aceptar los términos');
            valid = false;
        }

        return valid;
    }

    // ===== REGISTRO =====
    function handleRegister(e) {
        e.preventDefault();
        DOM.registerError.classList.remove('visible');

        if (!validateRegister()) return;

        UI.setLoading(DOM.registerSubmitBtn, true);

        setTimeout(() => {
            const newUser = {
                id: Date.now(),
                name: DOM.regName.value.trim(),
                email: DOM.regEmail.value.trim().toLowerCase(),
                password: simpleHash(DOM.regPassword.value),
                role: 'Cliente', // ✅ Usuario registrado = Cliente
                createdAt: new Date().toISOString()
            };

            State.users.push(newUser);
            Storage.set('maderarteUsers', State.users);

            // Limpiar formulario
            DOM.registerForm.reset();
            DOM.passStrength.className = 'pass-strength';
            DOM.passStrengthText.textContent = 'Ingresa una contraseña segura';
            clearAllErrors();

            UI.setLoading(DOM.registerSubmitBtn, false);

            // 🔄 Cambiar a la pestaña de login con mensaje
            switchAuthTab('login');
            DOM.loginEmail.value = newUser.email;
            DOM.loginError.textContent = '✅ Cuenta creada. Ahora inicia sesión.';
            DOM.loginError.classList.add('visible');
            DOM.loginError.style.background = '#d4f1dd';
            DOM.loginError.style.color = '#1e8449';

            // Restaurar estilos después de 4s
            setTimeout(() => {
                DOM.loginError.style.background = '';
                DOM.loginError.style.color = '';
            }, 4000);

            UI.toast('Cuenta creada como Cliente. Inicia sesión.');
        }, 500);
    }

    // ===== MOSTRAR APP / LOGIN =====
    function showApp() {
        DOM.loginScreen.hidden = true;
        DOM.loginScreen.style.display = 'none';
        DOM.adminApp.hidden = false;
        updateUserChip();
        renderAll();
    }

    function showLogin() {
        DOM.adminApp.hidden = true;
        DOM.loginScreen.hidden = false;
        DOM.loginScreen.style.display = 'flex';
        DOM.loginForm.reset();
        DOM.registerForm.reset();
        DOM.passStrength.className = 'pass-strength';
        clearAllErrors();
        switchAuthTab('login');
    }

    function updateUserChip() {
        const user = State.currentUser || getCurrentUser();
        if (!user) return;

        if (DOM.userName) DOM.userName.textContent = user.name;
        if (DOM.userRole) DOM.userRole.textContent = user.role || 'Administrador';

        if (DOM.userAvatar) {
            const initials = user.name
                .split(' ')
                .map(w => w[0])
                .slice(0, 2)
                .join('')
                .toUpperCase();
            DOM.userAvatar.textContent = initials;
        }
    }

    function logout() {
        UI.confirm('¿Cerrar sesión?', () => {
            clearSession();
            showLogin();
            UI.toast('Sesión cerrada');
        });
    }

    function forgotPassword() {
        UI.toast('Función de recuperación próximamente', 'error');
    }

    // =========================================
    // NAVEGACIÓN
    // =========================================
    const VIEWS = {
        dashboard: { title: 'Dashboard', subtitle: 'Resumen general de tu tienda' },
        products: { title: 'Productos', subtitle: 'Gestiona tu catálogo' },
        orders: { title: 'Pedidos', subtitle: 'Historial de pedidos recibidos' },
        settings: { title: 'Configuración', subtitle: 'Ajustes de la tienda' }
    };

    function switchView(view) {
        State.currentView = view;
        $$arr('[data-view]').forEach(el => el.classList.toggle('active', el.dataset.view === view));
        $$arr('.view').forEach(v => v.classList.remove('active'));
        $('view-' + view)?.classList.add('active');

        const info = VIEWS[view] || VIEWS.dashboard;
        DOM.viewTitle.textContent = info.title;
        DOM.viewSubtitle.textContent = info.subtitle;
        DOM.sidebar.classList.remove('open');

        if (view === 'dashboard') renderDashboard();
        if (view === 'products') renderProductsTable();
        if (view === 'orders') renderOrders();
        if (view === 'settings') renderSettings();
    }

    // =========================================
    // DASHBOARD
    // =========================================
    function renderDashboard() {
        const products = State.products;
        const orders = State.orders;

        DOM.statProducts.textContent = products.length;
        DOM.statOrders.textContent = orders.length;

        const revenue = orders.reduce((sum, o) =>
            sum + (Array.isArray(o.items)
                ? o.items.reduce((s, i) => s + (i.price || 0) * (i.quantity || 1), 0)
                : 0), 0);
        DOM.statRevenue.textContent = formatPrice(revenue);

        const featured = products.filter(p =>
            Array.isArray(p.tags) && p.tags.includes('destacado')
        ).length;
        DOM.statFeatured.textContent = featured;

        DOM.navProductsCount.textContent = products.length;
        DOM.navOrdersCount.textContent = orders.length;

        const recent = [...products].reverse().slice(0, 5);
        DOM.recentProductsList.innerHTML = recent.length
            ? recent.map(p => `
                <div class="recent-item">
                    <img src="${escapeHtml(p.image || PLACEHOLDER)}"
                         alt="${escapeHtml(p.title)}"
                         onerror="this.src='${PLACEHOLDER}'">
                    <div class="recent-info">
                        <strong>${escapeHtml(p.title)}</strong>
                        <small>${escapeHtml(p.category)}</small>
                    </div>
                    <div class="recent-price">${formatPrice(p.price)}</div>
                </div>`).join('')
            : '<p class="empty-table">Aún no hay productos</p>';

        const counts = {};
        products.forEach(p => {
            counts[p.category] = (counts[p.category] || 0) + 1;
        });
        const entries = Object.entries(counts).sort((a, b) => b[1] - a[1]);
        const max = Math.max(...entries.map(e => e[1]), 1);

        DOM.categoryChart.innerHTML = entries.length
            ? entries.map(([cat, count]) => `
                <div class="chart-bar">
                    <div class="chart-bar-head">
                        <span>${escapeHtml(cat)}</span>
                        <span>${count}</span>
                    </div>
                    <div class="chart-bar-track">
                        <div class="chart-bar-fill" style="width:${(count / max) * 100}%"></div>
                    </div>
                </div>`).join('')
            : '<p class="empty-table">Sin datos</p>';
    }

    // =========================================
    // PRODUCTOS
    // =========================================
    function renderProductsTable() {
        const query = (DOM.adminSearch.value || '').trim().toLowerCase();
        const cat = DOM.adminFilterCategory.value;

        const filtered = State.products.filter(p => {
            const matchCat = cat === 'all' || p.category === cat;
            const text = [p.title, p.category, p.material, p.measures, p.description]
                .join(' ').toLowerCase();
            return matchCat && text.includes(query);
        });

        if (!filtered.length) {
            DOM.productsTableBody.innerHTML = `
                <tr><td colspan="6" class="empty-table">
                    <i class="fas fa-box-open"></i>
                    ${State.products.length ? 'Sin resultados' : 'No hay productos. Crea el primero.'}
                </td></tr>`;
            return;
        }

        DOM.productsTableBody.innerHTML = filtered.map(p => {
            const tags = Array.isArray(p.tags) ? p.tags : [];
            const tagsHTML = tags.length
                ? `<div class="tag-list">${tags.map(t =>
                    `<span class="badge badge-${t}">${t}</span>`
                  ).join('')}</div>`
                : '—';

            return `
                <tr data-id="${p.id}">
                    <td>
                        <img class="table-img" src="${escapeHtml(p.image || PLACEHOLDER)}"
                             alt="${escapeHtml(p.title)}"
                             onerror="this.src='${PLACEHOLDER}'">
                    </td>
                    <td>
                        <div class="table-product-name">${escapeHtml(p.title)}</div>
                        <div class="table-product-desc">${escapeHtml(p.description || '—')}</div>
                    </td>
                    <td><span class="badge">${escapeHtml(p.category)}</span></td>
                    <td><strong>${formatPrice(p.price)}</strong></td>
                    <td>${tagsHTML}</td>
                    <td>
                        <div class="table-actions">
                            <button class="btn-edit" data-action="edit" data-id="${p.id}" title="Editar">
                                <i class="fas fa-pen"></i>
                            </button>
                            <button class="btn-delete" data-action="delete" data-id="${p.id}" title="Eliminar">
                                <i class="fas fa-trash"></i>
                            </button>
                        </div>
                    </td>
                </tr>`;
        }).join('');
    }

    // =========================================
    // PEDIDOS
    // =========================================
    function renderOrders() {
        const query = (DOM.ordersSearch.value || '').trim().toLowerCase();
        const orders = [...State.orders].reverse();

        const filtered = query
            ? orders.filter(o =>
                String(o.id || '').includes(query) ||
                JSON.stringify(o.items || []).toLowerCase().includes(query)
            )
            : orders;

        if (!filtered.length) {
            DOM.ordersList.innerHTML = `
                <div class="empty-orders">
                    <i class="fas fa-receipt"></i>
                    <h3>No hay pedidos</h3>
                    <p>Los pedidos aparecerán aquí cuando los clientes los realicen.</p>
                </div>`;
            return;
        }

        DOM.ordersList.innerHTML = filtered.map(o => {
            const items = Array.isArray(o.items) ? o.items : [];
            const total = items.reduce((s, i) => s + (i.price || 0) * (i.quantity || 1), 0);

            return `
                <div class="order-card">
                    <div class="order-head">
                        <div>
                            <strong>Pedido #${o.id || '—'}</strong>
                            <br><small>${formatDate(o.date)}</small>
                        </div>
                        <div class="order-total">${formatPrice(total)}</div>
                    </div>
                    <div class="order-items">
                        ${items.map(i => `
                            <div class="order-item">
                                <img src="${escapeHtml(i.image || PLACEHOLDER)}"
                                     onerror="this.src='${PLACEHOLDER}'"
                                     alt="${escapeHtml(i.title)}">
                                <div class="order-item-title">${escapeHtml(i.title)}</div>
                                <div class="order-item-qty">x${i.quantity}</div>
                                <div class="order-item-sub">${formatPrice((i.price || 0) * i.quantity)}</div>
                            </div>`).join('')}
                    </div>
                </div>`;
        }).join('');
    }

    // =========================================
    // CONFIGURACIÓN
    // =========================================
    function renderSettings() {
        DOM.settingName.value = State.settings.name || '';
        DOM.settingPhone.value = State.settings.phone || '';
        DOM.settingEmail.value = State.settings.email || '';
        DOM.settingAddress.value = State.settings.address || '';
    }

    function saveSettings(e) {
        e.preventDefault();
        State.settings = {
            name: DOM.settingName.value.trim(),
            phone: DOM.settingPhone.value.trim(),
            email: DOM.settingEmail.value.trim(),
            address: DOM.settingAddress.value.trim()
        };
        Storage.set('maderarteSettings', State.settings);
        UI.toast('Configuración guardada');
    }

    // =========================================
    // PRODUCTO MODAL
    // =========================================
    function openProductModal(product = null) {
        State.editingId = product?.id ?? null;
        DOM.productForm.reset();
        State.selectedImages = product
            ? (Array.isArray(product.images) ? product.images : [product.image].filter(Boolean))
            : [];

        if (product) {
            DOM.productModalTitle.innerHTML = '<i class="fas fa-pen"></i> Editar producto';
            DOM.productTitle.value = product.title || '';
            DOM.productCategory.value = product.category || '';
            DOM.productPrice.value = product.price ?? '';
            DOM.productOldPrice.value = product.oldPrice ?? '';
            DOM.productMaterial.value = product.material || '';
            DOM.productMeasures.value = product.measures || '';
            DOM.productDescription.value = product.description || '';

            const tags = Array.isArray(product.tags) ? product.tags : [];
            DOM.tagNuevo.checked = tags.includes('nuevo');
            DOM.tagOferta.checked = tags.includes('oferta');
            DOM.tagDestacado.checked = tags.includes('destacado');
        } else {
            DOM.productModalTitle.innerHTML = '<i class="fas fa-plus-circle"></i> Nuevo producto';
        }

        renderImagePreviews();
        UI.openModal(DOM.productModal);
        setTimeout(() => DOM.productTitle.focus(), 200);
    }

    function closeProductModal() {
        UI.closeModal(DOM.productModal);
        State.selectedImages = [];
        State.editingId = null;
    }

    function renderImagePreviews() {
        DOM.imagePreview.innerHTML = State.selectedImages.map((img, i) => `
            <div class="image-preview-item">
                <img src="${escapeHtml(img)}" alt="Vista previa ${i + 1}">
                <button type="button" class="remove-preview" data-index="${i}" aria-label="Eliminar">
                    <i class="fas fa-times"></i>
                </button>
            </div>
        `).join('');
    }

    function handleImageSelection(e) {
        const files = [...e.target.files].filter(f => f.type.startsWith('image/'));
        e.target.value = '';
        if (!files.length) return;

        if (State.selectedImages.length + files.length > 5) {
            UI.toast('Máximo 5 imágenes', 'error');
            return;
        }

        Promise.all(files.map(file => new Promise((resolve) => {
            const reader = new FileReader();
            reader.onload = (ev) => {
                const img = new Image();
                img.onload = () => {
                    const maxSize = 1000;
                    const scale = Math.min(1, maxSize / Math.max(img.width, img.height));
                    const canvas = document.createElement('canvas');
                    canvas.width = Math.round(img.width * scale);
                    canvas.height = Math.round(img.height * scale);
                    const ctx = canvas.getContext('2d');
                    ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
                    resolve(canvas.toDataURL('image/jpeg', 0.82));
                };
                img.onerror = () => resolve(null);
                img.src = ev.target.result;
            };
            reader.onerror = () => resolve(null);
            reader.readAsDataURL(file);
        }))).then(results => {
            State.selectedImages.push(...results.filter(Boolean));
            renderImagePreviews();
            UI.toast(`${results.filter(Boolean).length} imagen(es) agregada(s)`);
        });
    }

    function handleProductSubmit(e) {
        e.preventDefault();
        const wasEditing = State.editingId !== null;

        const title = DOM.productTitle.value.trim();
        const category = DOM.productCategory.value;
        const price = Number(DOM.productPrice.value);
        const oldPrice = DOM.productOldPrice.value ? Number(DOM.productOldPrice.value) : null;
        const urlImage = DOM.productImageUrl.value.trim();

        const images = State.selectedImages.length
            ? [...State.selectedImages]
            : urlImage ? [urlImage] : [];

        const tags = [];
        if (DOM.tagNuevo.checked) tags.push('nuevo');
        if (DOM.tagOferta.checked) tags.push('oferta');
        if (DOM.tagDestacado.checked) tags.push('destacado');

        if (!title || !category || !Number.isFinite(price) || price < 0) {
            UI.toast('Completa los campos obligatorios', 'error');
            return;
        }
        if (!images.length) {
            UI.toast('Selecciona al menos una imagen', 'error');
            return;
        }
        if (oldPrice && oldPrice <= price) {
            UI.toast('El precio anterior debe ser mayor', 'error');
            return;
        }

        const productData = {
            id: State.editingId ?? Date.now(),
            title,
            category,
            price,
            oldPrice,
            images,
            image: images[0],
            tags,
            material: DOM.productMaterial.value.trim(),
            measures: DOM.productMeasures.value.trim(),
            description: DOM.productDescription.value.trim()
        };

        if (wasEditing) {
            const idx = State.products.findIndex(p => Number(p.id) === Number(State.editingId));
            if (idx !== -1) State.products[idx] = productData;
        } else {
            State.products.push(productData);
        }

        Storage.set('maderarteProducts', State.products);
        closeProductModal();
        renderAll();
        UI.toast(wasEditing ? 'Producto actualizado' : 'Producto agregado');
    }

    // =========================================
    // ELIMINAR PRODUCTO
    // =========================================
    function deleteProduct(id) {
        const product = State.products.find(p => Number(p.id) === Number(id));
        if (!product) return;

        UI.confirm(`¿Eliminar "${product.title}"?`, () => {
            State.products = State.products.filter(p => Number(p.id) !== Number(id));
            Storage.set('maderarteProducts', State.products);
            renderAll();
            UI.toast('Producto eliminado', 'error');
        });
    }

    // =========================================
    // EXPORTAR / IMPORTAR / RESET
    // =========================================
    function exportData() {
        const blob = new Blob([JSON.stringify({
            version: 1,
            exportedAt: new Date().toISOString(),
            products: State.products,
            orders: State.orders,
            settings: State.settings
        }, null, 2)], { type: 'application/json' });
        const url = URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url;
        a.download = `arte-en-madera-backup-${new Date().toISOString().split('T')[0]}.json`;
        a.click();
        URL.revokeObjectURL(url);
        UI.toast('Datos exportados');
    }

    function importData(file) {
        const reader = new FileReader();
        reader.onload = (e) => {
            try {
                const data = JSON.parse(e.target.result);
                if (data.products) {
                    State.products = data.products;
                    Storage.set('maderarteProducts', State.products);
                }
                if (data.orders) {
                    State.orders = data.orders;
                    Storage.set('maderarteOrders', State.orders);
                }
                if (data.settings) {
                    State.settings = data.settings;
                    Storage.set('maderarteSettings', State.settings);
                }
                renderAll();
                UI.toast('Datos importados');
            } catch {
                UI.toast('Archivo inválido', 'error');
            }
        };
        reader.readAsText(file);
    }

    function resetData() {
        UI.confirm('¿Borrar TODOS los datos? Esta acción no se puede deshacer.', () => {
            State.products = [];
            State.orders = [];
            State.cart = [];
            Storage.remove('maderarteProducts');
            Storage.remove('maderarteOrders');
            Storage.remove('maderarteCart');
            renderAll();
            UI.toast('Datos reseteados', 'error');
        });
    }

    // =========================================
    // EVENTOS
    // =========================================
    function initEvents() {
        // Tabs
        DOM.authTabs.forEach(tab => {
            tab.addEventListener('click', () => switchAuthTab(tab.dataset.tab));
        });

        // Login
        DOM.loginForm?.addEventListener('submit', handleLogin);
        DOM.forgotPassBtn?.addEventListener('click', forgotPassword);

        // Registro
        DOM.registerForm?.addEventListener('submit', handleRegister);
        DOM.regPassword?.addEventListener('input', updatePasswordStrength);

        // Live validation
        DOM.loginEmail?.addEventListener('blur', () => {
            const email = DOM.loginEmail.value.trim();
            if (email && validateEmail(email)) {
                UI.setInputState(DOM.loginEmail, 'success');
                UI.clearFieldError(DOM.loginEmailError);
            }
        });

        DOM.regEmail?.addEventListener('blur', () => {
            const email = DOM.regEmail.value.trim().toLowerCase();
            if (!email) return;
            if (validateEmail(email) &&
                !State.users.some(u => u.email === email) &&
                email !== DEMO_USER.email) {
                UI.setInputState(DOM.regEmail, 'success');
                UI.clearFieldError(DOM.regEmailError);
            }
        });

        DOM.regPasswordConfirm?.addEventListener('input', () => {
            if (DOM.regPasswordConfirm.value === DOM.regPassword.value &&
                DOM.regPassword.value) {
                UI.setInputState(DOM.regPasswordConfirm, 'success');
                UI.clearFieldError(DOM.regPasswordConfirmError);
            }
        });

        // Toggle password
        document.addEventListener('click', (e) => {
            const btn = e.target.closest('.toggle-pass');
            if (!btn) return;
            const input = $(btn.dataset.target);
            if (!input) return;
            const isPass = input.type === 'password';
            input.type = isPass ? 'text' : 'password';
            btn.querySelector('i').className = isPass ? 'fas fa-eye-slash' : 'fas fa-eye';
        });

        // Logout
        DOM.logoutBtn?.addEventListener('click', logout);

        // Navegación
        $$arr('[data-view]').forEach(el => {
            el.addEventListener('click', (e) => {
                e.preventDefault();
                switchView(el.dataset.view);
            });
        });

        // Sidebar móvil
        DOM.menuBtn?.addEventListener('click', () => DOM.sidebar.classList.add('open'));
        DOM.sidebarClose?.addEventListener('click', () => DOM.sidebar.classList.remove('open'));

        // Productos
        DOM.newProductBtn?.addEventListener('click', () => openProductModal());
        DOM.openNewProductBtn?.addEventListener('click', () => openProductModal());
        DOM.adminSearch?.addEventListener('input', renderProductsTable);
        DOM.adminFilterCategory?.addEventListener('change', renderProductsTable);

        DOM.productsTableBody?.addEventListener('click', (e) => {
            const btn = e.target.closest('[data-action]');
            if (!btn) return;
            const id = Number(btn.dataset.id);
            const action = btn.dataset.action;

            if (action === 'edit') {
                const product = State.products.find(p => Number(p.id) === id);
                if (product) openProductModal(product);
            } else if (action === 'delete') {
                deleteProduct(id);
            }
        });

        // Modal producto
        DOM.closeProductModal?.addEventListener('click', closeProductModal);
        DOM.cancelProductBtn?.addEventListener('click', closeProductModal);
        DOM.productForm?.addEventListener('submit', handleProductSubmit);
        DOM.productModal?.addEventListener('click', (e) => {
            if (e.target === DOM.productModal) closeProductModal();
        });

        DOM.productImages?.addEventListener('change', handleImageSelection);

        DOM.imagePreview?.addEventListener('click', (e) => {
            const btn = e.target.closest('.remove-preview');
            if (!btn) return;
            State.selectedImages.splice(Number(btn.dataset.index), 1);
            renderImagePreviews();
        });

        // Pedidos
        DOM.ordersSearch?.addEventListener('input', renderOrders);
        DOM.clearOrdersBtn?.addEventListener('click', () => {
            if (!State.orders.length) {
                UI.toast('No hay pedidos', 'error');
                return;
            }
            UI.confirm('¿Vaciar todos los pedidos?', () => {
                State.orders = [];
                Storage.set('maderarteOrders', State.orders);
                renderAll();
                UI.toast('Pedidos vaciados', 'error');
            });
        });

        // Configuración
        DOM.settingsForm?.addEventListener('submit', saveSettings);
        DOM.exportDataBtn?.addEventListener('click', exportData);
        DOM.importDataBtn?.addEventListener('click', () => DOM.importFileInput?.click());
        DOM.importFileInput?.addEventListener('change', (e) => {
            if (e.target.files[0]) {
                importData(e.target.files[0]);
                e.target.value = '';
            }
        });
        DOM.resetDataBtn?.addEventListener('click', resetData);

        // Confirmación
        DOM.closeConfirmModal?.addEventListener('click', () => UI.closeModal(DOM.confirmModal));
        DOM.cancelConfirmBtn?.addEventListener('click', () => UI.closeModal(DOM.confirmModal));
        DOM.confirmActionBtn?.addEventListener('click', () => {
            if (typeof State.confirmAction === 'function') State.confirmAction();
            UI.closeModal(DOM.confirmModal);
        });
        DOM.confirmModal?.addEventListener('click', (e) => {
            if (e.target === DOM.confirmModal) UI.closeModal(DOM.confirmModal);
        });

        // Escape
        document.addEventListener('keydown', (e) => {
            if (e.key === 'Escape') {
                closeProductModal();
                UI.closeModal(DOM.confirmModal);
                DOM.sidebar.classList.remove('open');
            }
        });

        // Sync entre pestañas
        window.addEventListener('storage', (e) => {
            if (e.key === 'maderarteProducts') {
                State.products = Storage.get('maderarteProducts');
                renderAll();
            }
            if (e.key === 'maderarteOrders') {
                State.orders = Storage.get('maderarteOrders');
                renderAll();
            }
            if (e.key === 'maderarteUsers') {
                State.users = Storage.get('maderarteUsers');
            }
        });
    }

    // =========================================
    // RENDER GLOBAL
    // =========================================
    function renderAll() {
        renderDashboard();
        if (State.currentView === 'products') renderProductsTable();
        if (State.currentView === 'orders') renderOrders();
    }

    // =========================================
    // INIT
    // =========================================
    function init() {
        console.log('🪵 Panel Admin · Arte en Madera');
        initEvents();

        if (isLoggedIn()) {
            const user = getCurrentUser();
            // 🔒 Seguridad extra: si el usuario guardado es Cliente, cerrar sesión
            if (user && user.role === 'Cliente') {
                clearSession();
                showLogin();
                UI.toast('Sesión cerrada. Los clientes no pueden acceder al panel.', 'error');
                return;
            }
            State.currentUser = user;
            showApp();
        } else {
            showLogin();
        }
    }

    if (document.readyState === 'loading') {
        document.addEventListener('DOMContentLoaded', init, { once: true });
    } else {
        init();
    }

})();