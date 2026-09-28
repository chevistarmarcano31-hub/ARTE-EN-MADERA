/* ═══════════════════════════════════════════
   ARTE EN MADERA · Script optimizado
   Módulo IIFE · Event delegation · Sin frameworks
   ═══════════════════════════════════════════ */
(() => {
'use strict';

/* ── Helpers ── */
const $ = id => document.getElementById(id);
const $$ = sel => document.querySelectorAll(sel);
const esc = v => String(v ?? '').replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const fp = p => `$${Number(p).toFixed(2)}`;
const PH = 'data:image/svg+xml;utf8,' + encodeURIComponent(
  '<svg xmlns="http://www.w3.org/2000/svg" width="400" height="400"><rect fill="#e9e1d7" width="400" height="400"/><text x="50%" y="50%" fill="#8b7d6b" font-size="20" text-anchor="middle" dy=".3em">Sin imagen</text></svg>'
);

/* ══════ Storage ══════ */
const S = {
  get(k){ try { const d = JSON.parse(localStorage.getItem(k)); return Array.isArray(d) ? d : []; } catch { return []; } },
  set(k, v){ try { localStorage.setItem(k, JSON.stringify(v)); return 1; } catch { UI.toast('Sin espacio', 'err'); return 0; } },
  wipe(){ ['aem_products', 'aem_cart', 'aem_orders', 'aem_settings'].forEach(k => localStorage.removeItem(k)); }
};

/* ══════ Estado ══════ */
const St = {
  prod: S.get('aem_products'),
  cart: S.get('aem_cart'),
  imgs: [], cropper: null, files: [],
  editId: null, cat: 'all', tag: null, q: ''
};

/* ══════ DOM cacheado ══════ */
const D = {
  grid: $('productsGrid'), form: $('productForm'), modal: $('productModal'), prev: $('imagePreview'),
  cart: $('cartPanel'), cartItems: $('cartItems'), cartTotal: $('cartTotal'),
  cropM: $('cropModal'), cropImg: $('cropImage'),
  confirm: $('confirmModal'), confirmMsg: $('confirmMsg'),
  nav: $('nav'), menu: $('menuToggle'), navOv: $('navOverlay')
};

/* ══════ UI helpers ══════ */
const UI = {
  toast(m, t){
    $('toastMsg').textContent = m;
    const i = $('toast').querySelector('i');
    i.className = t === 'err' ? 'fas fa-exclamation-circle' : 'fas fa-check-circle';
    $('toast').style.background = t === 'err' ? '#c0392b' : '';
    $('toast').classList.add('on');
    clearTimeout(this._t);
    this._t = setTimeout(() => $('toast').classList.remove('on'), 2200);
  },
  mo(el, o){
    el.classList.toggle('open', o);
    el.setAttribute('aria-hidden', !o);
    document.body.style.overflow = o ? 'hidden' : '';
  },
  ask(msg, cb){ D.confirmMsg.textContent = msg; St._cb = cb; this.mo(D.confirm, 1); }
};
window.UI = UI;

const imgs = p => Array.isArray(p.images) && p.images.length ? p.images : (p.image ? [p.image] : []);

/* ══════ RENDER PRODUCTOS ══════ */
const render = () => {
  const list = St.prod.filter(p => {
    const c = St.cat === 'all' || p.category === St.cat;
    const t = !St.tag || (p.tags || []).includes(St.tag);
    const x = [p.title, p.category, p.material, p.measures, p.description].join(' ').toLowerCase().includes(St.q);
    return c && t && x;
  }).sort((a, b) => {
    /* Destacados primero */
    const da = (a.tags || []).includes('destacado') ? 1 : 0;
    const db = (b.tags || []).includes('destacado') ? 1 : 0;
    return db - da;
  });

  if (!St.prod.length){
    D.grid.innerHTML = '<div class="emp"><i class="fas fa-box-open"></i><h3>No hay productos</h3><p>Agrega el primero.</p></div>';
    return;
  }
  if (!list.length){
    D.grid.innerHTML = '<div class="emp"><i class="fas fa-search"></i><h3>Sin resultados</h3></div>';
    return;
  }

  const frag = document.createDocumentFragment();
  list.forEach(p => {
    const im = imgs(p), main = im[0] || PH, multi = im.length > 1, tg = p.tags || [];
    const dsc = p.oldPrice && +p.oldPrice > +p.price ? Math.round((1 - p.price / p.oldPrice) * 100) : 0;

    const c = document.createElement('article');
    c.className = 'card';
    c.dataset.id = p.id;
    c.innerHTML = `
      <div class="ci">
        <img src="${esc(main)}" loading="lazy" onerror="this.src='${PH}'" alt="${esc(p.title)}">
        ${tg.length ? `<div class="tt">${tg.map(t => `<span class="tg2 ${t}">${t}</span>`).join('')}</div>` : ''}
        ${dsc > 0 ? `<span class="bds">-${dsc}%</span>` : ''}
        ${multi ? `<span class="imn"><i class="fas fa-images"></i> ${im.length}</span>` : ''}
        <div class="cac">
          <button type="button" data-a="edit" aria-label="Editar"><i class="fas fa-pen"></i></button>
          <button type="button" data-a="del" aria-label="Eliminar"><i class="fas fa-trash"></i></button>
        </div>
      </div>
      <div class="cb2">
        <h3>${esc(p.title)}</h3>
        <p>${esc(p.description || '')}</p>
        ${dsc > 0
          ? `<div class="pr"><span class="prc">${fp(p.price)}</span><span class="old">${fp(p.oldPrice)}</span></div>`
          : `<span class="prc">${fp(p.price)}</span>`}
        <button type="button" class="btn p" data-a="cart"><i class="fas fa-cart-plus"></i> Agregar</button>
      </div>`;
    c.dataset.imgs = JSON.stringify(im);
    frag.appendChild(c);
  });
  D.grid.replaceChildren(frag);
};

/* ══════ MODAL PRODUCTO ══════ */
const openModal = (p = null) => {
  St.editId = p?.id ?? null;
  D.form.reset();
  St.imgs = p ? imgs(p) : [];

  if (p){
    $('pTitle').innerHTML = 'Editar producto';
    $('pName').value = p.title || '';
    $('pCat').value = p.category || '';
    $('pPrice').value = p.price ?? '';
    $('pOld').value = p.oldPrice ?? '';
    $('pMat').value = p.material || '';
    $('pMed').value = p.measures || '';
    $('pDesc').value = p.description || '';
    const t = p.tags || [];
    $('tN').checked = t.includes('nuevo');
    $('tO').checked = t.includes('oferta');
    $('tD').checked = t.includes('destacado');
  } else {
    $('pTitle').innerHTML = 'Nuevo producto';
  }

  renderPrev();
  UI.mo(D.modal, 1);
  setTimeout(() => $('pName').focus(), 300);
};

const renderPrev = () => {
  D.prev.innerHTML = St.imgs.map((x, i) =>
    `<div class="pvi"><img src="${esc(x)}" alt=""><button type="button" data-i="${i}">&times;</button>${i ? '' : '<span class="lbl">Principal</span>'}</div>`
  ).join('');
};

const processImg = () => {
  if (!St.files.length) return;
  const f = St.files.shift();
  const r = new FileReader();
  r.onload = e => {
    D.cropImg.src = e.target.result;
    D.cropImg.onload = () => {
      if (typeof Cropper === 'undefined'){ UI.toast('Cropper no cargado', 'err'); return; }
      if (St.cropper) St.cropper.destroy();
      St.cropper = new Cropper(D.cropImg, { viewMode: 1, autoCropArea: 0.9, background: false });
      UI.mo(D.cropM, 1);
    };
  };
  r.readAsDataURL(f);
};

/* ══════ GUARDAR PRODUCTO ══════ */
D.form.addEventListener('submit', e => {
  e.preventDefault();
  const wasEdit = St.editId !== null;
  const t = $('pName').value.trim();
  const c = $('pCat').value;
  const p = +$('pPrice').value;
  const op = $('pOld').value ? +$('pOld').value : null;
  const url = $('pUrl').value.trim();
  const im = St.imgs.length ? [...St.imgs] : (url ? [url] : []);
  const tg = [$('tN'), $('tO'), $('tD')].filter(x => x.checked).map(x => x.value);

  if (!t || !c || !Number.isFinite(p) || p < 0){ UI.toast('Completa los campos', 'err'); return; }
  if (!im.length){ UI.toast('Sube una imagen', 'err'); return; }
  if (op && op <= p){ UI.toast('Precio anterior debe ser mayor', 'err'); return; }

  const data = {
    id: St.editId ?? Date.now(), title: t, category: c,
    price: p, oldPrice: op, images: im, image: im[0], tags: tg,
    material: $('pMat').value.trim(),
    measures: $('pMed').value.trim(),
    description: $('pDesc').value.trim()
  };

  if (wasEdit){
    const i = St.prod.findIndex(x => +x.id === +St.editId);
    if (i > -1) St.prod[i] = data;
  } else {
    St.prod.push(data);
  }

  if (S.set('aem_products', St.prod)){
    render();
    UI.mo(D.modal, 0);
    St.imgs = [];
    St.editId = null;
    UI.toast(wasEdit ? 'Actualizado' : 'Agregado');
  }
});

/* ══════ CARRITO ══════ */
const addCart = id => {
  const p = St.prod.find(x => +x.id === +id);
  if (!p) return;
  const i = St.cart.find(x => +x.id === +id);
  if (i) i.quantity++;
  else St.cart.push({ id: p.id, title: p.title, price: +p.price || 0, image: imgs(p)[0] || PH, quantity: 1 });
  S.set('aem_cart', St.cart);
  renderCart();
  openCart();
  UI.toast(`${p.title} agregado`);
};

const renderCart = () => {
  const qty = St.cart.reduce((s, i) => s + i.quantity, 0);
  [$('cartCount'), $('cartCountM')].forEach(el => { if (el) el.textContent = qty; });

  if (!St.cart.length){
    D.cartItems.innerHTML = '<div class="ce"><i class="fas fa-shopping-cart"></i><p>Tu carrito está vacío</p></div>';
    D.cartTotal.textContent = '$0.00';
    return;
  }

  let tot = 0;
  const frag = document.createDocumentFragment();
  St.cart.forEach(i => {
    const s = i.price * i.quantity;
    tot += s;
    const el = document.createElement('div');
    el.className = 'cit';
    el.dataset.id = i.id;
    el.innerHTML = `
      <img src="${esc(i.image)}" onerror="this.src='${PH}'" alt="">
      <div>
        <b>${esc(i.title)}</b>
        <small>${fp(i.price)}</small>
        <div class="a3">
          <button type="button" class="qb" data-a="dec">−</button>
          <span>${i.quantity}</span>
          <button type="button" class="qb" data-a="inc">+</button>
          <button type="button" class="rm" data-a="rm" aria-label="Eliminar"><i class="fas fa-trash-alt"></i></button>
        </div>
      </div>
      <div class="cs">${fp(s)}</div>`;
    frag.appendChild(el);
  });
  D.cartItems.replaceChildren(frag);
  D.cartTotal.textContent = fp(tot);
};

const openCart = () => { D.cart.classList.add('open'); $('cartBackdrop').classList.add('on'); document.body.style.overflow = 'hidden'; };
const closeCart = () => { D.cart.classList.remove('open'); $('cartBackdrop').classList.remove('on'); document.body.style.overflow = ''; };

/* ══════ DELEGACIÓN: grid productos ══════ */
D.grid.addEventListener('click', e => {
  const b = e.target.closest('[data-a]');
  if (!b) return;
  const card = b.closest('.card');
  const id = +card.dataset.id;
  const a = b.dataset.a;

  if (a === 'edit'){
    const p = St.prod.find(x => +x.id === id);
    if (p) openModal(p);
  } else if (a === 'del'){
    const p = St.prod.find(x => +x.id === id);
    UI.ask(`¿Eliminar "${p.title}"?`, () => {
      St.prod = St.prod.filter(x => +x.id !== id);
      S.set('aem_products', St.prod);
      render();
      UI.toast('Eliminado', 'err');
    });
  } else if (a === 'cart'){
    addCart(id);
  }
});

/* ══════ DELEGACIÓN: carrito ══════ */
D.cartItems.addEventListener('click', e => {
  const b = e.target.closest('[data-a]');
  if (!b) return;
  const id = b.closest('.cit').dataset.id;
  const a = b.dataset.a;
  const it = St.cart.find(x => String(x.id) === String(id));
  if (!it) return;

  if (a === 'rm'){
    St.cart = St.cart.filter(x => String(x.id) !== String(id));
    UI.toast('Eliminado', 'err');
  } else if (a === 'inc'){
    it.quantity++;
  } else if (a === 'dec'){
    it.quantity--;
    if (it.quantity <= 0) St.cart = St.cart.filter(x => String(x.id) !== String(id));
  }
  S.set('aem_cart', St.cart);
  renderCart();
});

/* ══════ Imágenes: preview eliminar ══════ */
D.prev.addEventListener('click', e => {
  const b = e.target.closest('button[data-i]');
  if (!b) return;
  St.imgs.splice(+b.dataset.i, 1);
  renderPrev();
});

/* ══════ Selección de imágenes ══════ */
$('pImages').addEventListener('change', e => {
  const files = [...e.target.files].filter(f => f.type.startsWith('image/'));
  e.target.value = '';
  if (!files.length) return;
  if (St.imgs.length + files.length > 5){ UI.toast('Máx 5 imágenes', 'err'); return; }
  St.files = files;
  processImg();
});

/* ══════ Recorte: aplicar ══════ */
$('applyCropBtn').addEventListener('click', () => {
  if (!St.cropper) return;
  const c = St.cropper.getCroppedCanvas({ maxWidth: 1200, maxHeight: 1200, imageSmoothingQuality: 'high' });
  if (!c) return;
  St.imgs.push(c.toDataURL('image/jpeg', 0.85));
  renderPrev();
  St.cropper.destroy();
  St.cropper = null;
  UI.mo(D.cropM, 0);
  if (St.files.length) setTimeout(processImg, 150);
  else UI.toast(`${St.imgs.length} imagen(es) lista(s)`);
});

['cancelCropBtn', 'cancelCropAction'].forEach(id => $(id).addEventListener('click', () => {
  St.files = [];
  if (St.cropper){ St.cropper.destroy(); St.cropper = null; }
  UI.mo(D.cropM, 0);
}));

/* ══════ Modales ══════ */
$('openAddProductBtn').addEventListener('click', () => openModal());
['closeProductModal', 'cancelProductBtn'].forEach(id => $(id).addEventListener('click', () => UI.mo(D.modal, 0)));
D.modal.addEventListener('click', e => { if (e.target === D.modal) UI.mo(D.modal, 0); });

['closeConfirmModal', 'cancelConfirmBtn'].forEach(id => $(id).addEventListener('click', () => UI.mo(D.confirm, 0)));
$('confirmActionBtn').addEventListener('click', () => {
  if (typeof St._cb === 'function') St._cb();
  UI.mo(D.confirm, 0);
});
D.confirm.addEventListener('click', e => { if (e.target === D.confirm) UI.mo(D.confirm, 0); });

/* ══════ Filtros ══════ */
$('filters').addEventListener('click', e => {
  const b = e.target.closest('.f');
  if (!b) return;
  $$('.f').forEach(x => x.classList.remove('on'));
  b.classList.add('on');
  St.cat = b.dataset.cat || 'all';
  St.tag = b.dataset.tag || null;
  render();
});

/* ══════ Búsqueda con debounce ══════ */
let sT;
$('searchInput').addEventListener('input', e => {
  St.q = e.target.value.toLowerCase();
  $('searchClear').classList.toggle('visible', e.target.value.length > 0);
  clearTimeout(sT);
  sT = setTimeout(render, 150);
});
$('searchClear').addEventListener('click', () => {
  St.q = '';
  $('searchInput').value = '';
  $('searchClear').classList.remove('visible');
  render();
});

/* ══════ Carrito: abrir/cerrar ══════ */
$('cartBtn').addEventListener('click', openCart);
$('closeCartBtn').addEventListener('click', closeCart);
$('cartBackdrop').addEventListener('click', closeCart);

/* ══════ Checkout por WhatsApp ══════ */
$('checkoutBtn').addEventListener('click', () => {
  if (!St.cart.length){ UI.toast('Carrito vacío', 'err'); return; }
  const tot = St.cart.reduce((s, i) => s + i.price * i.quantity, 0);

  const orders = S.get('aem_orders');
  orders.push({ id: Date.now(), date: new Date().toISOString(), items: [...St.cart] });
  S.set('aem_orders', orders);

  const txt = St.cart.map(i => `• ${i.title} x${i.quantity} = ${fp(i.price * i.quantity)}`).join('\n');
  const msg = encodeURIComponent(`¡Hola! Quiero hacer un pedido:\n\n${txt}\n\nTOTAL: ${fp(tot)}`);
  window.open(`https://wa.me/584164961515?text=${msg}`, '_blank');

  St.cart = [];
  S.set('aem_cart', St.cart);
  renderCart();
  closeCart();
  UI.toast('¡Pedido enviado!');
});

/* ══════ Login ══════ */
$('openLoginBtn').addEventListener('click', () => { closeMenu(); UI.mo($('loginModal'), 1); });
$('closeLoginBtn').addEventListener('click', () => UI.mo($('loginModal'), 0));
$('loginModal').addEventListener('click', e => { if (e.target === $('loginModal')) UI.mo($('loginModal'), 0); });
$('loginForm').addEventListener('submit', e => {
  e.preventDefault();
  const em = $('loginEmail').value.trim();
  const p = $('loginPassword').value.trim();
  if (em === 'admin@demo.com' && p === 'admin123'){
    UI.mo($('loginModal'), 0);
    UI.toast('¡Bienvenido!');
  } else {
    $('loginError').textContent = 'Credenciales incorrectas';
    $('loginError').classList.add('on');
  }
});

/* ══════ Exportar / Importar / Borrar ══════ */
$('exportBtn').addEventListener('click', () => {
  if (!St.prod.length){ UI.toast('Sin productos', 'err'); return; }
  const b = new Blob([JSON.stringify({ products: St.prod }, null, 2)], { type: 'application/json' });
  const a = document.createElement('a');
  a.href = URL.createObjectURL(b);
  a.download = `arte-madera-${new Date().toISOString().split('T')[0]}.json`;
  a.click();
  URL.revokeObjectURL(a.href);
  UI.toast('Exportado');
});

$('importBtn').addEventListener('click', () => $('importInput').click());
$('importInput').addEventListener('change', e => {
  const f = e.target.files[0];
  if (!f) return;
  const r = new FileReader();
  r.onload = ev => {
    try {
      const d = JSON.parse(ev.target.result);
      const arr = d.products || d;
      if (!Array.isArray(arr)) throw 0;
      const v = arr.filter(p => p && p.title);
      St.prod = [...St.prod, ...v];
      S.set('aem_products', St.prod);
      render();
      UI.toast(`${v.length} importados`);
    } catch { UI.toast('Archivo inválido', 'err'); }
  };
  r.readAsText(f);
  e.target.value = '';
});

$('clearDataBtn').addEventListener('click', () => {
  UI.ask('¿Borrar TODOS los datos guardados?', () => {
    S.wipe();
    St.prod = [];
    St.cart = [];
    St.imgs = [];
    render();
    renderCart();
    UI.toast('Datos eliminados', 'err');
  });
});

/* ══════ Menú lateral ══════ */
const openMenu = () => {
  D.nav.classList.add('open');
  D.navOv.classList.add('on');
  D.nav.setAttribute('aria-hidden', 'false');
  document.body.style.overflow = 'hidden';
};
const closeMenu = () => {
  D.nav.classList.remove('open');
  D.navOv.classList.remove('on');
  D.nav.setAttribute('aria-hidden', 'true');
  document.body.style.overflow = '';
};

D.menu.addEventListener('click', openMenu);
$('closeMenu').addEventListener('click', closeMenu);
D.navOv.addEventListener('click', closeMenu);

/* Submenú Productos */
$$('.hs > .st').forEach(t => {
  t.addEventListener('click', () => t.closest('.hs').classList.toggle('open'));
});

/* Filtros desde submenú del menú */
$$('#nav .sub a').forEach(a => {
  a.addEventListener('click', () => {
    const tag = a.dataset.tag;
    if (!tag) return;
    St.cat = 'all';
    St.tag = tag;
    $$('.f').forEach(b => b.classList.remove('on'));
    const btn = document.querySelector(`.f[data-tag="${tag}"]`);
    if (btn) btn.classList.add('on');
    render();
    closeMenu();
  });
});

/* Carrito desde menú */
$('cartBtnM').addEventListener('click', () => { closeMenu(); setTimeout(openCart, 200); });

/* Cerrar menú al tocar enlace interno */
$$('#nav .dr-menu a[href^="#"]').forEach(a => {
  a.addEventListener('click', () => setTimeout(closeMenu, 150));
});

/* ══════ ESC: cerrar todo ══════ */
document.addEventListener('keydown', e => {
  if (e.key === 'Escape'){
    closeCart();
    closeMenu();
    [D.modal, D.confirm, D.cropM, $('loginModal')].forEach(m => UI.mo(m, 0));
  }
});

/* ══════ Init ══════ */
render();
renderCart();

})();