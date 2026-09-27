'use strict';

const $ = id => document.getElementById(id);

const dom = {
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

    cartBtn: $('cartBtn'),
    cartPanel: $('cartPanel'),
    closeCartBtn: $('closeCartBtn'),
    cartBackdrop: $('cartBackdrop'),
    cartItems: $('cartItems'),
    cartTotal: $('cartTotal'),
    cartCount: $('cartCount'),
    checkoutBtn: $('checkoutBtn'),

    material: $('productMaterial'),
    measures: $('productMeasures')
};

let products = JSON.parse(localStorage.getItem('maderarteProducts') || '[]');
let selectedImages = [];
let editingId = null;

let activeCategory = 'all';
let activeTag = null;
let cart = loadCart();

const escapeHtml = value => String(value ?? '')
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;')
    .replaceAll("'", '&#039;');

function saveProducts() {
    localStorage.setItem('maderarteProducts', JSON.stringify(products));
}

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
    document.body.style.overflow = 'hidden';
}

function closeModal() {
    dom.modal.classList.remove('open');
    document.body.style.overflow = '';
    selectedImages = [];
    renderImagePreviews();
}

function renderProducts() {
    const query = dom.search.value.trim().toLowerCase();

    const visibleProducts = products.filter(product => {
        const text = [
            product.title,
            product.description,
            product.material,
            product.measures
        ].join(' ').toLowerCase();

        const matchesSearch = text.includes(
            dom.search.value.trim().toLowerCase()
        );

        const matchesCategory =
            activeCategory === 'all' ||
            product.category === activeCategory;

        const matchesTag =
            !activeTag ||
            (Array.isArray(product.tags) &&
             product.tags.includes(activeTag));

        return matchesSearch && matchesCategory && matchesTag;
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

    dom.grid.innerHTML = visibleProducts.map(product => {
        const images = product.images || (product.image ? [product.image] : []);
        const price = Number(product.price) || 0;

        return `
            <article class="product-card">
                <div class="product-card-image">
                    <img src="${escapeHtml(images[0] || '')}"
                         alt="${escapeHtml(product.title)}"
                         loading="lazy">

                    <div class="product-actions-top">
                        <button type="button"
                                class="edit-product"
                                data-id="${product.id}"
                                aria-label="Editar producto">
                            <i class="fas fa-pen"></i>
                        </button>

                        <button type="button"
                                class="delete-product"
                                data-id="${product.id}"
                                aria-label="Eliminar producto">
                            <i class="fas fa-trash"></i>
                        </button>
                    </div>
                </div>

                <div class="product-card-content">
                    <small>${escapeHtml(product.category)}</small>
                    <h3>${escapeHtml(product.title)}</h3>

                    ${product.material
                        ? `<p><strong>Material:</strong>
                           ${escapeHtml(product.material)}</p>`
                        : ''}

                    ${product.measures
                        ? `<p><strong>Medidas:</strong>
                           ${escapeHtml(product.measures)}</p>`
                        : ''}

                    ${product.description
                        ? `<p>${escapeHtml(product.description)}</p>`
                        : ''}

                    <strong>$${price.toFixed(2)}</strong>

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

function compressImage(file) {
    return new Promise((resolve, reject) => {
        const reader = new FileReader();

        reader.onload = event => {
            const image = new Image();

            image.onload = () => {
                const maxSize = 1200;
                const scale = Math.min(1, maxSize / Math.max(image.width, image.height));
                const canvas = document.createElement('canvas');

                canvas.width = Math.round(image.width * scale);
                canvas.height = Math.round(image.height * scale);

                const context = canvas.getContext('2d');
                context.drawImage(image, 0, 0, canvas.width, canvas.height);

                resolve(canvas.toDataURL('image/jpeg', 0.82));
            };

            image.onerror = reject;
            image.src = event.target.result;
        };

        reader.onerror = reject;
        reader.readAsDataURL(file);
    });
}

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

async function handleImageSelection(event) {
    const files = [...event.target.files];

    if (selectedImages.length + files.length > 5) {
        alert('Solo puedes seleccionar hasta 5 imágenes.');
        event.target.value = '';
        return;
    }

    try {
        const images = await Promise.all(
            files.map(file => {
                if (!file.type.startsWith('image/')) {
                    throw new Error('Archivo no válido');
                }

                return compressImage(file);
            })
        );

        selectedImages.push(...images);
        renderImagePreviews();
    } catch (error) {
        alert('No se pudieron cargar una o más imágenes.');
    }

    event.target.value = '';
}

dom.open.addEventListener('click', openModal);
dom.close.addEventListener('click', closeModal);
dom.cancel.addEventListener('click', closeModal);
dom.search.addEventListener('input', renderProducts);
dom.images.addEventListener('change', handleImageSelection);

dom.modal.addEventListener('click', event => {
    if (event.target === dom.modal) closeModal();
});

dom.form.addEventListener('submit', event => {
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

dom.menu?.addEventListener('click', () => {
    const open = dom.nav.classList.toggle('open');
    dom.menu.setAttribute('aria-expanded', String(open));
});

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

dom.search?.addEventListener('input', renderProducts);

$('searchClear')?.addEventListener('click', () => {
    dom.search.value = '';
    renderProducts();
});

renderProducts();

function loadCart() {
    try {
        const saved = JSON.parse(localStorage.getItem('maderarteCart'));
        return Array.isArray(saved) ? saved : [];
    } catch {
        return [];
    }
}

function saveCart() {
    localStorage.setItem('maderarteCart', JSON.stringify(cart));
}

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

function closeCropModal() {
    if (cropper) {
        cropper.destroy();
        cropper = null;
    }

    dom.cropModal.classList.remove('open');
    dom.cropModal.setAttribute('aria-hidden', 'true');
}

function applyCrop() {
    if (!cropper) return;

    const canvas = cropper.getCroppedCanvas({
        maxWidth: 1600,
        maxHeight: 1600,
        imageSmoothingEnabled: true,
        imageSmoothingQuality: 'high'
    });

    const croppedImage = canvas.toDataURL('image/jpeg', 0.85);

    selectedImages.push(croppedImage);
    renderImagePreviews();
    closeCropModal();

    if (filesToCrop.length) {
        setTimeout(processNextImage, 150);
    }
}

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