'use strict';

/* =========================================
   CREACIONES MARCANO - SCRIPT PRINCIPAL
   ========================================= */

const $ = id => document.getElementById(id);

// =========================================
// DOM
// =========================================
const dom = {
    // Producto
    modal: $('productModal'),
    form: $('productForm'),
    open: $('openAddProductBtn'),
    close: $('closeProductModal'),
    cancel: $('cancelProductBtn'),
    grid: $('productsGrid'),
    title: $('productTitle'),
    category: $('productCategory'),
    price: $('productPrice'),
    oldPrice: $('productOldPrice'),
    imageUrl: $('productImageUrl'),
    description: $('productDescription'),
    search: $('searchInput'),
    menu: $('menuToggle'),
    nav: $('nav'),
    images: $('productImages'),
    imagePreview: $('imagePreview'),
    modalTitle: $('productModalTitle'),
    tagNuevo: $('tagNuevo'),
    tagOferta: $('tagOferta'),
    tagDestacado: $('tagDestacado'),
    loginModal: $('loginModal'),
    openLoginBtn: $('openLoginBtn'),
    closeLoginBtn: $('closeLoginBtn'),
    loginForm: $('loginForm'),
    loginEmail: $('loginEmail'),
    loginPassword: $('loginPassword'),
    loginError: $('loginError'),

    // Carrito
    cartBtn: $('cartBtn'),
    cartPanel: $('cartPanel'),
    closeCartBtn: $('closeCartBtn'),
    cartBackdrop: $('cartBackdrop'),
    cartItems: $('cartItems'),
    cartTotal: $('cartTotal'),
    cartCount: $('cartCount'),
    checkoutBtn: $('checkoutBtn'),

    // Campos extra
    material: $('productMaterial'),
    measures: $('productMeasures'),

    // 👇 FIX: referencias del modal de recorte
    cropModal: $('cropModal'),
    cropImage: $('cropImage'),
    applyCropBtn: $('applyCropBtn'),
    cancelCropBtn: $('cancelCropBtn'),
    cancelCropAction: $('cancelCropAction')
};

// =========================================
// ESTADO
// =========================================
let products = loadProducts();
let cart = loadCart();
let filesToCrop = [];
let cropper = null;

let editingId = null;
let selectedImages = [];
let activeCategory = 'all';
let activeTag = null;

// =========================================
// UTILIDADES
// =========================================
function loadProducts() {
    try {
        const saved = JSON.parse(localStorage.getItem('maderarteProducts'));
        return Array.isArray(saved) ? saved : [];
    } catch {
        return [];
    }
}

function loadCart() {
    try {
        const saved = JSON.parse(localStorage.getItem('maderarteCart'));
        return Array.isArray(saved) ? saved : [];
    } catch {
        return [];
    }
}

