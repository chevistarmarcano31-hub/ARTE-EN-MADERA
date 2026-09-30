/* ═══════════════════════════════════════════════════════════
   ARTE EN MADERA · Lógica principal (versión producción)
   ═══════════════════════════════════════════════════════════ */
(() => {
'use strict';

/* ══════ ⚙️ CONFIGURACIÓN ══════ */
const CFG = {
  BIN_ID:  'TU_BIN_ID_AQUI',
  API_KEY: 'TU_MASTER_KEY_AQUI',
  WA:      '584164961565',
  SYNC_MS: 30000
};

/* ══════ Utilidades ══════ */
const $  = id  => document.getElementById(id);
const $$ = sel => document.querySelectorAll(sel);
const ROOT = document.documentElement;

const ESC_RE  = /[&<>"']/g;
const ESC_MAP = { '&':'&amp;', '<':'&lt;', '>':'&gt;', '"':'&quot;', "'":'&#39;' };
const esc = v => String(v ?? '').replace(ESC_RE, c => ESC_MAP[c]);

const fp   = p => `$${Number(p).toFixed(2)}`;
const hash = s => { let h = 0; for (let i = 0; i < s.length; i++){ h = ((h << 5) - h) + s.charCodeAt(i); h |= 0; } return Math.abs(h).toString(36); };

const PH = 'data:image/svg+xml;utf8,' + encodeURIComponent(
  '<svg xmlns="http://www.w3.org/2000/svg" width="400" height="400"><rect fill="#e9e1d7" width="400" height="400"/><text x="50%" y="50%" fill="#8b7d6b" font-size="20" text-anchor="middle" dy=".3em">Sin imagen</text></svg>'
);

/* ══════ Productos demo (primera carga) ══════ */
const DEMO = [
  {
    id: 'demo-1',
    title: 'Mesa de Comedor en Roble',
    category: 'mesa',
    price: 320,
    oldPrice: 400,
    material: 'Roble macizo',
    measures: '180 × 90 × 75 cm',
    shipping: 'Envío gratis en Península de Macanao',
    description: 'Mesa de comedor tallada a mano, acabado natural con barniz protector. Pieza única.',
    tags: ['destacado', 'oferta'],
    image: 'https://images.unsplash.com/photo-1533090161767-e6ffed986c88?w=800&q=80',
    images: ['https://images.unsplash.com/photo-1533090161767-e6ffed986c88?w=800&q=80']
  },
  {
    id: 'demo-2',
    title: 'Juego de 4 Sillas Rústicas',
    category: 'silla',
    price: 180,
    material: 'Pino tratado',
    measures: '45 × 45 × 90 cm (c/u)',
    shipping: 'Envío local',
    description: 'Set de 4 sillas individuales con asiento de madera pulida y respaldo alto.',
    tags: ['nuevo'],
    image: 'https://images.unsplash.com/photo-1503602642458-232111445657?w=800&q=80',
    images: ['https://images.unsplash.com/photo-1503602642458-232111445657?w=800&q=80']
  },
  {
    id: 'demo-3',
    title: 'Tabla de Cocina Artesanal',
    category: 'cocina',
    price: 28,
    oldPrice: 40,
    material: 'Cedro',
    measures: '40 × 25 × 2 cm',
    shipping: 'Envío nacional',
    description: 'Tabla de cortar con acabado alimentario y grabado a mano.',
    tags: ['oferta', 'destacado'],
    image: 'https://images.unsplash.com/photo-1594224457860-23ea0db00aaf?w=800&q=80',
    images: ['https://images.unsplash.com/photo-1594224457860-23ea0db00aaf?w=800&q=80']
  },
  {
    id: 'demo-4',
    title: 'Espejo con Marco de Madera',
    category: 'decoracion',
    price: 95,
    material: 'Samán',
    measures: '60 × 90 cm',
    shipping: 'Envío gratis',
    description: 'Espejo decorativo con marco tallado a mano, ideal para recibidores.',
    tags: ['nuevo'],
    image: 'https://images.unsplash.com/photo-1618220179428-22790b461013?w=800&q=80',
    images: ['https://images.unsplash.com/photo-1618220179428-22790b461013?w=800&q=80']
  }
];

/* ══════ Carga diferida de Cropper.js ══════ */
const loadCropper = () => new Promise((resolve, reject) => {
  if (window.Cropper) return resolve(window.Cropper);
  if (!document.querySelector('link[data-cropper]')) {
    const css = document.createElement('link');
    css.rel = 'stylesheet';
    css.href = 'https://cdn.jsdelivr.net/npm/cropperjs@1.6.2/dist/cropper.min.css';
    css.dataset.cropper = '1';
    document.head.appendChild(css);
  }
  const s = document.createElement('script');
  s.src = 'https://cdn.jsdelivr.net/npm/cropperjs@1.6.2/dist/cropper.min.js';
  s.onload = () => resolve(window.Cropper);
  s.onerror = reject;
  document.head.appendChild(s);
});

/* ══════ Estado ══════ */
const St = {
  prod: [], cart: [], imgs: [],
  cropper: null, files: [], editId: null,
  cat: 'all', tag: null, q: '',
  _cb: null, _lastRenderKey: ''
};

/* ══════ LocalStorage ══════ */
const LS = {
  get: k => { try { const d = JSON.parse(localStorage.getItem(k)); return Array.isArray(d) ? d : []; } catch { return []; } },
  set: (k, v) => { try { localStorage.setItem(k, JSON.stringify(v)); return 1; } catch { return 0; } },
  has: k => localStorage.getItem(k) !== null
};

/* ══════ Cloud sync (con protección anti-borrado) ══════ */
const Cloud = {
  on: !CFG.BIN_ID.includes('TU_') && !CFG.API_KEY.includes('TU_'),
  busy: false,
  _lastKey: '',
  async pull() {
    if (!this.on || this.busy) return;
    this.busy = true;
    try {
      const r = await fetch(`https://api.jsonbin.io/v3/b/${CFG.BIN_ID}/latest`, {
        headers: { 'X-Master-Key': CFG.API_KEY }
      });
      if (!r.ok) throw new Error('HTTP ' + r.status);
      const remote = (await r.json()).record?.products || [];

      // 🛡️ PROTECCIÓN: si la nube está vacía pero hay datos locales, subir locales
      if (!remote.length && St.prod.length) {
        console.log('☁️ Nube vacía → subiendo productos locales…');
        await this.push(St.prod);
        this._lastKey = St.prod.map(p => p.id).join(',');
        return;
      }

      const key = remote.map(p => p.id).join(',');
      if (key !== this._lastKey && remote.length) {
        this._lastKey = key;
        St.prod = remote;
        LS.set('aem_products', St.prod);
        St._lastRenderKey = '';
        render();
      }
    } catch (e) {
      console.warn('☁️ pull:', e);
    } finally {
      this.busy = false;
    }
  },
  async push(products) {
    if (!this.on) return;
    try {
      await fetch(`https://api.jsonbin.io/v3/b/${CFG.BIN_ID}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json', 'X-Master-Key': CFG.API_KEY },
        body: JSON.stringify({ products })
      });
    } catch (e) {
      console.warn('☁️ push:', e);
    }
  }
};

const Save = {
  products() { LS.set('aem_products', St.prod); Cloud.push(St.prod); St._lastRenderKey = ''; },
  cart()     { LS.set('aem_cart', St.cart); }
};

/* ══════ DOM cacheado ══════ */
const D = {
  grid: $('productsGrid'), form: $('productForm'), modal: $('productModal'), prev: $('imagePreview'),
  cart: $('cartPanel'), cartItems: $('cartItems'), cartTotal: $('cartTotal'),
  cropM: $('cropModal'), cropImg: $('cropImage'),
  confirm: $('confirmModal'), confirmMsg: $('confirmMsg'),
  nav: $('nav'), menu: $('menuToggle'), navOv: $('navOverlay'),
  loginM: $('loginModal'), recoverM: $('recoverModal'), detailM: $('detailModal'),
  themeBtn: $('themeBtn'), toast: $('toast'), toastMsg: $('toastMsg')
};

/* ══════ UI ══════ */
const UI = {
  toast(m, t) {
    D.toastMsg.textContent = m;
    const i = D.toast.querySelector('i');
    i.className = t === 'err' ? 'fas fa-exclamation-circle' : 'fas fa-check-circle';
    D.toast.style.background = t === 'err' ? '#c0392b' : '';
    D.toast.classList.add('on');
    clearTimeout(this._t);
    this._t = setTimeout(() => D.toast.classList.remove('on'), 2200);
  },
  mo(el, o) {
    if (!el) return;
    el.classList.toggle('open', o);
    el.setAttribute('aria-hidden', !o);
    document.body.style.overflow = o ? 'hidden' : '';
  },
  ask(msg, cb) {
    D.confirmMsg.textContent = msg;
    St._cb = cb;
    this.mo(D.confirm, 1);
  }
};

const imgs = p => Array.isArray(p.images) && p.images.length ? p.images : (p.image ? [p.image] : []);

/* ══════ WhatsApp helper (evita diálogo nativo) ══════ */
const WA = {
  pending: { phone: '', msg: '' },
  open(phone, message) {
    this.pending.phone = phone;
    this.pending.msg = message;
    const enc = encodeURIComponent(message);
    $('waAppBtn').href = `whatsapp://send?phone=${phone}&text=${enc}`;
    $('waWebBtn').href = `https://web.whatsapp.com/send?phone=${phone}&text=${enc}`;
    UI.mo($('waModal'), 1);
  }
};

/* ══════ Render grid ══════ */
function render() {
  const list = St.prod.filter(p => {
    const c = St.cat === 'all' || p.category === St.cat;
    const t = !St.tag || (p.tags || []).includes(St.tag);
    const x = !St.q || [p.title, p.category, p.material, p.measures, p.description]
      .join(' ').toLowerCase().includes(St.q);
    return c && t && x;
  }).sort((a, b) =>
    ((b.tags || []).includes('destacado') ? 1 : 0) -
    ((a.tags || []).includes('destacado') ? 1 : 0)
  );

  const key = St.cat + '|' + St.tag + '|' + St.q + '|' + list.map(p => p.id).join(',');
  if (key === St._lastRenderKey) return;
  St._lastRenderKey = key;

  if (!St.prod.length) {
    D.grid.innerHTML = '<div class="emp"><i class="fas fa-box-open"></i><h3>No hay productos</h3><p>Agrega el primero.</p></div>';
    return;
  }
  if (!list.length) {
    D.grid.innerHTML = '<div class="emp"><i class="fas fa-search"></i><h3>Sin resultados</h3><p>Prueba otra búsqueda</p></div>';
    return;
  }

  const frag = document.createDocumentFragment();
  list.forEach(p => {
    const im = imgs(p), main = im[0] || PH, multi = im.length > 1, tg = p.tags || [];
    const dsc = p.oldPrice && +p.oldPrice > +p.price
      ? Math.round((1 - p.price / p.oldPrice) * 100) : 0;
    const c = document.createElement('article');
    c.className = 'card';
    c.dataset.id = p.id;
    c.innerHTML = `
      <div class="ci">
        <img src="${esc(main)}" loading="lazy" decoding="async" onerror="this.src='${PH}'" alt="${esc(p.title)}">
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
}

/* ══════ Detalle ══════ */
const Detail = {
  p: null, idx: 0,
  open(id) {
    const p = St.prod.find(x => +x.id === +id || String(x.id) === String(id));
    if (!p) return;
    this.p = p; this.idx = 0; this.render(); UI.mo(D.detailM, 1);
  },
  close() { UI.mo(D.detailM, 0); this.p = null; },
  render() {
    const p = this.p; if (!p) return;
    const im = imgs(p), tg = p.tags || [];
    const dsc = p.oldPrice && +p.oldPrice > +p.price
      ? Math.round((1 - p.price / p.oldPrice) * 100) : 0;
    const ICONS = { nuevo: 'fa-certificate', oferta: 'fa-tag', destacado: 'fa-star' };
    const tagsHTML = tg.map(t => `<span class="tg2 ${t}"><i class="fas ${ICONS[t] || 'fa-tag'}"></i> ${t}</span>`).join('');
    const thumbsHTML = im.length > 1
      ? `<div class="detail-thumbs">${im.map((x, i) => `<button class="detail-thumb ${i === this.idx ? 'on' : ''}" data-i="${i}"><img src="${esc(x)}" loading="lazy" decoding="async" alt=""></button>`).join('')}</div>`
      : '';

    $('detailContent').innerHTML = `
      <div class="detail-gallery">
        ${thumbsHTML}
        <div class="detail-main"><img src="${esc(im[this.idx] || PH)}" id="detailMain" alt="${esc(p.title)}" onerror="this.src='${PH}'"></div>
      </div>
      <div class="detail-info">
        <div class="detail-meta"><span>${esc(p.category)}</span><span class="dot"></span><span class="sold"><i class="fas fa-fire"></i> Disponible</span></div>
        <h2 class="detail-title">${esc(p.title)}</h2>
        ${tagsHTML ? `<div class="detail-tags">${tagsHTML}</div>` : ''}
        <div class="detail-price-box">
          <span class="detail-price">${fp(p.price)}</span>
          ${p.oldPrice && dsc > 0 ? `<span class="detail-old">${fp(p.oldPrice)}</span>` : ''}
          ${dsc > 0 ? `<span class="detail-discount">-${dsc}%</span>` : ''}
        </div>
        <div class="detail-feats">
          ${p.material ? `<div><i class="fas fa-tree"></i> Material: <strong>${esc(p.material)}</strong></div>` : ''}
          ${p.measures ? `<div><i class="fas fa-ruler-combined"></i> Medidas: <strong>${esc(p.measures)}</strong></div>` : ''}
          ${p.shipping ? `<div><i class="fas fa-truck"></i> ${esc(p.shipping)}</div>` : ''}
          <div><i class="fas fa-map-marker-alt"></i> El Manglillo, Península de Macanao</div>
        </div>
        ${p.description ? `<p class="detail-desc">${esc(p.description)}</p>` : ''}
        <div class="detail-actions">
          <button class="btn p" id="detailAddBtn"><i class="fas fa-cart-plus"></i> Agregar al carrito</button>
          <div class="detail-share">
            <button id="detailWaBtn"><i class="fab fa-whatsapp"></i> Consultar</button>
            <button id="detailEditBtn"><i class="fas fa-pen"></i> Editar</button>
          </div>
        </div>
      </div>`;

    $('detailMain').addEventListener('click', () => { this.idx = (this.idx + 1) % im.length; this.render(); });
    $$('.detail-thumb').forEach(t => t.addEventListener('click', () => { this.idx = +t.dataset.i; this.render(); }));
    $('detailAddBtn').addEventListener('click', () => addCart(p.id));
    $('detailWaBtn').addEventListener('click', () => {
      WA.open(CFG.WA, `Hola, me interesa: ${p.title}\nPrecio: ${fp(p.price)}\n📍 El Manglillo, Península de Macanao`);
    });
    $('detailEditBtn').addEventListener('click', () => { this.close(); openModal(p); });
  }
};

/* ══════ Modal producto ══════ */
function openModal(p = null) {
  St.editId = p?.id ?? null;
  D.form.reset();
  St.imgs = p ? imgs(p) : [];
  if (p) {
    $('pTitle').textContent = 'Editar producto';
    const map = { pName: 'title', pCat: 'category', pPrice: 'price', pOld: 'oldPrice', pMat: 'material', pMed: 'measures', pShip: 'shipping', pDesc: 'description' };
    Object.entries(map).forEach(([el, key]) => { $(el).value = p[key] ?? ''; });
    const t = p.tags || [];
    $('tN').checked = t.includes('nuevo');
    $('tO').checked = t.includes('oferta');
    $('tD').checked = t.includes('destacado');
  } else {
    $('pTitle').textContent = 'Nuevo producto';
  }
  renderPrev();
  UI.mo(D.modal, 1);
  setTimeout(() => $('pName').focus(), 300);
}

function renderPrev() {
  D.prev.innerHTML = St.imgs.map((x, i) =>
    `<div class="pvi"><img src="${esc(x)}" loading="lazy" decoding="async" alt=""><button type="button" data-i="${i}">&times;</button>${i ? '' : '<span class="lbl">Principal</span>'}</div>`
  ).join('');
}

async function processImg() {
  if (!St.files.length) return;
  const f = St.files.shift();
  const r = new FileReader();
  r.onload = e => {
    D.cropImg.src = e.target.result;
    D.cropImg.onload = async () => {
      if (typeof Cropper === 'undefined') {
        try { await loadCropper(); }
        catch { UI.toast('No se pudo cargar el editor', 'err'); return; }
      }
      if (St.cropper) St.cropper.destroy();
      St.cropper = new Cropper(D.cropImg, { viewMode: 1, autoCropArea: 0.9, background: false });
      UI.mo(D.cropM, 1);
    };
  };
  r.readAsDataURL(f);
}

/* ══════ Init ══════ */
function init() {
  try {
    /* Tema */
    Theme.init();

    /* Productos: si nunca se inicializó, sembrar demo */
    if (!LS.has('aem_products')) {
      St.prod = DEMO.slice();
      LS.set('aem_products', St.prod);
      console.log('🌱 Productos demo cargados por primera vez');
    } else {
      St.prod = LS.get('aem_products');
    }

    /* Carrito */
    St.cart = LS.get('aem_cart');

    /* Render inicial */
    render();
    renderCart();
    updateUserUI();

    /* Nube */
    if (Cloud.on) {
      console.log('☁️ Sincronización activa');
      Cloud.pull();
      setInterval(() => {
        if (document.visibilityState === 'visible') Cloud.pull();
      }, CFG.SYNC_MS);
      document.addEventListener('visibilitychange', () => {
        if (!document.hidden) Cloud.pull();
      }, { passive: true });
    } else {
      console.warn('⚠️ Nube desactivada (configura CFG.BIN_ID y CFG.API_KEY)');
    }
  } catch (err) {
    console.error('❌ Error en init:', err);
  }
}

/* ══════ Guardar producto ══════ */
D.form.addEventListener('submit', e => {
  e.preventDefault();
  const wasEdit = St.editId !== null;
  const t  = $('pName').value.trim();
  const c  = $('pCat').value;
  const p  = +$('pPrice').value;
  const op = $('pOld').value ? +$('pOld').value : null;
  const url = $('pUrl').value.trim();
  const im = St.imgs.length ? [...St.imgs] : (url ? [url] : []);
  const tg = [$('tN'), $('tO'), $('tD')].filter(x => x.checked).map(x => x.value);

  if (!t || !c || !Number.isFinite(p) || p < 0) { UI.toast('Completa los campos', 'err'); return; }
  if (!im.length) { UI.toast('Sube una imagen o pega una URL', 'err'); return; }
  if (op && op <= p) { UI.toast('Precio anterior debe ser mayor', 'err'); return; }

  const data = {
    id: St.editId ?? ('p-' + Date.now()),
    title: t, category: c, price: p, oldPrice: op,
    images: im, image: im[0], tags: tg,
    material: $('pMat').value.trim(),
    measures: $('pMed').value.trim(),
    shipping: $('pShip').value.trim(),
    description: $('pDesc').value.trim()
  };

  if (wasEdit) {
    const i = St.prod.findIndex(x => String(x.id) === String(St.editId));
    if (i > -1) St.prod[i] = data;
  } else {
    St.prod.push(data);
  }

  Save.products();
  render();
  UI.mo(D.modal, 0);
  St.imgs = []; St.editId = null;
  UI.toast(wasEdit ? 'Actualizado' : 'Agregado');
});

/* ══════ Carrito ══════ */
function addCart(id) {
  const p = St.prod.find(x => String(x.id) === String(id));
  if (!p) return;
  const i = St.cart.find(x => String(x.id) === String(id));
  if (i) i.quantity++;
  else St.cart.push({
    id: p.id, title: p.title, price: +p.price || 0,
    image: imgs(p)[0] || PH, quantity: 1
  });
  Save.cart(); renderCart(); openCart();
  UI.toast(`${p.title} agregado`);
}

function renderCart() {
  const qty = St.cart.reduce((s, i) => s + i.quantity, 0);
  const c1 = $('cartCount'), c2 = $('cartCountM');
  if (c1) c1.textContent = qty;
  if (c2) c2.textContent = qty;

  if (!St.cart.length) {
    D.cartItems.innerHTML = '<div class="ce"><i class="fas fa-shopping-cart"></i><p>Tu carrito está vacío</p></div>';
    D.cartTotal.textContent = '$0.00';
    return;
  }
  let tot = 0;
  const frag = document.createDocumentFragment();
  St.cart.forEach(i => {
    const s = i.price * i.quantity; tot += s;
    const el = document.createElement('div');
    el.className = 'cit';
    el.dataset.id = i.id;
    el.innerHTML = `
      <img src="${esc(i.image)}" loading="lazy" decoding="async" onerror="this.src='${PH}'" alt="">
      <div><b>${esc(i.title)}</b><small>${fp(i.price)}</small>
        <div class="a3">
          <button class="qb" data-a="dec" aria-label="Menos">−</button><span>${i.quantity}</span>
          <button class="qb" data-a="inc" aria-label="Más">+</button>
          <button class="rm" data-a="rm" aria-label="Eliminar"><i class="fas fa-trash-alt"></i></button>
        </div>
      </div>
      <div class="cs">${fp(s)}</div>`;
    frag.appendChild(el);
  });
  D.cartItems.replaceChildren(frag);
  D.cartTotal.textContent = fp(tot);
}

const openCart  = () => { D.cart.classList.add('open'); $('cartBackdrop').classList.add('on'); document.body.style.overflow = 'hidden'; };
const closeCart = () => { D.cart.classList.remove('open'); $('cartBackdrop').classList.remove('on'); document.body.style.overflow = ''; };

/* ══════ Delegación grid ══════ */
D.grid.addEventListener('click', e => {
  const card = e.target.closest('.card'); if (!card) return;
  const id = card.dataset.id;
  const b = e.target.closest('[data-a]');
  if (b) {
    const a = b.dataset.a;
    if (a === 'edit') { const p = St.prod.find(x => String(x.id) === String(id)); if (p) openModal(p); return; }
    if (a === 'del') {
      const p = St.prod.find(x => String(x.id) === String(id));
      if (!p) return;
      UI.ask(`¿Eliminar "${p.title}"?`, () => {
        St.prod = St.prod.filter(x => String(x.id) !== String(id));
        Save.products();
        render();
        UI.toast('Eliminado', 'err');
      });
      return;
    }
    if (a === 'cart') { addCart(id); return; }
  }
  if (e.target.closest('.ci') || e.target.closest('.cb2 h3')) Detail.open(id);
});

/* ══════ Delegación carrito ══════ */
D.cartItems.addEventListener('click', e => {
  const b = e.target.closest('[data-a]'); if (!b) return;
  const id = b.closest('.cit').dataset.id, a = b.dataset.a;
  const it = St.cart.find(x => String(x.id) === String(id)); if (!it) return;
  if (a === 'rm') { St.cart = St.cart.filter(x => String(x.id) !== String(id)); UI.toast('Eliminado', 'err'); }
  else if (a === 'inc') it.quantity++;
  else if (a === 'dec') { it.quantity--; if (it.quantity <= 0) St.cart = St.cart.filter(x => String(x.id) !== String(id)); }
  Save.cart(); renderCart();
});

/* ══════ Imágenes ══════ */
D.prev.addEventListener('click', e => {
  const b = e.target.closest('button[data-i]'); if (!b) return;
  St.imgs.splice(+b.dataset.i, 1); renderPrev();
});

$('pImages').addEventListener('change', e => {
  const files = [...e.target.files].filter(f => f.type.startsWith('image/'));
  e.target.value = '';
  if (!files.length) return;
  if (St.imgs.length + files.length > 5) { UI.toast('Máx 5 imágenes', 'err'); return; }
  St.files = files;
  processImg();
});

$('applyCropBtn').addEventListener('click', () => {
  if (!St.cropper) return;
  const c = St.cropper.getCroppedCanvas({ maxWidth: 1200, maxHeight: 1200, imageSmoothingQuality: 'high' });
  if (!c) return;
  St.imgs.push(c.toDataURL('image/jpeg', 0.85));
  renderPrev();
  St.cropper.destroy(); St.cropper = null;
  UI.mo(D.cropM, 0);
  if (St.files.length) setTimeout(processImg, 150);
  else UI.toast(`${St.imgs.length} imagen(es) lista(s)`);
});

['cancelCropBtn', 'cancelCropAction'].forEach(id =>
  $(id).addEventListener('click', () => {
    St.files = [];
    if (St.cropper) { St.cropper.destroy(); St.cropper = null; }
    UI.mo(D.cropM, 0);
  })
);

/* ══════ Modales ══════ */
$('openAddProductBtn').addEventListener('click', () => openModal());
['closeProductModal', 'cancelProductBtn'].forEach(id => $(id).addEventListener('click', () => UI.mo(D.modal, 0)));
D.modal.addEventListener('click', e => { if (e.target === D.modal) UI.mo(D.modal, 0); });

['closeConfirmModal', 'cancelConfirmBtn'].forEach(id => $(id).addEventListener('click', () => UI.mo(D.confirm, 0)));
$('confirmActionBtn').addEventListener('click', () => {
  const cb = St._cb; St._cb = null;
  UI.mo(D.confirm, 0);
  if (typeof cb === 'function') cb();
});
D.confirm.addEventListener('click', e => { if (e.target === D.confirm) UI.mo(D.confirm, 0); });

/* ══════ Filtros ══════ */
$('filters').addEventListener('click', e => {
  const b = e.target.closest('.f'); if (!b) return;
  $$('.f').forEach(x => x.classList.remove('on'));
  b.classList.add('on');
  St.cat = b.dataset.cat || 'all';
  St.tag = b.dataset.tag || null;
  render();
});

let sT;
$('searchInput').addEventListener('input', e => {
  St.q = e.target.value.toLowerCase().trim();
  $('searchClear').classList.toggle('visible', e.target.value.length > 0);
  clearTimeout(sT);
  sT = setTimeout(render, 200);
}, { passive: true });

$('searchClear').addEventListener('click', () => {
  St.q = ''; $('searchInput').value = '';
  $('searchClear').classList.remove('visible');
  render();
});

/* ══════ Carrito botones ══════ */
$('cartBtn').addEventListener('click', openCart);
$('closeCartBtn').addEventListener('click', closeCart);
$('cartBackdrop').addEventListener('click', closeCart);

/* ══════ Checkout ══════ */
$('checkoutBtn').addEventListener('click', () => {
  if (!St.cart.length) { UI.toast('Carrito vacío', 'err'); return; }
  const tot = St.cart.reduce((s, i) => s + i.price * i.quantity, 0);
  const orders = LS.get('aem_orders');
  orders.push({ id: Date.now(), date: new Date().toISOString(), items: [...St.cart] });
  LS.set('aem_orders', orders);

  const txt = St.cart.map(i => `• ${i.title} x${i.quantity} = ${fp(i.price * i.quantity)}`).join('\n');
  const msg = `¡Hola! Quiero hacer un pedido:\n\n${txt}\n\nTOTAL: ${fp(tot)}\n\n📍 Entrega en El Manglillo, Península de Macanao`;

  WA.open(CFG.WA, msg);

  St.cart = [];
  Save.cart(); renderCart(); closeCart();
});

/* ══════ WhatsApp modal ══════ */
$('closeWaModal').addEventListener('click', () => UI.mo($('waModal'), 0));
$('waModal').addEventListener('click', e => { if (e.target === $('waModal')) UI.mo($('waModal'), 0); });
$('waCopyBtn').addEventListener('click', async () => {
  try {
    await navigator.clipboard.writeText(WA.pending.msg);
    const b = $('waCopyBtn');
    b.classList.add('ok');
    $('waCopyTxt').textContent = '¡Copiado!';
    setTimeout(() => { b.classList.remove('ok'); $('waCopyTxt').textContent = 'Copiar mensaje'; }, 1800);
  } catch { UI.toast('No se pudo copiar', 'err'); }
});
$('waAppBtn').addEventListener('click', () => setTimeout(() => UI.mo($('waModal'), 0), 300));
$('waWebBtn').addEventListener('click', () => setTimeout(() => UI.mo($('waModal'), 0), 300));

/* ══════ Tema ══════ */
const Theme = {
  init() {
    this.apply(localStorage.getItem('aem_theme') || (matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light'));
    D.themeBtn.addEventListener('click', () => this.toggle());
  },
  apply(t) {
    ROOT.setAttribute('data-theme', t);
    D.themeBtn.querySelector('i').className = t === 'dark' ? 'fas fa-sun' : 'fas fa-moon';
  },
  toggle() {
    const next = ROOT.getAttribute('data-theme') === 'dark' ? 'light' : 'dark';
    this.apply(next);
    localStorage.setItem('aem_theme', next);
    UI.toast(next === 'dark' ? '🌙 Modo oscuro' : '☀️ Modo claro');
  }
};

/* ══════ Auth ══════ */
const Auth = {
  users: () => LS.get('aem_users'),
  save: u => LS.set('aem_users', u),
  session: () => { try { return JSON.parse(sessionStorage.getItem('aem_session')); } catch { return null; } },
  set: u => sessionStorage.setItem('aem_session', JSON.stringify(u)),
  register(name, email, pass) {
    email = email.toLowerCase().trim();
    if (name.length < 2) return { error: 'Ingresa tu nombre completo' };
    if (!email) return { error: 'Ingresa un correo o teléfono' };
    if (email === 'admin@demo.com') return { error: 'Ese correo ya está en uso' };
    const users = this.users();
    if (users.find(u => u.email === email)) return { error: 'Ese correo ya está registrado' };
    const u = { id: Date.now(), name, email, password: hash(pass), role: 'user', createdAt: new Date().toISOString() };
    users.push(u); this.save(users);
    return { ok: true, user: u };
  },
  login(email, pass) {
    email = email.toLowerCase().trim();
    if (email === 'admin@demo.com' && pass === 'admin123') {
      return { ok: true, user: { name: 'Admin', email, role: 'admin' } };
    }
    const u = this.users().find(x => x.email === email);
    if (!u) return { error: 'No existe una cuenta con ese correo' };
    if (u.password !== hash(pass)) return { error: 'Contraseña incorrecta' };
    return { ok: true, user: u };
  }
};

function updateUserUI() {
  const s = Auth.session();
  const btn = $('openLoginBtn'); if (!btn) return;
  btn.innerHTML = s
    ? `<i class="fas fa-user-check"></i> ${s.name.split(' ')[0]}`
    : `<i class="fas fa-user"></i> Iniciar sesión`;
}

function switchAuthTab(tab) {
  $$('.auth-form').forEach(f => f.classList.toggle('active', f.dataset.form === tab));
  $('authTitle').textContent = tab === 'login' ? 'Iniciar sesión' : 'Crear cuenta';
  $('loginError').classList.remove('on');
  $('regError').classList.remove('on');
}

$$('[data-goto]').forEach(b => b.addEventListener('click', () => switchAuthTab(b.dataset.goto)));

$('loginForm').addEventListener('submit', e => {
  e.preventDefault();
  const r = Auth.login($('loginEmail').value, $('loginPassword').value);
  if (r.ok) {
    Auth.set(r.user); UI.mo(D.loginM, 0); updateUserUI();
    UI.toast(`¡Bienvenido, ${r.user.name.split(' ')[0]}!`);
  } else {
    $('loginError').textContent = r.error;
    $('loginError').classList.add('on');
  }
});

$('registerForm').addEventListener('submit', e => {
  e.preventDefault();
  const name = $('regName').value.trim();
  const email = $('regEmail').value.trim();
  const pass = $('regPassword').value;
  const pass2 = $('regPassword2').value;
  if (pass !== pass2) {
    $('regError').textContent = 'Las contraseñas no coinciden';
    $('regError').classList.add('on'); return;
  }
  const r = Auth.register(name, email, pass);
  if (r.ok) {
    Auth.set(r.user); UI.mo(D.loginM, 0); updateUserUI();
    $('registerForm').reset();
    UI.toast(`¡Cuenta creada! Bienvenido, ${r.user.name.split(' ')[0]}`);
  } else {
    $('regError').textContent = r.error;
    $('regError').classList.add('on');
  }
});

$('openLoginBtn').addEventListener('click', () => {
  closeMenu();
  switchAuthTab('login');
  UI.mo(D.loginM, 1);
});
$('closeLoginBtn').addEventListener('click', () => UI.mo(D.loginM, 0));
D.loginM.addEventListener('click', e => { if (e.target === D.loginM) UI.mo(D.loginM, 0); });

/* ══════ Recuperar ══════ */
const Recover = {
  data: { email: '', code: '', exp: 0 },
  gen() { return String(Math.floor(100000 + Math.random() * 900000)); },
  step(n) {
    $$('.rec').forEach(f => f.classList.toggle('active', f.id === 'recStep' + n));
    $('recTitle').textContent = ['Recuperar contraseña', 'Verificar código', 'Nueva contraseña'][n - 1];
    [1, 2, 3].forEach(i => $('recErr' + i)?.classList.remove('on'));
  },
  err(n, msg) { $('recErr' + n).textContent = msg; $('recErr' + n).classList.add('on'); },
  send(email) {
    email = email.toLowerCase().trim();
    if (!email) return this.err(1, 'Ingresa tu correo o teléfono');
    if (email === 'admin@demo.com') return this.err(1, 'Contacta al admin');
    const user = Auth.users().find(u => u.email === email);
    if (!user) return this.err(1, 'No existe una cuenta con ese correo');
    const code = this.gen();
    this.data = { email, code, exp: Date.now() + 600000 };
    const txt = `🔐 Recuperar contraseña\n\nUsuario: ${user.name}\nCorreo: ${email}\nCódigo: *${code}*\n\nVálido 10 min.`;
    WA.open(CFG.WA, txt);
    this.step(2);
    $('recCode').value = '';
    setTimeout(() => $('recCode').focus(), 200);
  },
  verify(input) {
    if (!this.data.code) return this.err(2, 'Solicita un código primero');
    if (Date.now() > this.data.exp) return this.err(2, 'El código expiró');
    if (input.trim() !== this.data.code) return this.err(2, 'Código incorrecto');
    this.step(3);
    $('recNewPass').value = ''; $('recNewPass2').value = '';
    setTimeout(() => $('recNewPass').focus(), 200);
  },
  save(pass, pass2) {
    if (pass.length < 6) return this.err(3, 'Mínimo 6 caracteres');
    if (pass !== pass2) return this.err(3, 'Las contraseñas no coinciden');
    const users = Auth.users();
    const u = users.find(x => x.email === this.data.email);
    if (!u) return this.err(3, 'Usuario no encontrado');
    u.password = hash(pass); Auth.save(users);
    this.data = { email: '', code: '', exp: 0 };
    UI.mo(D.recoverM, 0);
    UI.toast('✅ Contraseña actualizada');
    this.step(1);
    $('recStep1').reset();
  }
};

$('forgotBtn').addEventListener('click', () => {
  UI.mo(D.loginM, 0);
  Recover.step(1);
  UI.mo(D.recoverM, 1);
  setTimeout(() => $('recEmail').focus(), 300);
});
$('closeRecoverBtn').addEventListener('click', () => UI.mo(D.recoverM, 0));
D.recoverM.addEventListener('click', e => { if (e.target === D.recoverM) UI.mo(D.recoverM, 0); });
$('recStep1').addEventListener('submit', e => { e.preventDefault(); Recover.send($('recEmail').value); });
$('recStep2').addEventListener('submit', e => { e.preventDefault(); Recover.verify($('recCode').value); });
$('recStep3').addEventListener('submit', e => { e.preventDefault(); Recover.save($('recNewPass').value, $('recNewPass2').value); });
$('recResend').addEventListener('click', () => Recover.data.email ? Recover.send(Recover.data.email) : Recover.step(1));

/* ══════ Menú ══════ */
const openMenu  = () => { D.nav.classList.add('open'); D.navOv.classList.add('on'); D.nav.setAttribute('aria-hidden', 'false'); document.body.style.overflow = 'hidden'; };
const closeMenu = () => { D.nav.classList.remove('open'); D.navOv.classList.remove('on'); D.nav.setAttribute('aria-hidden', 'true'); document.body.style.overflow = ''; };

D.menu.addEventListener('click', openMenu);
$('closeMenu').addEventListener('click', closeMenu);
D.navOv.addEventListener('click', closeMenu);

$$('.hs > .st').forEach(t => t.addEventListener('click', () => t.closest('.hs').classList.toggle('open')));

$$('#nav .sub a').forEach(a => {
  a.addEventListener('click', () => {
    const tag = a.dataset.tag; if (!tag) return;
    St.cat = 'all'; St.tag = tag;
    $$('.f').forEach(b => b.classList.remove('on'));
    const btn = document.querySelector(`.f[data-tag="${tag}"]`);
    if (btn) btn.classList.add('on');
    render();
    closeMenu();
  });
});

$('cartBtnM').addEventListener('click', () => { closeMenu(); setTimeout(openCart, 200); });
$$('#nav .dr-menu a[href^="#"]').forEach(a => a.addEventListener('click', () => setTimeout(closeMenu, 150)));

/* ══════ ESC ══════ */
document.addEventListener('keydown', e => {
  if (e.key === 'Escape') {
    closeCart(); closeMenu();
    [D.modal, D.confirm, D.cropM, D.loginM, D.recoverM, D.detailM, $('waModal')]
      .forEach(m => UI.mo(m, 0));
  }
});

/* ══════ Close detail modal ══════ */
$('closeDetailModal').addEventListener('click', () => Detail.close());
D.detailM.addEventListener('click', e => { if (e.target === D.detailM) Detail.close(); });

/* ══════ Arrancar ══════ */
if (document.readyState === 'loading') {
  document.addEventListener('DOMContentLoaded', init);
} else {
  init();
}

})();