function escapeHtml(value) {
    return String(value ?? '')
        .replace(/&/g, '&amp;')
        .replace(/</g, '&lt;')
        .replace(/>/g, '&gt;')
        .replace(/"/g, '&quot;')
        .replace(/'/g, '&#039;');
}

function saveProducts() {
    localStorage.setItem('maderarteProducts', JSON.stringify(products));
}

function saveCart() {
    localStorage.setItem('maderarteCart', JSON.stringify(cart));
}

function getProductImages(product) {
    if (product.images && Array.isArray(product.images)) {
        return product.images;
    }
    return product.image ? [product.image] : [];
}

// =========================================
// MODAL PRODUCTO
// =========================================
function openModal(product = null) {
    editingId = product?.id ?? null;
    dom.form.reset();

    selectedImages = product
        ? (Array.isArray(product.images)
            ? product.images
            : product.image ? [product.image] : [])
        : [];

    if (product) {
        dom.modalTitle.innerHTML =
            '<i class="fas fa-pen"></i> Editar producto';

        dom.title.value = product.title || '';
        dom.category.value = product.category || '';
        dom.price.value = product.price ?? '';
        dom.oldPrice.value = product.oldPrice ?? '';
        dom.material.value = product.material || '';
        dom.measures.value = product.measures || '';
        dom.description.value = product.description || '';

        const tags = Array.isArray(product.tags) ? product.tags : [];

        if (dom.tagNuevo) {
            dom.tagNuevo.checked = tags.includes('nuevo');
        }

        if (dom.tagOferta) {
            dom.tagOferta.checked = tags.includes('oferta');
        }

        if (dom.tagDestacado) {
            dom.tagDestacado.checked = tags.includes('destacado');
        }
    } else {
        dom.modalTitle.innerHTML =
            '<i class="fas fa-plus-circle"></i> Nuevo producto';
    }

    renderImagePreviews();
    dom.modal.classList.add('open');
    dom.modal.setAttribute('aria-hidden', 'false');
    document.body.style.overflow = 'hidden';
}

function closeModal() {
    dom.modal.classList.remove('open');
    dom.modal.setAttribute('aria-hidden', 'true');
    document.body.style.overflow = '';
    selectedImages = [];
    renderImagePreviews();
}

// =========================================
// RENDER PRODUCTOS
// =========================================
function renderProducts() {
    const query = (dom.search?.value || '').trim().toLowerCase();

    const visibleProducts = products.filter(product => {
        const categoryMatch =
            activeCategory === 'all' ||
            product.category === activeCategory;

        const tagMatch =
            !activeTag ||
            (Array.isArray(product.tags) &&
             product.tags.includes(activeTag));

        const text = [
            product.title,
            product.category,
            product.material,
            product.measures,
            product.description
        ].join(' ').toLowerCase();

        return categoryMatch && tagMatch && text.includes(query);
    });

    if (!visibleProducts.length) {
        dom.grid.innerHTML = `
            <div class="empty-products">
                <i class="fas fa-box-open"></i>
                <h3>No hay productos todavía</h3>
                <p>Agrega tu primer producto usando el botón superior.</p>
            </div>`;
        return;
    }

    renderProductList(visibleProducts);
}

function renderProductList(list) {
    if (!dom.grid) return;

    dom.grid.innerHTML = list.map(product => {
        const images = getProductImages(product);
        const image = images[0] || '';

        return `
            <article class="product-card">
                <div class="product-card-image">
                    <img src="${escapeHtml(image)}"
                         alt="${escapeHtml(product.title)}">

                    <div class="product-actions-top">
                        <button type="button"
                                class="edit-product"
                                data-id="${product.id}">
                            <i class="fas fa-pen"></i>
                        </button>

                        <button type="button"
                                class="delete-product"
                                data-id="${product.id}">
                            <i class="fas fa-trash"></i>
                        </button>
                    </div>
                </div>

                <div class="product-card-content">
                    <h3>${escapeHtml(product.title)}</h3>
                    <p>${escapeHtml(product.description || '')}</p>
                    <strong>$${Number(product.price).toFixed(2)}</strong>

                    <button type="button"
                            class="btn add-to-cart"
                            data-id="${product.id}">
                        <i class="fas fa-cart-plus"></i>
                        Agregar al carrito
                    </button>
                </div>
            </article>
        `;
    }).join('');
}

// =========================================
// IMÁGENES: RECORTE
// =========================================
function renderImagePreviews() {
    dom.imagePreview.innerHTML = selectedImages.map((image, index) => `
        <div class="image-preview-item">
            <img src="${escapeHtml(image)}" alt="Vista previa ${index + 1}">
            <button
                type="button"
                class="remove-preview"
                data-index="${index}"
                aria-label="Eliminar imagen ${index + 1}">
                &times;
            </button>
        </div>
    `).join('');

    dom.imagePreview.querySelectorAll('.remove-preview').forEach(button => {
        button.addEventListener('click', () => {
            selectedImages.splice(Number(button.dataset.index), 1);
            renderImagePreviews();
        });
    });
}

function handleImageSelection(event) {
    const files = [...event.target.files].filter(file =>
        file.type.startsWith('image/')
    );

    if (selectedImages.length + files.length > 5) {
        alert('Solo puedes seleccionar hasta 5 imágenes.');
        event.target.value = '';
        return;
    }

    filesToCrop = files;
    event.target.value = '';
    processNextImage();
}

function processNextImage() {
    if (!filesToCrop.length) return;

    const file = filesToCrop.shift();
    const reader = new FileReader();

    reader.onload = event => {
        if (!dom.cropImage) return;

        dom.cropImage.src = event.target.result;

        dom.cropImage.onload = () => {
            if (cropper) cropper.destroy();

            cropper = new Cropper(dom.cropImage, {
                viewMode: 1,
                autoCropArea: 0.9,
                responsive: true,
                background: false
            });

            dom.cropModal.classList.add('open');
            dom.cropModal.setAttribute('aria-hidden', 'false');
        };
    };

    reader.readAsDataURL(file);
}

function closeCropModal() {
    if (cropper) {
        cropper.destroy();
        cropper = null;
    }

    dom.cropModal?.classList.remove('open');
    dom.cropModal?.setAttribute('aria-hidden', 'true');
}

function applyCrop() {
    if (!cropper) {
        alert('Selecciona una imagen para recortar.');
        return;
    }

    const canvas = cropper.getCroppedCanvas({
        maxWidth: 1600,
        maxHeight: 1600,
        imageSmoothingEnabled: true,
        imageSmoothingQuality: 'high'
    });

    if (!canvas) {
        alert('No se pudo recortar la imagen.');
        return;
    }

    const croppedImage = canvas.toDataURL('image/jpeg', 0.85);

    selectedImages.push(croppedImage);
    renderImagePreviews();
    closeCropModal();

    if (filesToCrop.length > 0) {
        setTimeout(processNextImage, 150);
    }
}

// =========================================
// GUARDAR PRODUCTO
// =========================================
dom.form?.addEventListener('submit', event => {
    event.preventDefault();

    const wasEditing = editingId !== null;
    const title = dom.title.value.trim();
    const category = dom.category.value;
    const price = Number(dom.price.value);
    const oldPrice = dom.oldPrice.value
        ? Number(dom.oldPrice.value)
        : null;

    const urlImage = dom.imageUrl.value.trim();
    const images = selectedImages.length
        ? [...selectedImages]
        : urlImage
            ? [urlImage]
            : [];

    const tags = [];

    if (dom.tagNuevo?.checked) tags.push('nuevo');
    if (dom.tagOferta?.checked) tags.push('oferta');
    if (dom.tagDestacado?.checked) tags.push('destacado');

    if (!title || !category || !Number.isFinite(price) || price < 0) {
        alert('Completa correctamente los campos obligatorios.');
        return;
    }

    if (!images.length) {
        alert('Selecciona al menos una imagen.');
        return;
    }

    const productData = {
        id: editingId ?? Date.now(),
        title,
        category,
        price,
        oldPrice,
        images,
        image: images[0],
        tags,
        material: dom.material.value.trim(),
        measures: dom.measures.value.trim(),
        description: dom.description.value.trim()
    };

    if (wasEditing) {
        const index = products.findIndex(
            product => Number(product.id) === Number(editingId)
        );

        if (index !== -1) {
            products[index] = productData;
        }
    } else {
        products.push(productData);
    }

    saveProducts();
    renderProducts();
    closeModal();
    editingId = null;

    alert(
        wasEditing
            ? 'Producto actualizado correctamente.'
            : 'Producto agregado correctamente.'
    );
});

// =========================================
// EVENTOS BÁSICOS
// =========================================
dom.open?.addEventListener('click', () => openModal());
dom.close?.addEventListener('click', closeModal);
dom.cancel?.addEventListener('click', closeModal);
dom.search?.addEventListener('input', renderProducts);

dom.modal?.addEventListener('click', event => {
    if (event.target === dom.modal) {
        closeModal();
    }
});

dom.menu?.addEventListener('click', () => {
    const open = dom.nav.classList.toggle('open');
    dom.menu.setAttribute('aria-expanded', String(open));
});

// Filtros
document.querySelectorAll('.filter-btn').forEach(button => {
    button.addEventListener('click', () => {
        document.querySelectorAll('.filter-btn')
            .forEach(item => item.classList.remove('active'));

        button.classList.add('active');
        activeCategory = button.dataset.category || 'all';
        activeTag = button.dataset.tag || null;

        renderProducts();
    });
});

// =========================================
// IMÁGENES: LISTENERS (FIX)
// =========================================
dom.images?.addEventListener('change', handleImageSelection);
dom.applyCropBtn?.addEventListener('click', applyCrop);

dom.cancelCropBtn?.addEventListener('click', () => {
    filesToCrop = [];
    closeCropModal();
});

dom.cancelCropAction?.addEventListener('click', () => {
    filesToCrop = [];
    closeCropModal();
});

// =========================================
// CARRITO
// =========================================
function openCart() {
    dom.cartPanel.classList.add('open');
    dom.cartBackdrop.classList.add('open');
    dom.cartPanel.setAttribute('aria-hidden', 'false');
}

function closeCart() {
    dom.cartPanel.classList.remove('open');
    dom.cartBackdrop.classList.remove('open');
    dom.cartPanel.setAttribute('aria-hidden', 'true');
}

dom.cartBtn?.addEventListener('click', openCart);
dom.closeCartBtn?.addEventListener('click', closeCart);
dom.cartBackdrop?.addEventListener('click', closeCart);

function addToCart(id) {
    const product = products.find(
        item => Number(item.id) === Number(id)
    );

    if (!product) return;

    const item = cart.find(
        productItem => Number(productItem.id) === Number(id)
    );

    if (item) {
        item.quantity += 1;
    } else {
        cart.push({
            id: product.id,
            title: product.title,
            price: Number(product.price) || 0,
            image: getProductImages(product)[0] || '',
            quantity: 1
        });
    }

    saveCart();
    renderCart();
    openCart();
}

function renderCart() {
    if (!dom.cartItems) return;

    dom.cartItems.innerHTML = cart.length
        ? cart.map(item => `<p>${escapeHtml(item.title)}</p>`).join('')
        : '<p>El carrito está vacío.</p>';

    if (dom.cartCount) {
        dom.cartCount.textContent = cart.reduce(
            (total, item) => total + item.quantity,
            0
        );
    }
}

// =========================================
// ELIMINAR PRODUCTO
// =========================================
function deleteProduct(id) {
    const product = products.find(item => item.id === id);
    if (!product) return;

    if (!confirm(`¿Eliminar "${product.title}"?`)) return;

    products = products.filter(item => item.id !== id);
    saveProducts();
    renderProducts();
}

dom.grid.addEventListener('click', event => {
    const editButton = event.target.closest('.edit-product');
    const deleteButton = event.target.closest('.delete-product');
    const cartButton = event.target.closest('.add-to-cart');

    if (editButton) {
        const product = products.find(
            item => item.id === Number(editButton.dataset.id)
        );

        if (product) openModal(product);
        return;
    }

    if (deleteButton) {
        deleteProduct(Number(deleteButton.dataset.id));
        return;
    }

    if (cartButton) {
        addToCart(Number(cartButton.dataset.id));
    }
});

// =========================================
// LOGIN
// =========================================
dom.openLoginBtn?.addEventListener('click', () => {
    dom.loginModal.classList.add('open');
    dom.loginModal.setAttribute('aria-hidden', 'false');
});

dom.closeLoginBtn?.addEventListener('click', () => {
    dom.loginModal.classList.remove('open');
    dom.loginModal.setAttribute('aria-hidden', 'true');
});

dom.loginForm?.addEventListener('submit', event => {
    event.preventDefault();
    // Login demo
    if (dom.loginEmail.value === 'admin@demo.com' &&
        dom.loginPassword.value === 'admin123') {
        dom.loginModal.classList.remove('open');
    } else {
        dom.loginError.textContent = 'Credenciales incorrectas';
        dom.loginError.classList.add('visible');
    }
});

// =========================================
// INIT
// =========================================
renderProducts();
renderCart();