/* ═══════════════════════════════════════════════════════════
   ARTE EN MADERA · Lógica principal (Supabase edition)
   ═══════════════════════════════════════════════════════════ */
(() => {
'use strict';

/* ══════ CONFIGURACIÓN ══════ */
const CFG = {
  WA:      '584269899285',
  SYNC_MS: 30000
};

const normalizeWhatsAppNumber = value => {
  let number = String(value || '').replace(/\D/g, '');
  if (number.startsWith('00')) number = number.slice(2);
  if (number.startsWith('0')) number = `58${number.slice(1)}`;
  else if (number.length === 10 && number.startsWith('4')) number = `58${number}`;
  return number.length >= 10 && number.length <= 15 ? number : '';
};

const DEFAULT_SITE_SETTINGS = {
  heroBadge: 'Hecho a mano',
  heroTitle: 'Arte en <em>madera</em> para tu hogar',
  heroDescription: 'Piezas únicas elaboradas por Enrique Marcano con maderas nobles.',
  heroButtonText: 'Hacer cotización',
  heroImage: 'hero.jpg',
  heroMediaItems: [],
  heroInterval: 5,
  logoImage: 'logo.png',
  brandName: 'Arte en Madera',
  brandSubtitle: 'Enrique Marcano',
  navHomeLabel: 'Inicio',
  navProductsLabel: 'Productos',
  navAboutLabel: 'Nosotros',
  navQuoteLabel: 'Cotización',
  navLaserLabel: 'Grabados láser',
  pageTitle: 'Arte en Madera · Muebles artesanales',
  metaDescription: 'Muebles artesanales en madera por Enrique Marcano. El Manglillo, Península de Macanao.',
  metaKeywords: 'muebles, madera, artesanía, grabados láser',
  quoteEyebrow: 'Atención personalizada',
  quoteTitle: 'Cotización y grabados láser',
  quoteDescription: 'Cuéntanos qué necesitas y prepara tu solicitud.',
  quotePiecesTitle: 'Cotización de piezas',
  quotePiecesDescription: 'Solicita presupuesto para muebles y piezas personalizadas',
  quoteLaserTitle: 'Grabados láser',
  quoteLaserDescription: 'Personaliza nombres, fechas y diseños',
  catalogEyebrow: 'Colección',
  catalogTitle: 'Productos',
  featuredOrderThreshold: 5,
  featuredViewsThreshold: 10,
  newDays: 7,
  topbarBg: '#111111',
  categoryLabels: { mesa: 'Mesas', silla: 'Sillas', decoracion: 'Decoración', cocina: 'Cocina', 'grabados-laser': 'Grabados láser' },
  recentEyebrow: 'Tu historial',
  recentTitle: 'Vistos recientemente',
  aboutEyebrow: 'Historia',
  aboutTitle: 'Pasión por la carpintería',
  aboutDescription: '',
  footerDescription: 'Muebles y decoración en madera natural.',
  contactName: 'Enrique Marcano',
  contactEmail: '',
  contactPhone: '0426-9899285',
  contactPhoneRaw: '+584269899285',
  contactLocation: 'El Manglillo, Península de Macanao',
  footerContactTitle: 'Contacto',
  footerCopyright: '© 2018 Arte en Madera',
  termsConditions: 'PEDIDOS, PAGOS Y ENTREGA\nAl confirmar la recepción de tu solicitud, el equipo de soporte te enviará un mensaje para acordar contigo el método de pago y la fecha de entrega. El pedido quedará confirmado cuando ambas partes hayan acordado estos detalles.',
  whatsappNumber: '584269899285',
  instagramUrl: 'https://www.instagram.com/arte_en_madera18/',
  facebookUrl: 'https://www.facebook.com/profile.php?id=61584149860653',
  tiktokUrl: 'https://www.tiktok.com/@arte.en.madera.18?lang=es-419',
  themePrimary: '#6b4226',
  themeDark: '#352217',
  themeAccent: '#c99b5b',
  themeBackground: '#faf7f2',
  themeCard: '#ffffff',
  themeDarkPrimary: '#c9a26b',
  themeDarkText: '#f2e8dc',
  themeDarkAccent: '#d4a86a',
  themeDarkBackground: '#17120e',
  themeDarkCard: '#241b15',
  topbarBg: '#faf7f2',
  topbarBgDark: '#111111',
  menuBg: '#ffffff',
  menuBgDark: '#241b15',
  contentWidth: 1180,
  buttonRadius: 12,
  fontSerif: '"Libre Caslon Condensed","Playfair Display",Georgia,serif',
  fontSans: 'Inter,system-ui,Arial,sans-serif',
  sectionOrder: ['inicio', 'cotizaciones', 'productos', 'recientes', 'nosotros'],
  hiddenSections: []
};

const SB_CFG = window.SUPABASE_CONFIG || {};
const HAS_SB = Boolean(SB_CFG.url && SB_CFG.anonKey);
const SB = HAS_SB
  ? window.supabase.createClient(SB_CFG.url, SB_CFG.anonKey, {
      auth: {
        persistSession: true,
        autoRefreshToken: true,
        detectSessionInUrl: true,
        storage: window.localStorage
      }
    })
  : null;

/* ══════ Utilidades ══════ */
const $   = id  => document.getElementById(id);
const $$  = sel => document.querySelectorAll(sel);
const ROOT = document.documentElement;
const ADMIN_PREVIEW = new URLSearchParams(location.search).get('adminPreview') === '1';
let adminPreviewSettings = null;
let adminPreviewSelectMode = false;

const ESC_RE  = /[&<>"']/g;
const ESC_MAP = { '&':'&amp;', '<':'&lt;', '>':'&gt;', '"':'&quot;', "'":'&#39;' };
const esc = v => String(v ?? '').replace(ESC_RE, c => ESC_MAP[c]);

const cap = s => {
  s = String(s ?? '').trim();
  if (!s) return '';
  return s.charAt(0).toUpperCase() + s.slice(1);
};

const PRICE_NF = new Intl.NumberFormat('en-US', {
  minimumFractionDigits: 0,
  maximumFractionDigits: 2
});
const fp = p => '$' + PRICE_NF.format(Number(p) || 0);
function getEffectiveTags(p) {
  const tags = new Set(Array.isArray(p && p.tags) ? p.tags : []);
  const s = (typeof SiteSettings !== 'undefined' && SiteSettings.data) ? SiteSettings.data : DEFAULT_SITE_SETTINGS;
  const newDays = Math.max(1, Number(s.newDays || 7));
  const viewsThreshold = Math.max(1, Number(s.featuredViewsThreshold || 10));
  const ordersThreshold = Math.max(1, Number(s.featuredOrderThreshold || 5));
  if (p && p.createdAt && (Date.now() - Number(p.createdAt) <= newDays * 86400000)) {
    tags.add('nuevo');
  }
  if (p && (Number(p.views || 0) >= viewsThreshold || Number(p.ordersCount || 0) >= ordersThreshold)) {
    tags.add('destacado');
  }
  return [...tags];
}
let vesRate = 0;
const fpBs = p => (vesRate > 0 ? `Bs. ${PRICE_NF.format((Number(p) || 0) * vesRate)}` : '');
async function loadVesRate() {
  try {
    const res = await fetch('https://ve.dolarapi.com/v1/dolares/oficial');
    if (!res.ok) return;
    const data = await res.json();
    const oficial = Number(data && (data.promedio || data.venta || data.compra));
    if (oficial > 0) {
      vesRate = oficial + 5;
      if (typeof render === 'function') render();
    }
  } catch (_) {}
}
loadVesRate();

const PH = 'data:image/svg+xml;utf8,' + encodeURIComponent(
  '<svg xmlns="http://www.w3.org/2000/svg" width="400" height="400"><rect fill="#e9e1d7" width="400" height="400"/><text x="50%" y="50%" fill="#8b7d6b" font-size="20" text-anchor="middle" dy=".3em">Sin imagen</text></svg>'
);

function normalizeProducts(arr) {
  if (!Array.isArray(arr)) return [];
  let changed = false;
  arr.forEach(p => {
    if (p && p.title) {
      const fixed = cap(p.title);
      if (fixed !== p.title) { p.title = fixed; changed = true; }
    }
  });
  return changed;
}

const hasDiscount = p => p.oldPrice && +p.oldPrice > +p.price;
const calcDiscount = p => hasDiscount(p)
  ? Math.round((1 - p.price / p.oldPrice) * 100) : 0;

const translateError = message => {
  const text = String(message || '').toLowerCase();
  if (text.includes('failed to fetch') || text.includes('networkerror')) return 'No hay conexión con el servidor';
  if (text.includes('jwt expired') || text.includes('session')) return 'Tu sesión expiró. Inicia sesión nuevamente';
  if (text.includes('permission denied') || text.includes('forbidden') || text.includes('unauthorized')) return 'No tienes permisos para realizar esta acción';
  if (text.includes('row-level security')) return 'No tienes permiso para guardar estos datos';
  if (text.includes('duplicate key')) return 'Este registro ya existe';
  if (text.includes('invalid api key')) return 'La conexión con el servicio no está configurada';
  if (text.includes('not found')) return 'No se encontró la información solicitada';
  return 'Ocurrió un error. Intenta nuevamente';
};

const requireLogin = (action = 'esta acción') => {
  if (St.user) return true;
  UI.toast(`Inicia sesión para ${action}`, 'err');
  switchAuthTab('login');
  UI.mo(D.loginM, 1);
  return false;
};

const effectiveTags = p => {
  const t = [...(p.tags || [])];
  const i = t.indexOf('oferta');
  if (hasDiscount(p)) {
    if (i === -1) t.push('oferta');
  } else if (i > -1) {
    t.splice(i, 1);
  }
  return t;
};

const HeroMedia = {
  timer: null,
  signature: '',
  apply(sources, intervalSeconds, fallbackSource) {
    const image = $('heroImage');
    if (!image) return;
    const media = Array.isArray(sources)
      ? sources.filter(source => typeof source === 'string' && source.trim()).map(source => source.trim())
      : [];
    if (!media.length) media.push(String(fallbackSource || 'hero.jpg').trim());
    const interval = Math.min(60, Math.max(2, Math.round(Number(intervalSeconds) || 5)));
    const signature = JSON.stringify([media, interval]);
    if (signature === this.signature) return;
    this.signature = signature;
    window.clearInterval(this.timer);

    let index = 0;
    const show = source => {
      let video = $('heroVideo');
      if (/\.(mp4|webm|mov|m4v|ogg)(\?|#|$)/i.test(source)) {
        if (!video) {
          video = document.createElement('video');
          video.id = 'heroVideo';
          video.autoplay = true;
          video.muted = true;
          video.defaultMuted = true;
          video.loop = true;
          video.playsInline = true;
          video.preload = 'metadata';
          video.setAttribute('aria-label', 'Video de portada');
          image.insertAdjacentElement('afterend', video);
        }
        image.style.display = 'none';
        video.style.display = '';
        if (video.getAttribute('src') !== source) {
          video.setAttribute('src', source);
          video.load();
        }
        video.play().catch(error => console.warn('No se pudo reproducir el video de portada:', error));
      } else {
        if (video) {
          video.pause();
          video.remove();
        }
        image.style.display = '';
        if (image.getAttribute('src') !== source) image.setAttribute('src', source);
      }
    };

    show(media[index]);
    if (media.length > 1) {
      this.timer = window.setInterval(() => {
        index = (index + 1) % media.length;
        show(media[index]);
      }, interval * 1000);
    }
  }
};

const SiteSettings = {
  data: { ...DEFAULT_SITE_SETTINGS },
  apply(settings = this.data) {
    const siteSettings = {
      ...DEFAULT_SITE_SETTINGS,
      ...settings,
      ...(adminPreviewSettings || {})
    };
    const isLegacyDarkDefault = value => /^#(?:111|111111)$/i.test(String(value || '').trim());
    if (isLegacyDarkDefault(siteSettings.topbarBg) && isLegacyDarkDefault(siteSettings.topbarBgDark)) {
      siteSettings.topbarBg = DEFAULT_SITE_SETTINGS.topbarBg;
    }
    this.data = {
      ...siteSettings,
      categoryLabels: { ...DEFAULT_SITE_SETTINGS.categoryLabels, ...settings.categoryLabels, ...(adminPreviewSettings?.categoryLabels || {}) }
    };
    const configuredHeroMedia = Array.isArray(adminPreviewSettings?.heroMediaItems)
      ? adminPreviewSettings.heroMediaItems
      : Array.isArray(settings.heroMediaItems) && settings.heroMediaItems.length
        ? settings.heroMediaItems
        : [this.data.heroImage || DEFAULT_SITE_SETTINGS.heroImage];
    this.data.heroMediaItems = configuredHeroMedia.filter(item => typeof item === 'string' && item.trim());
    const setText = (id, value) => { const el = $(id); if (el) el.textContent = value; };
    const setHTML = (id, value) => { const el = $(id); if (el) el.innerHTML = value; };
    const setHref = (id, value) => { const el = $(id); if (el) el.href = value; };
    const setMeta = (selector, value) => document.querySelector(selector)?.setAttribute('content', value);
    const setImage = (id, value) => { const el = $(id); if (el && value) el.src = value; };
    document.title = this.data.pageTitle || DEFAULT_SITE_SETTINGS.pageTitle;
    const pageTitle = this.data.pageTitle || DEFAULT_SITE_SETTINGS.pageTitle;
    const pageDescription = this.data.metaDescription || '';
    const canonicalUrl = document.querySelector('link[rel="canonical"]')?.href || window.location.href;
    const shareImage = new URL(this.data.logoImage || DEFAULT_SITE_SETTINGS.logoImage, window.location.href).href;
    setMeta('meta[property="og:title"]', pageTitle);
    setMeta('meta[property="og:description"]', pageDescription);
    setMeta('meta[property="og:url"]', canonicalUrl);
    setMeta('meta[property="og:image"]', shareImage);
    setMeta('meta[name="twitter:title"]', pageTitle);
    setMeta('meta[name="twitter:description"]', pageDescription);
    setMeta('meta[name="twitter:image"]', shareImage);
    const description = document.querySelector('meta[name="description"]');
    if (description) description.content = this.data.metaDescription || '';
    const keywords = document.querySelector('meta[name="keywords"]');
    if (keywords && this.data.metaKeywords !== undefined) keywords.content = this.data.metaKeywords;
    setText('brandNameTop', this.data.brandName);
    setText('brandNameMenu', this.data.brandName);
    setText('brandNameFooter', this.data.brandName);
    setText('brandSubtitleTop', this.data.brandSubtitle);
    setText('brandSubtitleMenu', this.data.brandSubtitle);
    setText('brandSubtitleFooter', this.data.brandSubtitle);
    setText('navHomeLabel', this.data.navHomeLabel);
    setText('navProductsLabel', this.data.navProductsLabel);
    setText('navAboutLabel', this.data.navAboutLabel);
    setText('navQuoteLabel', this.data.navQuoteLabel);
    setText('navLaserLabel', this.data.navLaserLabel);
    setText('heroBadge', this.data.heroBadge);
    setHTML('heroTitle', this.data.heroTitle);
    setText('heroDescription', this.data.heroDescription);
    setText('heroButtonText', this.data.heroButtonText);
    HeroMedia.apply(this.data.heroMediaItems, this.data.heroInterval, this.data.heroImage);
    const rootStyle = document.documentElement.style;
    if (this.data.topbarBg) rootStyle.setProperty('--topbar-bg', this.data.topbarBg);
    if (this.data.topbarBgDark) rootStyle.setProperty('--topbar-bg-dark', this.data.topbarBgDark);
    if (this.data.menuBg) rootStyle.setProperty('--menu-bg', this.data.menuBg);
    if (this.data.menuBgDark) rootStyle.setProperty('--menu-bg-dark', this.data.menuBgDark);
    ['siteLogoTop', 'siteLogoMenu', 'siteLogoFooter'].forEach(id => setImage(id, this.data.logoImage));
    setText('quoteEyebrow', this.data.quoteEyebrow);
    setText('quoteTitle', this.data.quoteTitle);
    setText('quoteDescription', this.data.quoteDescription);
    setText('quotePiecesTitle', this.data.quotePiecesTitle);
    setText('quotePiecesDescription', this.data.quotePiecesDescription);
    setText('quoteLaserTitle', this.data.quoteLaserTitle);
    setText('quoteLaserDescription', this.data.quoteLaserDescription);
    setText('catalogEyebrow', this.data.catalogEyebrow);
    setText('catalogTitle', this.data.catalogTitle);
    const categoryFilterIds = {
      mesa: 'filterMesaLabel',
      silla: 'filterSillaLabel',
      decoracion: 'filterDecoracionLabel',
      cocina: 'filterCocinaLabel',
      'grabados-laser': 'filterLaserLabel'
    };
    Object.entries(this.data.categoryLabels).forEach(([category, label]) => {
      const el = $(categoryFilterIds[category]);
      if (el) el.textContent = label;
    });
    setText('recentEyebrow', this.data.recentEyebrow);
    setText('recentTitle', this.data.recentTitle);
    setText('aboutEyebrow', this.data.aboutEyebrow);
    setText('aboutTitle', this.data.aboutTitle);
    setText('aboutDescription', this.data.aboutDescription);
    setText('footerDescription', this.data.footerDescription);
    setText('contactName', this.data.contactName);
    const contactEmail = String(this.data.contactEmail || '').trim();
    const contactEmailRow = $('contactEmailRow');
    const validContactEmail = /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(contactEmail);
    if (contactEmailRow) contactEmailRow.hidden = !validContactEmail;
    setText('contactEmail', contactEmail);
    if (validContactEmail) setHref('contactEmailLink', `mailto:${contactEmail}`);
    else $('contactEmailLink')?.removeAttribute('href');
    setText('contactPhone', this.data.contactPhone);
    setText('contactLocation', this.data.contactLocation);
    setText('footerContactTitle', this.data.footerContactTitle);
    setText('footerCopyright', this.data.footerCopyright);
    setText('termsContent', this.data.termsConditions || DEFAULT_SITE_SETTINGS.termsConditions);
    setHref('contactPhoneLink', `tel:${this.data.contactPhoneRaw || this.data.contactPhone}`);
    setHref('instagramLink', this.data.instagramUrl);
    setHref('facebookLink', this.data.facebookUrl);
    setHref('tiktokLink', this.data.tiktokUrl);
    const darkMode = ROOT.getAttribute('data-theme') === 'dark';
    const colors = darkMode
      ? {
          '--m': this.data.themeDarkPrimary,
          '--md': this.data.themeDarkText,
          '--g': this.data.themeDarkAccent,
          '--c': this.data.themeDarkBackground,
          '--card': this.data.themeDarkCard
        }
      : {
          '--m': this.data.themePrimary,
          '--md': this.data.themeDark,
          '--g': this.data.themeAccent,
          '--c': this.data.themeBackground,
          '--card': this.data.themeCard
        };
    Object.entries(colors).forEach(([property, value]) => {
      if (/^#[0-9a-f]{6}$/i.test(value || '')) ROOT.style.setProperty(property, value);
    });
    const width = Number(this.data.contentWidth);
    if (width >= 880 && width <= 1500) ROOT.style.setProperty('--content-width', `${width}px`);
    const radius = Number(this.data.buttonRadius);
    if (radius >= 0 && radius <= 32) ROOT.style.setProperty('--site-radius', `${radius}px`);
    const fontSerif = ['"Libre Caslon Condensed","Playfair Display",Georgia,serif', 'Georgia,serif', '"Times New Roman",serif'];
    const fontSans = ['Inter,system-ui,Arial,sans-serif', 'Arial,sans-serif', 'system-ui,Arial,sans-serif'];
    if (fontSerif.includes(this.data.fontSerif)) ROOT.style.setProperty('--font-serif', this.data.fontSerif);
    if (fontSans.includes(this.data.fontSans)) ROOT.style.setProperty('--font-sans', this.data.fontSans);
    const sections = ['inicio', 'cotizaciones', 'productos', 'recientes', 'nosotros'];
    const order = Array.isArray(this.data.sectionOrder)
      ? [...this.data.sectionOrder.filter(id => sections.includes(id)), ...sections.filter(id => !this.data.sectionOrder.includes(id))]
      : sections;
    const footer = $('footer');
    if (footer?.parentNode) {
      let next = footer;
      order.slice().reverse().forEach(id => {
        const section = $(id);
        if (section) {
          footer.parentNode.insertBefore(section, next);
          next = section;
        }
      });
    }
    const hiddenSections = Array.isArray(this.data.hiddenSections) ? this.data.hiddenSections : [];
    sections.forEach(id => {
      const section = $(id);
      if (section) section.dataset.siteHidden = hiddenSections.includes(id) ? 'true' : 'false';
    });
    const sectionNavLabels = {
      inicio: 'navHomeLabel',
      cotizaciones: 'navQuoteLabel',
      productos: 'navProductsLabel',
      nosotros: 'navAboutLabel'
    };
    Object.entries(sectionNavLabels).forEach(([sectionId, labelId]) => {
      const navItem = $(labelId)?.closest('li');
      if (navItem) navItem.dataset.siteHidden = hiddenSections.includes(sectionId) ? 'true' : 'false';
    });
    const hideRecent = hiddenSections.includes('recientes') ? 'true' : 'false';
    ROOT.dataset.recentHistoryHidden = hideRecent;
    ['histBtn', 'histBtnM', 'udHistBtn'].forEach(id => {
      const control = $(id);
      if (!control) return;
      (id === 'histBtnM' ? control.closest('li') : control).dataset.siteHidden = hideRecent;
    });
    const configuredWhatsApp = String(this.data.whatsappNumber || '').trim();
    CFG.WA = configuredWhatsApp
      ? normalizeWhatsAppNumber(configuredWhatsApp)
      : normalizeWhatsAppNumber(CFG.WA);
  }
};

window.addEventListener('message', event => {
  if (!ADMIN_PREVIEW || event.source !== window.parent || event.data?.type !== 'aem:admin-preview') return;
  adminPreviewSettings = event.data.settings || {};
  adminPreviewSelectMode = Boolean(event.data.selectMode);
  document.body.classList.toggle('admin-preview-mode', adminPreviewSelectMode);
  SiteSettings.apply(adminPreviewSettings);
});

if (ADMIN_PREVIEW) {
  document.addEventListener('click', event => {
    if (!adminPreviewSelectMode) return;
    const target = event.target.closest('[data-site-setting]');
    if (!target) return;
    event.preventDefault();
    event.stopPropagation();
    window.parent.postMessage({
      type: 'aem:edit-target',
      setting: target.dataset.siteSetting
    }, '*');
  }, true);
}

const loadCropper = async () => {
  let css = document.querySelector('link[data-cropper]');
  if (!css) {
    css = document.createElement('link');
    css.rel = 'stylesheet';
    css.href = 'https://cdn.jsdelivr.net/npm/cropperjs@1.6.2/dist/cropper.min.css';
    css.dataset.cropper = '1';
    document.head.appendChild(css);
  }
  if (!css.sheet) {
    await new Promise((resolve, reject) => {
      css.addEventListener('load', resolve, { once: true });
      css.addEventListener('error', reject, { once: true });
    });
  }
  if (window.Cropper) return window.Cropper;
  return new Promise((resolve, reject) => {
    const script = document.createElement('script');
    script.src = 'https://cdn.jsdelivr.net/npm/cropperjs@1.6.2/dist/cropper.min.js';
    script.onload = () => window.Cropper
      ? resolve(window.Cropper)
      : reject(new Error('No se pudo inicializar el editor de imágenes'));
    script.onerror = reject;
    document.head.appendChild(script);
  });
};

const St = {
  prod: [], cart: [], imgs: [],
  cropper: null, files: [], editId: null,
  comboItems: [],
  cat: 'all', tag: null, q: '',
  _cb: null, _lastRenderKey: '',
  _lastRecentKey: '', _lastFavKey: '',
  recent: [],
  favs: [],
  reviews: {},
  user: null,       // usuario Supabase (auth.users)
  profile: null,    // perfil de public.profiles
  isRoot: false
};

const LS = {
  get: k => { try { const d = JSON.parse(localStorage.getItem(k)); return Array.isArray(d) ? d : []; } catch { return []; } },
  set: (k, v) => { try { localStorage.setItem(k, JSON.stringify(v)); return 1; } catch { return 0; } },
  has: k => localStorage.getItem(k) !== null
};

/* ══════ CLOUD · Supabase ══════ */
const Cloud = {
  on: HAS_SB,
  busy: false,
  settingsLoaded: false,
  _lastKey: '',

  finishSettingsLoad() {
    this.settingsLoaded = true;
    if (GuidedTour.pendingOpen) {
      GuidedTour.pendingOpen = false;
      GuidedTour.open();
    } else {
      GuidedTour.startIfNeeded();
    }
  },

  /* Trae todos los productos (lectura pública) */
  async pull() {
    if (!this.on || this.busy || !navigator.onLine) return;
    this.busy = true;
    try {
      const { data: rows, error } = await SB
        .from('products')
        .select('id, data, created_at')
        .order('created_at', { ascending: true });

      if (error) throw error;

      const remote = (rows || []).map(row => ({
        ...(row.data || {}),
        id: row.id
      }));

      if (!remote.length) {
        this.busy = false;
        return;
      }

      const key = JSON.stringify(remote);
      if (key !== this._lastKey) {
        this._lastKey = key;
        normalizeProducts(remote);
        St.prod = remote;
        LS.set('aem_products', St.prod);
        St._lastRenderKey = '';
        render();
        renderRecent();
        console.log('Productos desde Supabase:', remote.length);
      }
    } catch (e) {
      console.warn('No se pudieron cargar los productos:', translateError(e.message));
    } finally {
      this.busy = false;
    }
  },

  async pullSettings() {
    if (!this.on || !navigator.onLine) {
      this.finishSettingsLoad();
      return;
    }
    try {
      const { data, error } = await SB
        .from('site_settings')
        .select('data')
        .eq('key', 'main')
        .maybeSingle();
      if (error) throw error;
      SiteSettings.apply(data?.data || {});
    } catch (e) {
      console.warn('No se pudo cargar la configuración:', translateError(e.message));
      SiteSettings.apply({});
    } finally {
      this.finishSettingsLoad();
    }
  },

  async pullReviews() {
    if (!this.on || !navigator.onLine) return;
    try {
      const { data, error } = await SB
        .from('reviews')
        .select('id, product_id, data')
        .order('created_at', { ascending: false });
      if (error) throw error;
      St.reviews = {};
      (data || []).forEach(row => {
        const productId = String(row.product_id);
        if (!St.reviews[productId]) St.reviews[productId] = [];
        St.reviews[productId].push({ ...(row.data || {}), id: row.id });
      });
      Reviews.save();
    } catch (e) {
      console.warn('No se pudieron cargar las reseñas:', translateError(e.message));
    }
  },

  async createOrder(order) {
    if (!this.on || !St.user) return;
    const { error } = await SB.from('orders').insert({
      id: String(order.id),
      user_id: St.user.id,
      customer_name: St.profile?.display_name || St.user.user_metadata?.display_name || St.user.email || 'Cliente',
      phone: St.profile?.phone || '',
      piece_type: '',
      measures: '',
      material: '',
      description: '',
      budget: null,
      status: 'pending',
      base_amount: 0,
      shipping: 0,
      discount: 0,
      total: Number(order.items || []).reduce((sum, item) => sum + Number(item.price || 0) * (Number(item.quantity) || 1), 0),
      admin_notes: '',
      reject_reason: '',
      reference_files: [],
      data: order
    });
    if (error) throw error;
  },

  /* Guarda un producto (solo root, RLS lo valida) */
  async upsert(product) {
    if (!this.on) return { ok: false, error: 'Sin Supabase' };
    if (!St.isRoot) return { ok: false, error: 'Solo el administrador puede realizar esta acción' };
    const uploadedPaths = [];
    try {
      const { id, ...rest } = product;
      const sourceImages = Array.isArray(product.images) && product.images.length
        ? product.images
        : product.image ? [product.image] : [];
      const images = [];
      for (const source of sourceImages) {
        if (typeof source !== 'string' || !source.startsWith('data:image/')) {
          images.push(source);
          continue;
        }
        const response = await fetch(source);
        const image = await response.blob();
        const extension = (image.type.split('/')[1] || 'jpg').split('+')[0];
        const folder = String(id).replace(/[^a-zA-Z0-9_-]/g, '_');
        const path = `${folder}/${Date.now()}-${crypto.randomUUID()}.${extension}`;
        const { error: uploadError } = await SB.storage.from('products').upload(path, image, {
          cacheControl: '3600',
          upsert: false,
          contentType: image.type
        });
        if (uploadError) throw uploadError;
        uploadedPaths.push(path);
        const { data: publicImage } = SB.storage.from('products').getPublicUrl(path);
        if (!publicImage?.publicUrl) throw new Error('No se pudo obtener la URL de la imagen');
        images.push(publicImage.publicUrl);
      }
      if (sourceImages.length) {
        rest.images = images;
        rest.image = images[0] || '';
      }
      const { error } = await SB
        .from('products')
        .upsert({ id, data: rest }, { onConflict: 'id' });
      if (error) throw error;
      return {
        ok: true,
        product: { ...product, ...(sourceImages.length ? { images, image: images[0] || '' } : {}) }
      };
    } catch (e) {
      if (uploadedPaths.length) {
        try {
          const { error: cleanupError } = await SB.storage.from('products').remove(uploadedPaths);
          if (cleanupError) console.warn('No se pudieron limpiar imágenes del producto:', cleanupError);
        } catch (cleanupError) {
          console.warn('No se pudieron limpiar imágenes del producto:', cleanupError);
        }
      }
      console.warn('No se pudo guardar el producto:', translateError(e.message));
      return { ok: false, error: translateError(e.message) };
    }
  },

  /* Elimina un producto */
  async remove(id) {
    if (!this.on) return { ok: false, error: 'Sin Supabase' };
    if (!St.isRoot) return { ok: false, error: 'Solo el administrador puede realizar esta acción' };
    try {
      const { error } = await SB.from('products').delete().eq('id', id);
      if (error) throw error;
      return { ok: true };
    } catch (e) {
      console.warn('No se pudo eliminar el producto:', translateError(e.message));
      return { ok: false, error: translateError(e.message) };
    }
  }
};

const Save = {
  products() { LS.set('aem_products', St.prod); St._lastRenderKey = ''; },
  cart()     { LS.set('aem_cart', St.cart); }
};

const D = {
  grid: $('productsGrid'), form: $('productForm'), modal: $('productModal'), prev: $('imagePreview'),
  cart: $('cartPanel'), cartItems: $('cartItems'), cartTotal: $('cartTotal'),
  cropM: $('cropModal'), cropImg: $('cropImage'),
  confirm: $('confirmModal'), confirmMsg: $('confirmMsg'),
  nav: $('nav'), menu: $('menuToggle'), navOv: $('navOverlay'),
  loginM: $('loginModal'), recoverM: $('recoverModal'), detailM: $('detailModal'),
  themeBtn: $('themeBtn'), themeBtnM: $('themeBtnM'), toast: $('toast'), toastMsg: $('toastMsg')
};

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
const isOut = p => p.available === false;

/* ══════ Historial ══════ */
const RECENT_KEY = 'aem_recent';
const RECENT_MAX = 8;

const Recent = {
  load() {
    try {
      const arr = JSON.parse(localStorage.getItem(RECENT_KEY) || '[]');
      return Array.isArray(arr) ? arr : [];
    } catch { return []; }
  },
  save() {
    try { localStorage.setItem(RECENT_KEY, JSON.stringify(St.recent)); } catch {}
    const c1 = $('histCount');
    if (c1) c1.textContent = St.recent.length;
    const c2 = $('histCountM');
    if (c2) c2.textContent = St.recent.length;
    const c3 = $('udHistCount');
    if (c3) c3.textContent = St.recent.length;
  },
  add(id) {
    St.recent = St.recent.filter(x => String(x) !== String(id));
    St.recent.unshift(String(id));
    if (St.recent.length > RECENT_MAX) St.recent.length = RECENT_MAX;
    this.save();
    renderRecent();
    render();
  },
  clear() {
    St.recent = [];
    this.save();
    renderRecent();
    render();
  },
  has(id) { return St.recent.some(x => String(x) === String(id)); }
};

/* ══════ Favoritos ══════ */
const FAV_KEY = 'aem_favs';

const Favs = {
  load() {
    try {
      const arr = JSON.parse(localStorage.getItem(FAV_KEY) || '[]');
      return Array.isArray(arr) ? arr : [];
    } catch { return []; }
  },
  save() {
    try { localStorage.setItem(FAV_KEY, JSON.stringify(St.favs)); } catch {}
    const c1 = $('favCount');
    const c2 = $('favCountM');
    const c3 = $('udFavCount');
    if (c1) c1.textContent = St.favs.length;
    if (c2) c2.textContent = St.favs.length;
    if (c3) c3.textContent = St.favs.length;
  },
  has(id) { return St.favs.some(x => String(x) === String(id)); },
  toggle(id) {
    if (!requireLogin('guardar favoritos')) return null;
    const sid = String(id);
    if (this.has(sid)) {
      St.favs = St.favs.filter(x => String(x) !== sid);
      this.save();
      return false;
    }
    St.favs.unshift(sid);
    this.save();
    return true;
  },
  clear() {
    St.favs = [];
    this.save();
    renderFavs();
    SiteSettings.apply();
  }
};

function notifyFavoriteChange(added) {
  UI.toast(added
    ? 'Producto agregado a tus favoritos.'
    : 'Producto eliminado de tus favoritos.');
}

/* ══════ Reseñas ══════ */
const REVIEW_KEY = 'aem_reviews';

const Reviews = {
  load() {
    try {
      const d = JSON.parse(localStorage.getItem(REVIEW_KEY) || '{}');
      return (typeof d === 'object' && d) ? d : {};
    } catch { return {}; }
  },
  save() {
    try { localStorage.setItem(REVIEW_KEY, JSON.stringify(St.reviews)); } catch {}
  },
  forProduct(id) { return St.reviews[String(id)] || []; },
  async add(id, name, stars, text) {
    const sid = String(id);
    const review = {
      id: 'r-' + Date.now() + '-' + Math.random().toString(36).slice(2, 7),
      name: String(name).trim().slice(0, 40),
      stars: Math.min(5, Math.max(1, +stars || 5)),
      text: String(text).trim().slice(0, 300),
      date: new Date().toISOString()
    };
    if (!St.reviews[sid]) St.reviews[sid] = [];
    St.reviews[sid].unshift(review);
    this.save();
    if (Cloud.on && St.user) {
      const { error } = await SB.from('reviews').insert({
        id: review.id,
        product_id: sid,
        user_id: St.user.id,
        data: review
      });
      if (error) throw error;
    }
  },
  async remove(productId, reviewId) {
    const sid = String(productId);
    if (!St.reviews[sid]) return;
    St.reviews[sid] = St.reviews[sid].filter(r => r.id !== reviewId);
    if (!St.reviews[sid].length) delete St.reviews[sid];
    this.save();
    if (Cloud.on && St.isRoot) {
      const { error } = await SB.from('reviews').delete().eq('id', reviewId);
      if (error) throw error;
    }
  },
  avg(id) {
    const list = this.forProduct(id);
    if (!list.length) return 0;
    const sum = list.reduce((s, r) => s + (+r.stars || 0), 0);
    return Math.round((sum / list.length) * 10) / 10;
  },
  count(id) { return this.forProduct(id).length; },
  starsHTML(avg) {
    const full = Math.floor(avg);
    const half = (avg - full) >= 0.5;
    let html = '';
    const star = empty => `<svg class="svg-star${empty ? ' empty' : ''}" viewBox="0 0 24 24" aria-hidden="true"><path d="m12 2.7 2.8 5.7 6.3.9-4.6 4.5 1.1 6.3-5.6-3-5.6 3 1.1-6.3-4.6-4.5 6.3-.9L12 2.7Z"/></svg>`;
    for (let i = 1; i <= 5; i++) {
      if (i <= full) html += star(false);
      else if (i === full + 1 && half) html += star(false);
      else html += star(true);
    }
    return html;
  }
};

const WA = {
  pending: { phone: '', msg: '' },
  open(phone, message, popup = null) {
    const number = normalizeWhatsAppNumber(phone);
    if (number.length < 10 || number.length > 15) {
      if (popup && !popup.closed) popup.close();
      UI.toast('El número de WhatsApp no es válido', 'err');
      return false;
    }
    this.pending.phone = number;
    this.pending.msg = message;
    const enc = encodeURIComponent(message);
    const appUrl = `https://wa.me/${number}?text=${enc}`;
    $('waAppBtn').href = appUrl;
    $('waWebBtn').href = `https://web.whatsapp.com/send?phone=${number}&text=${enc}`;
    const chatWindow = popup && !popup.closed ? popup : window.open('', '_blank');
    if (chatWindow) {
      chatWindow.opener = null;
      chatWindow.location.href = appUrl;
      return true;
    }
    UI.mo($('waModal'), 1);
    return false;
  }
};

const CustomOrder = {
  maxFiles: 5,
  maxImageBytes: 5 * 1024 * 1024,
  maxVideoBytes: 20 * 1024 * 1024,
  imageTypes: ['image/jpeg', 'image/png', 'image/webp', 'image/heic'],
  videoTypes: ['video/mp4', 'video/webm', 'video/quicktime'],

  open() {
    if (!requireLogin('solicitar una pieza a medida')) return;
    $('orderCustomerName').value = St.profile?.display_name || '';
    $('orderPhone').value = '';
    $('orderMeasures').value = '';
    $('orderMeasureUnit').value = 'cm';
    $('orderError').textContent = '';
    $('orderFileList').innerHTML = '';
    UI.mo($('customOrderModal'), 1);
    setTimeout(() => $('orderCustomerName').focus(), 300);
  },

  close() {
    UI.mo($('customOrderModal'), 0);
  },

  validateFiles(files) {
    if (files.length > this.maxFiles) throw new Error(`Puedes subir hasta ${this.maxFiles} archivos`);
    for (const file of files) {
      if (this.imageTypes.includes(file.type) && file.size > this.maxImageBytes) {
        throw new Error(`${file.name} supera el límite de 5 MB`);
      }
      if (this.videoTypes.includes(file.type) && file.size > this.maxVideoBytes) {
        throw new Error(`${file.name} supera el límite de 20 MB`);
      }
      if (!this.imageTypes.includes(file.type) && !this.videoTypes.includes(file.type)) {
        throw new Error(`${file.name} no es una imagen o video permitido`);
      }
    }
  },

  renderFiles(files) {
    $('orderFileList').innerHTML = files.map(file =>
      `<span class="order-file-chip" title="${esc(file.name)}">${esc(file.name)} · ${Math.ceil(file.size / 1024)} KB</span>`
    ).join('');
  },

  async uploadReferences(orderId, files) {
    const uploaded = [];
    for (const file of files) {
      const safeName = file.name.replace(/[^a-zA-Z0-9._-]/g, '_');
      const path = `${St.user.id}/${orderId}/${Date.now()}-${safeName}`;
      const { error } = await SB.storage
        .from('order-references')
        .upload(path, file, { cacheControl: '3600', upsert: false, contentType: file.type });
      if (error) throw error;
      const { data } = SB.storage.from('order-references').getPublicUrl(path);
      uploaded.push({
        name: file.name,
        type: file.type.startsWith('video/') ? 'video' : 'image',
        size: file.size,
        url: data.publicUrl,
        path
      });
    }
    return uploaded;
  },

  async removeReferences(files) {
    if (!files.length) return;
    await SB.storage
      .from('order-references')
      .remove(files.map(file => file.path).filter(Boolean));
  },

  buildMessage(order, files) {
    const references = files.length
      ? `\n\nReferencias:\n${files.map(file => `• ${file.url}`).join('\n')}`
      : '\n\nReferencias: No adjuntó archivos';
    const budget = order.budget !== null ? `\nPresupuesto aproximado: ${fp(order.budget)}` : '';
    return `Hola, quiero solicitar una pieza a medida:\n\n`
      + `Pedido: ${order.id}\n`
      + `Cliente: ${order.customer_name}\n`
      + `Teléfono: ${order.phone}\n`
      + `Pieza: ${order.piece_type}\n`
      + `Medidas: ${order.measures}\n`
      + `Material: ${order.material}\n`
      + `Descripción: ${order.description}${budget}${references}`;
  },

  openWhatsApp(message, popup) {
    return WA.open(CFG.WA, message, popup);
  },

  async submit(event) {
    event.preventDefault();
    const files = [...$('orderReferences').files];
    const errorEl = $('orderError');
    const submitBtn = $('submitCustomOrderBtn');
    errorEl.textContent = '';
    const measures = $('orderMeasures').value.trim();
    if (!measures) {
      errorEl.textContent = 'Completa las medidas aproximadas de la pieza.';
      $('orderMeasures').focus();
      return;
    }

    try {
      this.validateFiles(files);
    } catch (error) {
      errorEl.textContent = error.message;
      return;
    }

    const orderId = crypto.randomUUID();
    const order = {
      id: orderId,
      user_id: St.user.id,
      customer_name: $('orderCustomerName').value.trim(),
      phone: $('orderPhone').value.trim(),
      piece_type: $('orderPieceType').value,
      measures: `${measures} ${$('orderMeasureUnit').value === 'in' ? 'pulgadas' : 'cm'}`,
      material: $('orderMaterial').value.trim(),
      description: $('orderDescription').value.trim(),
      budget: $('orderBudget').value ? Number($('orderBudget').value) : null,
      status: 'pending',
      base_amount: 0,
      shipping: 0,
      discount: 0,
      total: 0,
      admin_notes: '',
      reject_reason: '',
      reference_files: [],
      data: {}
    };
    order.data = { ...order };
    delete order.data.data;

    submitBtn.disabled = true;
    submitBtn.innerHTML = '<i class="fas fa-spinner fa-spin"></i> Enviando...';
    const whatsappPopup = window.open('', '_blank');
    let whatsappRedirected = false;
    let uploaded = [];
    try {
      uploaded = await this.uploadReferences(orderId, files);
      order.reference_files = uploaded;
      order.data.reference_files = uploaded;
      const { error } = await SB.from('orders').insert(order);
      if (error) throw error;
      const localOrders = LS.get('aem_orders');
      localOrders.push({
        ...order.data,
        id: order.id,
        date: new Date().toISOString(),
        userEmail: St.user.email || ''
      });
      LS.set('aem_orders', localOrders);
      this.close();
      $('customOrderForm').reset();
      UI.toast('Solicitud enviada. Te redirigiremos a WhatsApp');
      whatsappRedirected = this.openWhatsApp(this.buildMessage(order, uploaded), whatsappPopup);
    } catch (error) {
      if (whatsappPopup && !whatsappPopup.closed) whatsappPopup.close();
      await this.removeReferences(uploaded);
      errorEl.textContent = translateError(error.message);
    } finally {
      if (!whatsappRedirected && whatsappPopup && !whatsappPopup.closed) whatsappPopup.close();
      submitBtn.disabled = false;
      submitBtn.innerHTML = '<i class="fas fa-paper-plane"></i> Enviar solicitud';
    }
  }
};

function requestQuote(category) {
  $('quoteCategory').value = category;
  $('quoteProduct').value = '';
  $('quotePieceType').value = '';
  $('quoteUnit').value = 'cm';
  $('quoteLength').value = '';
  $('quoteWidth').value = '';
  $('quoteHeight').value = '';
  $('quoteQuantity').value = 1;
  $('quoteFinish').value = '';
  $('quoteNotes').value = '';
  $('quoteLaserType').value = '';
  $('quoteLaserUnit').value = 'cm';
  $('quoteLaserOther').value = '';
  $('quoteLaserOtherLabel').hidden = true;
  $('quoteLaserOther').disabled = true;
  $('quoteLaserLength').value = '';
  $('quoteLaserWidth').value = '';
  $('quoteLaserQuantity').value = 1;
  $('quoteLaserNotes').value = '';
  $('quoteImage').value = '';
  $('quoteImagePreview').hidden = true;
  $('quoteImagePreview').replaceChildren();
  $('quoteFormError').textContent = '';
  const isLaser = category === 'Grabados láser';
  $('furnitureQuoteFields').hidden = isLaser;
  $('laserQuoteFields').hidden = !isLaser;
  ['quotePieceType', 'quoteLength', 'quoteWidth', 'quoteHeight', 'quoteFinish', 'quoteNotes'].forEach(id => {
    $(id).disabled = isLaser;
  });
  ['quoteLaserType', 'quoteLaserLength', 'quoteLaserWidth', 'quoteLaserQuantity', 'quoteLaserNotes'].forEach(id => {
    $(id).disabled = !isLaser;
  });
  $('quoteModalTitle').innerHTML = isLaser
    ? '<i class="fas fa-wand-magic-sparkles"></i> Cotización de grabado láser'
    : '<i class="fas fa-file-invoice-dollar"></i> Cotización de piezas';
  setTimeout(() => UI.mo($('quoteFormModal'), 1), 200);
}

function previewQuoteImage(event) {
  const file = event.target.files[0];
  const preview = $('quoteImagePreview');
  preview.replaceChildren();
  preview.hidden = true;
  $('quoteFormError').textContent = '';

  if (!file) return;
  if (!['image/jpeg', 'image/png', 'image/webp'].includes(file.type)) {
    event.target.value = '';
    $('quoteFormError').textContent = 'Selecciona una imagen JPG, PNG o WEBP';
    return;
  }
  if (file.size > 5 * 1024 * 1024) {
    event.target.value = '';
    $('quoteFormError').textContent = 'La imagen no puede superar 5 MB';
    return;
  }

  const image = document.createElement('img');
  image.src = URL.createObjectURL(file);
  image.alt = 'Vista previa de la imagen de referencia';
  image.addEventListener('load', () => URL.revokeObjectURL(image.src), { once: true });
  preview.append(image);
  preview.hidden = false;
}

function sendQuoteToWhatsApp(message, popup) {
  return WA.open(CFG.WA, message, popup);
}

async function submitQuote(event) {
  event.preventDefault();
  const errorEl = $('quoteFormError');
  errorEl.textContent = '';
  if (!HAS_SB || !SB) {
    errorEl.textContent = 'El servicio de cotizaciones no está disponible';
    return;
  }
  if (!requireLogin('solicitar una cotización')) return;

  const category = $('quoteCategory').value.trim();
  const image = $('quoteImage').files[0];
  let message;
  let quotePiece = '';
  let quoteMeasures = '';
  let quoteMaterial = '';
  let quoteNotes = '';

  if (category === 'Grabados láser') {
    const type = $('quoteLaserType').value.trim();
    const other = $('quoteLaserOther').value.trim();
    const length = $('quoteLaserLength').value.trim();
    const width = $('quoteLaserWidth').value.trim();
    const unit = $('quoteLaserUnit').value;
    const unitLabel = unit === 'in' ? 'pulgadas' : 'cm';
    const quantity = $('quoteLaserQuantity').value.trim();
    const notes = $('quoteLaserNotes').value.trim();
    if (!type || (type === 'Otro' && !other) || !length || !width
      || !Number.isFinite(Number(length)) || !Number.isFinite(Number(width))
      || Number(length) <= 0 || Number(width) <= 0 || !quantity || !notes) {
      $('quoteFormError').textContent = 'Completa el tipo de grabado, medidas mayores que cero, cantidad y detalles';
      return;
    }
    if (!image) {
      $('quoteFormError').textContent = 'Adjunta una imagen de referencia para el grabado láser';
      return;
    }
    $('quoteQuantity').value = quantity;
    quotePiece = `Grabado láser: ${type === 'Otro' ? `Otro - ${other}` : type}`;
    quoteMeasures = `${length} × ${width} ${unitLabel} (Cantidad: ${quantity})`;
    quoteMaterial = 'Grabado láser';
    quoteNotes = notes;
    message = `Hola, quisiera solicitar una cotización de grabado láser:\n\n`
      + `Tipo de grabado: ${type === 'Otro' ? `Otro - ${other}` : type}\n`
      + `Largo: ${length} ${unitLabel}\n`
      + `Ancho: ${width} ${unitLabel}\n`
      + `Cantidad: ${quantity}\n`
      + `Texto, diseño y detalles: ${notes}`
      + `\n\n¿Podrían enviarme el costo, disponibilidad y tiempo de elaboración?\n\nhttps://arte-en-madera.vercel.app/creaciones%20marcano/index.html`;
  } else {
    const pieceType = $('quotePieceType').value.trim();
    const length = $('quoteLength').value.trim();
    const width = $('quoteWidth').value.trim();
    const height = $('quoteHeight').value.trim();
    const unit = $('quoteUnit').value;
    const unitLabel = unit === 'in' ? 'pulgadas' : 'cm';
    const finish = $('quoteFinish').value.trim();
    const notes = $('quoteNotes').value.trim();
    if (!pieceType || !length || !width || !height
      || !Number.isFinite(Number(length)) || !Number.isFinite(Number(width)) || !Number.isFinite(Number(height))
      || Number(length) <= 0 || Number(width) <= 0 || Number(height) <= 0 || !finish || !notes) {
      $('quoteFormError').textContent = 'Completa el tipo de pieza y sus medidas mayores que cero, materiales y detalles';
      return;
    }
    quotePiece = pieceType;
    quoteMeasures = `${length} × ${width} × ${height} ${unitLabel}`;
    quoteMaterial = finish;
    quoteNotes = notes;
    message = `Hola, quisiera solicitar una cotización de piezas:\n\n`
      + `Tipo de pieza: ${pieceType}\n`
      + `Medidas:\nLargo: ${length} ${unitLabel}\nAncho: ${width} ${unitLabel}\nAlto: ${height} ${unitLabel}\n`
      + `Materiales: ${finish}\n`
      + `Detalles: ${notes}`
      + `\n\n¿Podrían enviarme el costo, disponibilidad y tiempo de elaboración?\n\nhttps://arte-en-madera.vercel.app/creaciones%20marcano/index.html`;
  }

  const whatsappPopup = window.open('', '_blank');
  let whatsappRedirected = false;
  let uploadedFiles = [];
  try {
    const quoteId = crypto.randomUUID();
    if (image) {
      const ext = (image.name.split('.').pop() || 'jpg').toLowerCase().replace(/[^a-z0-9]/g, '') || 'jpg';
      const path = `${St.user.id}/${quoteId}-${Date.now()}.${ext}`;
      const { error: uploadError } = await SB.storage
        .from('order-references')
        .upload(path, image, { upsert: true, contentType: image.type });
      if (uploadError) throw uploadError;
      const { data: pub } = SB.storage.from('order-references').getPublicUrl(path);
      if (pub && pub.publicUrl) {
        uploadedFiles.push({ name: image.name, url: pub.publicUrl, path, type: 'image' });
        message += `\n\nImagen de referencia:\n${pub.publicUrl}`;
      }
    }
    const user = St.user;
    const profile = St.profile || {};
    const quoteRecord = {
      id: quoteId,
      user_id: user.id,
      customer_name: profile.full_name || user.user_metadata?.full_name || user.email || 'Cliente',
      phone: profile.phone || '',
      piece_type: quotePiece,
      measures: quoteMeasures,
      material: quoteMaterial,
      description: quoteNotes,
      budget: null,
      status: 'pending',
      base_amount: 0,
      shipping: 0,
      discount: 0,
      total: 0,
      admin_notes: '',
      reject_reason: '',
      reference_files: uploadedFiles,
      data: {}
    };
    quoteRecord.data = { ...quoteRecord, userEmail: user.email || '' };
    delete quoteRecord.data.data;
    const { error: insertError } = await SB.from('orders').insert(quoteRecord);
    if (insertError) throw insertError;
    const localOrders = LS.get('aem_orders');
    localOrders.push({
      ...quoteRecord.data,
      id: quoteRecord.id,
      date: new Date().toISOString(),
      userEmail: St.user.email || ''
    });
    LS.set('aem_orders', localOrders);
    UI.toast('Cotización registrada');
  } catch (error) {
    if (whatsappPopup && !whatsappPopup.closed) whatsappPopup.close();
    if (uploadedFiles.length) {
      try {
        const { error: cleanupError } = await SB.storage
          .from('order-references')
          .remove(uploadedFiles.map(file => file.path));
        if (cleanupError) console.warn('No se pudo limpiar el archivo de la cotización:', cleanupError);
      } catch (cleanupError) {
        console.warn('No se pudo limpiar el archivo de la cotización:', cleanupError);
      }
    }
    console.warn('No se pudo guardar la cotización en Supabase:', error);
    errorEl.textContent = translateError(error.message);
    return;
  }

  UI.mo($('quoteFormModal'), 0);
  whatsappRedirected = sendQuoteToWhatsApp(message, whatsappPopup);
  if (!whatsappRedirected && whatsappPopup && !whatsappPopup.closed) whatsappPopup.close();
}

const GuidedTour = {
  stepDefinitions: [
    { target: '.srh', title: 'Encuentra lo que buscas', text: 'Escribe el nombre de un mueble o producto para buscarlo en el catálogo.' },
    { target: '#filters', title: 'Explora por categorías', text: 'Filtra por tipo de producto, novedades, ofertas o disponibilidad.' },
    { target: () => document.querySelector('#productsGrid .card') || document.querySelector('#catalogTitle'), title: 'Conoce cada producto', text: 'Abre una tarjeta para ver sus fotos, detalles, precio y opciones.' },
    { target: '#favBtn', title: 'Guarda tus favoritos', text: 'Usa el corazón para guardar productos y volver a encontrarlos fácilmente.' },
    { id: 'recently-viewed', target: '#histBtn', title: 'Vuelve a tus productos vistos', text: 'Usa «Vistos recientemente» para encontrar productos que ya visitaste.' },
    { target: '#cartBtn', title: 'Solicita tu pedido', text: 'Agrega productos al carrito y envía la solicitud por WhatsApp. Soporte te contactará para acordar el pago y la fecha de entrega.' },
    { target: '.quote-choices', title: 'Pide una cotización', text: 'Solicita un presupuesto para una pieza personalizada o un grabado láser.' },
    { target: '#userBtn', title: 'Administra tu cuenta', text: 'Desde aquí puedes revisar tu perfil, tus pedidos y cerrar sesión.' }
  ],
  steps: [],
  active: false,
  pendingOpen: false,
  index: 0,
  target: null,
  onResize: null,

  hasSeen() {
    if (!St.user) return true;
    try {
      return localStorage.getItem(`aem_tour_seen_${St.user.id}`) === '1';
    } catch (error) {
      console.warn('No se pudo consultar el estado del tutorial:', error);
      return false;
    }
  },

  startIfNeeded() {
    if (!St.user || St.isRoot || this.active || this.hasSeen() || (Cloud.on && !Cloud.settingsLoaded)) return;
    setTimeout(() => {
      if (St.user && !St.isRoot && !this.active && !this.hasSeen()) this.open();
    }, 450);
  },

  open() {
    if (Cloud.on && !Cloud.settingsLoaded) {
      this.pendingOpen = true;
      return;
    }
    this.active = true;
    this.index = 0;
    const responsiveSteps = [
      ...this.stepDefinitions.slice(0, 3),
      { target: '.quote-choices', title: 'Solicita una cotización', text: 'Pide un presupuesto para una pieza personalizada o un grabado láser.' },
      { target: '#menuToggle', title: 'Abre el menú', text: 'En el menú encontrarás Favoritos, Vistos recientemente, Carrito, Mis pedidos, el cambio de tema y este tutorial.' },
      { target: '#userBtn', title: 'Administra tu cuenta', text: 'Desde tu cuenta puedes revisar tu perfil, tus pedidos y cerrar sesión.' }
    ];
    this.steps = (window.matchMedia('(max-width: 899px)').matches ? responsiveSteps : this.stepDefinitions).filter(step =>
      step.id !== 'recently-viewed' || ROOT.dataset.recentHistoryHidden !== 'true'
    );
    $('guidedTour').hidden = false;
    $('guidedTour').setAttribute('aria-hidden', 'false');
    this.onResize = () => this.positionStep();
    window.addEventListener('resize', this.onResize);
    const scrollBehavior = ROOT.style.scrollBehavior;
    ROOT.style.scrollBehavior = 'auto';
    this.showStep();
    ROOT.style.scrollBehavior = scrollBehavior;
  },

  showStep() {
    let attempts = 0;
    while (attempts < this.steps.length) {
      const step = this.steps[this.index];
      const target = typeof step.target === 'function' ? step.target() : document.querySelector(step.target);
      if (target && target.getClientRects().length) {
        this.target?.classList.remove('tour-highlight');
        this.target = target;
        this.target.scrollIntoView({ behavior: 'auto', block: 'center', inline: 'nearest' });
        $('tourProgress').textContent = `Paso ${this.index + 1} de ${this.steps.length}`;
        $('tourStepTitle').textContent = step.title;
        $('tourStepDescription').textContent = step.text;
        $('tourNext').textContent = this.index === this.steps.length - 1 ? 'Terminar' : 'Siguiente';
        $('tourCard').style.visibility = 'hidden';
        setTimeout(() => this.positionStep(), 350);
        return;
      }
      this.index = (this.index + 1) % this.steps.length;
      attempts++;
    }
    this.finish();
  },

  positionStep() {
    if (!this.active || !this.target) return;
    const rect = this.target.getBoundingClientRect();
    const padding = 8;
    const top = Math.max(0, rect.top - padding);
    const left = Math.max(0, rect.left - padding);
    const right = Math.min(window.innerWidth, rect.right + padding);
    const bottom = Math.min(window.innerHeight, rect.bottom + padding);
    const shades = {
      tourShadeTop: { top: 0, left: 0, width: window.innerWidth, height: top },
      tourShadeRight: { top, left: right, width: window.innerWidth - right, height: bottom - top },
      tourShadeBottom: { top: bottom, left: 0, width: window.innerWidth, height: window.innerHeight - bottom },
      tourShadeLeft: { top, left: 0, width: left, height: bottom - top }
    };
    Object.entries(shades).forEach(([id, bounds]) => {
      const shade = $(id);
      shade.style.top = `${bounds.top}px`;
      shade.style.left = `${bounds.left}px`;
      shade.style.width = `${Math.max(0, bounds.width)}px`;
      shade.style.height = `${Math.max(0, bounds.height)}px`;
    });

    this.target.classList.add('tour-highlight');
    const card = $('tourCard');
    const cardWidth = Math.min(420, window.innerWidth - 32);
    const cardHeight = card.offsetHeight;
    const cardLeft = Math.min(window.innerWidth - cardWidth - 16, Math.max(16, rect.left + rect.width / 2 - cardWidth / 2));
    const placeBelow = rect.bottom + cardHeight + 24 < window.innerHeight;
    card.style.left = `${cardLeft}px`;
    const desiredTop = placeBelow ? rect.bottom + 16 : rect.top - cardHeight - 16;
    card.style.top = `${Math.max(16, Math.min(desiredTop, window.innerHeight - cardHeight - 16))}px`;
    card.style.visibility = 'visible';
    if (this.index === 0 && !card.contains(document.activeElement)) {
      $('tourNext').focus({ preventScroll: true });
    }
    document.body.style.overflow = 'hidden';
  },

  finish() {
    if (!this.active) return;
    if (St.user) {
      try {
        localStorage.setItem(`aem_tour_seen_${St.user.id}`, '1');
      } catch (error) {
        console.warn('No se pudo guardar que el tutorial fue completado:', error);
      }
    }
    const target = this.target;
    target?.classList.remove('tour-highlight');
    this.target = null;
    this.active = false;
    if (this.onResize) window.removeEventListener('resize', this.onResize);
    this.onResize = null;
    $('guidedTour').hidden = true;
    $('guidedTour').setAttribute('aria-hidden', 'true');
    document.body.style.overflow = '';
    if (target?.matches('button,input,select,a,[tabindex]')) target.focus({ preventScroll: true });
  },

  next() {
    this.index++;
    if (this.index >= this.steps.length) this.finish();
    else {
      document.body.style.overflow = '';
      this.showStep();
    }
  }
};

$('tourNext').addEventListener('click', () => GuidedTour.next());
$('tourSkip').addEventListener('click', () => GuidedTour.finish());
$('startTourBtn').addEventListener('click', () => GuidedTour.open());

/* ══════ Auth con Supabase ══════ */
const Auth = {
  async init() {
    if (!HAS_SB) {
      console.warn('Supabase no configurado');
      return;
    }
    const recoveryUrl = new URL(window.location.href);
    const recoveryHash = new URLSearchParams(recoveryUrl.hash.slice(1));
    const recoveryRequested = recoveryUrl.searchParams.get('recovery') === '1'
      || recoveryHash.get('type') === 'recovery';
    const recoveryFailed = ['error', 'error_code', 'error_description']
      .some(key => recoveryUrl.searchParams.has(key) || recoveryHash.has(key));
    let recoverySession = null;
    try {
      const { data: { session }, error } = await SB.auth.getSession();
      if (error) throw error;
      recoverySession = session;
      if (session) {
        await this._applySession(session);
        GuidedTour.startIfNeeded();
      }
    } catch (e) {
      console.warn('Error al iniciar sesión:', translateError(e.message));
    }
    SB.auth.onAuthStateChange((event, session) => {
      if (event === 'PASSWORD_RECOVERY' && !recoveryFailed) Recover.openPasswordForm();
      if (session) {
        St.user = session.user;
        St.profile = null;
        St.isRoot = false;
        setTimeout(() => {
          this._applySession(session).then(() => {
            updateAdminUI();
            updateUserButton();
            GuidedTour.startIfNeeded();
          });
        }, 0);
      } else {
        this._clear();
      }
      updateAdminUI();
      updateUserButton();
    });
    if (recoveryRequested) {
      if (recoverySession && !recoveryFailed) Recover.openPasswordForm();
      else Recover.showExpiredLink();
    }

    const refreshAfterConfirmation = async () => {
      if (document.visibilityState !== 'visible') return;
      const { data: { session }, error } = await SB.auth.getSession();
      if (error) {
        console.warn('Error al actualizar la sesión:', translateError(error.message));
        return;
      }
      if (session) {
        await this._applySession(session);
        GuidedTour.startIfNeeded();
      }
      else this._clear();
      updateAdminUI();
      updateUserButton();
    };

    window.addEventListener('focus', refreshAfterConfirmation);
    document.addEventListener('visibilitychange', refreshAfterConfirmation);
  },

  async _applySession(session) {
    St.user = session.user;
    try {
      const { data, error } = await SB
        .from('profiles')
        .select('id, display_name, role')
        .eq('id', session.user.id)
        .single();
      if (error) throw error;
      St.profile = data;
      St.isRoot = data?.role === 'root';
    } catch (e) {
      console.warn('Error al cargar el perfil:', translateError(e.message));
      St.profile = null;
      St.isRoot = false;
    }
  },

  _clear() {
    St.user = null;
    St.profile = null;
    St.isRoot = false;
  },

  async login(email, pass) {
    if (!HAS_SB) return { error: 'Supabase no configurado' };
    const { data, error } = await SB.auth.signInWithPassword({
      email: email.trim().toLowerCase(),
      password: pass
    });
    if (error) return { error: this._translate(error.message) };
    await this._applySession(data.session);
    return { ok: true, user: data.user, isRoot: St.isRoot };
  },

  async register(name, email, pass) {
    if (!HAS_SB) return { error: 'Supabase no configurado' };
    const { data, error } = await SB.auth.signUp({
      email: email.trim().toLowerCase(),
      password: pass,
      options: {
        data: { display_name: name.trim() },
        emailRedirectTo: window.location.href.split('#')[0]
      }
    });
    if (error) return { error: this._translate(error.message) };
    if (data.user && !data.session) {
      return {
        pendingConfirmation: true,
        message: 'Cuenta creada. Revisa tu correo y confirma la cuenta para iniciar sesión'
      };
    }
    if (data.session) {
      await this._applySession(data.session);
    }
    return { ok: true, user: data.user };
  },

  async logout() {
    if (!HAS_SB) return;
    const { error } = await SB.auth.signOut();
    if (error) throw error;
    this._clear();
    updateUserButton();
    updateAdminUI();
    closeUserDrop();
  },

  async resetPassword(email) {
    if (!HAS_SB) return { error: 'Supabase no configurado' };
    const redirectUrl = new URL(window.location.href);
    redirectUrl.search = '';
    redirectUrl.searchParams.set('recovery', '1');
    redirectUrl.hash = '';
    const { error } = await SB.auth.resetPasswordForEmail(email.trim().toLowerCase(), {
      redirectTo: redirectUrl.toString()
    });
    if (error) return { error: this._translate(error.message) };
    return { ok: true };
  },

  async verifyRecoveryCode(email, token) {
    if (!HAS_SB) return { error: 'Supabase no configurado' };
    const { data, error } = await SB.auth.verifyOtp({
      email: email.trim().toLowerCase(),
      token,
      type: 'recovery'
    });
    if (error) return { error: this._translate(error.message) };
    if (!data.session) return { error: 'No se pudo verificar el código. Solicita uno nuevo.' };
    return { ok: true };
  },

  async updatePassword(password) {
    if (!HAS_SB) return { error: 'Supabase no configurado' };
    const { error } = await SB.auth.updateUser({ password });
    if (error) return { error: this._translate(error.message) };
    return { ok: true };
  },

  _translate(msg) {
    const m = String(msg).toLowerCase();
    if (m.includes('invalid login')) return 'La cuenta no está registrada o la contraseña es incorrecta';
    if (m.includes('email not confirmed')) return 'Debes confirmar tu correo primero';
    if (m.includes('user already registered')) return 'Ese correo ya está registrado';
    if (m.includes('password should be at least')) return 'La contraseña es muy corta (mín. 6)';
    if (m.includes('same password')) return 'La nueva contraseña debe ser diferente a la anterior';
    if (m.includes('token') && (m.includes('invalid') || m.includes('expired'))) {
      return 'El código es incorrecto o venció. Revisa el correo o solicita uno nuevo.';
    }
    if (m.includes('unable to validate email')) return 'Correo inválido';
    if (m.includes('rate limit')) return 'Demasiados intentos, espera un momento';
    if (m.includes('email address') && m.includes('invalid')) return 'Correo inválido';
    if (m.includes('password') && m.includes('weak')) return 'La contraseña es demasiado débil';
    if (m.includes('signup') && m.includes('disabled')) return 'El registro está deshabilitado';
    return translateError(msg);
  },

  session() { return St.user; }
};

/* ══════ Botón de usuario + dropdown ══════ */
function updateUserButton() {
  const btn = $('userBtn');
  const drop = $('userDrop');
  const header = $('udHeader');
  if (!btn || !drop || !header) return;

  if (St.isRoot) {
    btn.innerHTML = '<i class="fas fa-user-shield"></i>';
    btn.classList.add('has-session');
    btn.setAttribute('aria-label', 'Admin');
  } else if (St.user) {
    btn.innerHTML = '<i class="fas fa-user-check"></i>';
    btn.classList.add('has-session');
    btn.setAttribute('aria-label', St.profile?.display_name || St.user.email);
  } else {
    btn.innerHTML = '<i class="fas fa-user"></i>';
    btn.classList.remove('has-session');
    btn.setAttribute('aria-label', 'Iniciar sesión');
  }

  if (St.isRoot) {
    const name = St.profile?.display_name || 'Administrador';
    header.innerHTML = `
      <div class="ud-avatar">${name.charAt(0).toUpperCase()}</div>
      <div class="ud-user-info">
        <b>${esc(name)} <span class="admin-badge">Administrador</span></b>
        <small>${esc(St.user.email)}</small>
      </div>`;
  } else if (St.user) {
    const name = St.profile?.display_name || St.user.email.split('@')[0];
    header.innerHTML = `
      <div class="ud-avatar">${name.charAt(0).toUpperCase()}</div>
      <div class="ud-user-info">
        <b>${esc(name)}</b>
        <small>${esc(St.user.email)}</small>
      </div>`;
  } else {
    header.innerHTML = `
      <div class="ud-avatar">?</div>
      <div class="ud-user-info">
        <b>Invitado</b>
        <small>Inicia sesión para más opciones</small>
      </div>`;
  }

  const favC = $('udFavCount');
  const histC = $('udHistCount');
  if (favC) favC.textContent = St.favs.length;
  if (histC) histC.textContent = St.recent.length;

  const sessionAction = $('udLogoutBtn');
  if (sessionAction) {
    const signedIn = Boolean(St.user);
    sessionAction.innerHTML = signedIn
      ? '<i class="fas fa-sign-out-alt"></i> Cerrar sesión'
      : '<i class="fas fa-sign-in-alt"></i> Iniciar sesión';
    sessionAction.classList.toggle('ud-danger', signedIn);
  }
}

function openUserDrop() {
  const drop = $('userDrop');
  const btn = $('userBtn');
  if (!drop || !btn) return;
  updateUserButton();
  drop.classList.add('open');
  btn.setAttribute('aria-expanded', 'true');
}

function closeUserDrop() {
  const drop = $('userDrop');
  const btn = $('userBtn');
  if (!drop || !btn) return;
  drop.classList.remove('open');
  btn.setAttribute('aria-expanded', 'false');
}

/* ══════ UI admin ══════ */
function updateAdminUI() {
  const isRoot = St.isRoot;
  document.body.classList.toggle('admin-mode', isRoot);

  const addBtn = $('openAddProductBtn');
  if (addBtn) addBtn.style.display = isRoot ? 'inline-flex' : 'none';

  const btn = $('openLoginBtn');
  if (btn) {
    if (isRoot) {
      btn.innerHTML = `<i class="fas fa-user-shield"></i> ${St.profile?.display_name || 'Administrador'} <span class="admin-badge">Administrador</span>`;
    } else if (St.user) {
      btn.innerHTML = `<i class="fas fa-user-check"></i> ${(St.profile?.display_name || St.user.email).split(' ')[0]}`;
    } else {
      btn.innerHTML = `<i class="fas fa-user"></i> Iniciar sesión`;
    }
  }

  render();
  renderRecent();
  updateUserButton();
}

/* ══════ Render ══════ */
function render() {
  const isRoot = St.isRoot;
  const list = St.prod.filter(p => {
    const c = St.cat === 'all'
      || (St.cat === 'combos' ? Boolean(p.isCombo || p.category === 'combos' || (Array.isArray(p.comboItems) && p.comboItems.length)) : p.category === St.cat);
    const t = !St.tag
      || (St.tag === 'agotado' ? isOut(p) : effectiveTags(p).includes(St.tag));
    const x = !St.q || [p.title, p.category, p.material, p.measures, p.description]
      .join(' ').toLowerCase().includes(St.q);
    return c && t && x;
  }).sort((a, b) => {
    const ao = isOut(a) ? 1 : 0, bo = isOut(b) ? 1 : 0;
    if (ao !== bo) return ao - bo;
    return ((b.tags || []).includes('destacado') ? 1 : 0) -
           ((a.tags || []).includes('destacado') ? 1 : 0);
  });

  const key = St.cat + '|' + St.tag + '|' + St.q + '|' + (isRoot ? 'A' : 'U') + '|' +
              list.map(p => [
                p.id, p.title, p.category, p.price, p.oldPrice || '',
                p.available !== false, (p.tags || []).join(','), p.measures || '',
                p.quantity || '', Boolean(p.isCombo), JSON.stringify(p.comboItems || [])
              ].join(':')).join(',');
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
  list.forEach(p => frag.appendChild(buildCard(p, false)));
  D.grid.replaceChildren(frag);
}

function buildCard(p, isRecent) {
  const isRoot = St.isRoot;
  const im = imgs(p), main = im[0] || PH, multi = im.length > 1;
  const tg = effectiveTags(p);
  const dsc = calcDiscount(p);
  const title = cap(p.title);
  const categoryLabel = SiteSettings.data.categoryLabels[p.category] || p.category;
  const out = isOut(p);
  const faved = Favs.has(p.id);
  const seen = Recent.has(p.id);
  const revCount = Reviews.count(p.id);
  const revAvg = Reviews.avg(p.id);

  const c = document.createElement('article');
  c.className = 'card' + (out ? ' unavailable' : '');
  c.dataset.id = p.id;

  c.innerHTML = `
    <div class="ci">
      <img src="${esc(main)}" loading="lazy" decoding="async" onerror="this.src='${PH}'" alt="${esc(title)}">
      ${out ? `<span class="badge-out">Agotado</span>` : ''}
      ${!out && tg.length ? `<div class="tt">${tg.map(t => `<span class="tg2 ${t}">${t}</span>`).join('')}</div>` : ''}
      ${multi ? `<span class="imn"><i class="fas fa-images"></i> ${im.length}</span>` : ''}

      <div class="card-actions">
        <button type="button" class="card-action fav ${faved ? 'on' : ''}" data-a="fav" aria-label="${faved ? 'Quitar de favoritos' : 'Agregar a favoritos'}">
          <i class="fas fa-heart"></i>
        </button>
        <button type="button" class="card-action hist ${seen ? 'on' : ''}" data-a="hist" aria-label="Marcar como visto" style="${seen ? 'color:#c99b5b' : ''}">
          <i class="fas fa-history"></i>
        </button>
      </div>

      ${isRoot && !isRecent ? `
      <div class="cac">
        <button type="button" data-a="toggle" class="${out ? 'toggle-out' : 'toggle-in'}" aria-label="${out ? 'Marcar disponible' : 'Marcar agotado'}"><i class="fas ${out ? 'fa-eye' : 'fa-eye-slash'}"></i></button>
        <button type="button" data-a="edit" aria-label="Editar"><i class="fas fa-pen"></i></button>
        <button type="button" data-a="del" aria-label="Eliminar"><i class="fas fa-trash"></i></button>
      </div>` : ''}
    </div>
    <div class="cb2">
      <h3>${esc(title)}</h3>
      ${p.isCombo ? '<span class="combo-pill">Combo</span>' : ''}
      ${p.isCombo ? '<span class="combo-pill">Combo</span>' : ''}
      <div class="card-rating" data-a="openReviews" data-id="${esc(p.id)}">
        <span class="stars">${Reviews.starsHTML(revAvg)}</span>
        <span class="rating-count">
          ${revCount > 0
            ? revAvg.toFixed(1) + ' · ' + revCount + ' reseña' + (revCount !== 1 ? 's' : '')
            : 'Sin reseñas'}
        </span>
      </div>
      <p>${esc(p.description || '')}</p>
      <div class="pr">
        <div class="pr-main">
          <span class="prc">${fp(p.price)}</span>
          ${dsc > 0 && !out ? `<span class="price-discount">-${dsc}%</span><span class="old">${fp(p.oldPrice)}</span>` : ''}
        </div>
        ${vesRate > 0 ? `<small class="prc-bs">(${fpBs(p.price)})</small>` : ''}
      </div>
      ${isRecent
        ? ''
        : out
          ? `<button type="button" class="btn out" disabled><i class="fas fa-ban"></i> Agotado</button>`
          : `<button type="button" class="btn p" data-a="cart"><i class="fas fa-cart-plus"></i> Agregar</button>`}
    </div>`;
  c.dataset.imgs = JSON.stringify(im);
  return c;
}

function renderRecent() {
  const sec = $('recientes');
  const grid = $('recentGrid');
  if (!sec || !grid) return;

  const items = St.recent
    .map(id => St.prod.find(p => String(p.id) === String(id)))
    .filter(Boolean);

  const key = St.recent.join(',') + '|' + St.favs.join(',') + '|' +
    (St.isRoot ? 'A' : 'U') + '|' +
    St.prod.map(p => `${p.id}:${p.available !== false}:${p.price}:${p.oldPrice || ''}:${Boolean(p.isCombo)}:${p.quantity || ''}`).join(',');
  if (key === St._lastRecentKey) return;
  St._lastRecentKey = key;

  if (!items.length) {
    sec.style.display = 'none';
    return;
  }
  sec.style.display = 'block';
  const frag = document.createDocumentFragment();
  items.forEach(p => frag.appendChild(buildCard(p, true)));
  grid.replaceChildren(frag);
}

function renderFavs() {
  const grid = $('favGrid');
  if (!grid) return;
  const items = St.favs
    .map(id => St.prod.find(p => String(p.id) === String(id)))
    .filter(Boolean);
  const key = St.favs.join(',') + '|' + St.recent.join(',') + '|' +
    (St.isRoot ? 'A' : 'U') + '|' +
    St.prod.map(p => `${p.id}:${p.available !== false}:${p.price}:${p.oldPrice || ''}`).join(',');
  if (key === St._lastFavKey) return;
  St._lastFavKey = key;

  if (!items.length) {
    grid.innerHTML = `
      <div class="fav-empty">
        <i class="fas fa-heart-broken"></i>
        <h3>Sin favoritos aún</h3>
        <p style="margin:0;font-size:.85rem">Toca el corazón en cualquier producto</p>
      </div>`;
    return;
  }
  const frag = document.createDocumentFragment();
  items.forEach(p => frag.appendChild(buildCard(p, true)));
  grid.replaceChildren(frag);
}

const ImageZoom = {
  scale: 1,
  x: 0,
  y: 0,
  open(src, alt) {
    const viewer = $('detailZoomViewer');
    const image = $('detailZoomImage');
    image.src = src;
    image.alt = alt;
    this.scale = 1;
    this.x = 0;
    this.y = 0;
    this.update();
    viewer.classList.add('open');
    viewer.setAttribute('aria-hidden', 'false');
    $('closeDetailZoom').focus();
  },
  close() {
    const viewer = $('detailZoomViewer');
    viewer.classList.remove('open');
    viewer.setAttribute('aria-hidden', 'true');
    $('detailMain')?.focus();
  },
  isOpen() { return $('detailZoomViewer').classList.contains('open'); },
  changeScale(amount) {
    this.scale = Math.min(3, Math.max(1, this.scale + amount));
    if (this.scale === 1) {
      this.x = 0;
      this.y = 0;
    }
    this.update();
  },
  update() {
    const image = $('detailZoomImage');
    image.style.transform = `translate(${this.x}px, ${this.y}px) scale(${this.scale})`;
    image.style.cursor = this.scale > 1 ? 'grab' : 'zoom-in';
    $('zoomLevel').textContent = `${Math.round(this.scale * 100)}%`;
    $('zoomOutBtn').disabled = this.scale <= 1;
    $('zoomInBtn').disabled = this.scale >= 3;
  }
};

const zoomImage = $('detailZoomImage');
let zoomDrag = null;
zoomImage.addEventListener('pointerdown', e => {
  if (ImageZoom.scale <= 1) return;
  zoomDrag = { pointerId: e.pointerId, x: e.clientX, y: e.clientY, baseX: ImageZoom.x, baseY: ImageZoom.y };
  zoomImage.setPointerCapture(e.pointerId);
});
zoomImage.addEventListener('pointermove', e => {
  if (!zoomDrag || zoomDrag.pointerId !== e.pointerId) return;
  ImageZoom.x = zoomDrag.baseX + e.clientX - zoomDrag.x;
  ImageZoom.y = zoomDrag.baseY + e.clientY - zoomDrag.y;
  ImageZoom.update();
});
zoomImage.addEventListener('pointerup', () => { zoomDrag = null; zoomImage.style.cursor = ImageZoom.scale > 1 ? 'grab' : 'zoom-in'; });
zoomImage.addEventListener('pointercancel', () => { zoomDrag = null; zoomImage.style.cursor = ImageZoom.scale > 1 ? 'grab' : 'zoom-in'; });
$('closeDetailZoom').addEventListener('click', () => ImageZoom.close());
$('zoomInBtn').addEventListener('click', () => ImageZoom.changeScale(.5));
$('zoomOutBtn').addEventListener('click', () => ImageZoom.changeScale(-.5));
$('detailZoomViewer').addEventListener('click', e => {
  if (e.target === $('detailZoomViewer')) ImageZoom.close();
});

const Detail = {
  p: null, idx: 0,
  open(id) {
    const p = St.prod.find(x => String(x.id) === String(id));
    if (!p) return;
    const viewKey = `aem_viewed_${p.id}`;
    if (!sessionStorage.getItem(viewKey)) {
      sessionStorage.setItem(viewKey, '1');
      p.views = (Number(p.views) || 0) + 1;
      if (typeof Save !== 'undefined' && Save.products) Save.products();
    }
    this.p = p; this.idx = 0;
    Recent.add(p.id);
    this.render();
    UI.mo(D.detailM, 1);
  },
  close() { UI.mo(D.detailM, 0); this.p = null; },
  render() {
    const p = this.p; if (!p) return;
    const isRoot = St.isRoot;
    const categoryLabel = SiteSettings.data.categoryLabels[p.category] || p.category;
    const im = imgs(p), tg = effectiveTags(p);
    const dsc = calcDiscount(p);
    const title = cap(p.title);
    const out = isOut(p);
    const faved = Favs.has(p.id);
    const revCount = Reviews.count(p.id);
    const revAvg = Reviews.avg(p.id);
    const ICONS = { nuevo: 'fa-certificate', oferta: 'fa-tag', destacado: 'fa-star' };
    const tagsHTML = tg.map(t => `<span class="tg2 ${t}"><i class="fas ${ICONS[t] || 'fa-tag'}"></i> ${t}</span>`).join('');
    const thumbsHTML = im.length > 1
      ? `<div class="detail-thumbs">${im.map((x, i) => `<button class="detail-thumb ${i === this.idx ? 'on' : ''}" data-i="${i}"><img src="${esc(x)}" loading="lazy" decoding="async" alt=""></button>`).join('')}</div>`
      : '';

    $('detailContent').innerHTML = `
      <div class="detail-gallery">
        ${thumbsHTML}
        <div class="detail-main" id="detailMain" role="button" tabindex="0" aria-label="Ampliar fotografía de ${esc(title)}"><img src="${esc(im[this.idx] || PH)}" alt="${esc(title)}" onerror="this.src='${PH}'"></div>
      </div>
      <div class="detail-info">
        <div class="detail-meta"><span>${esc(categoryLabel)}</span></div>
        <h2 class="detail-title">${esc(title)}</h2>
        ${tagsHTML && !out ? `<div class="detail-tags">${tagsHTML}</div>` : ''}
        <div class="card-rating" data-a="openReviews" data-id="${esc(p.id)}" style="padding:.4rem 0">
          <span class="stars" style="font-size:1rem">${Reviews.starsHTML(revAvg)}</span>
          <span class="rating-count" style="font-size:.85rem">
            ${revCount > 0
              ? revAvg.toFixed(1) + ' · ' + revCount + ' reseña' + (revCount !== 1 ? 's' : '')
              : 'Sin reseñas · ¡Sé el primero!'}
          </span>
        </div>
        <div class="detail-price-box">
          <div class="detail-price-main">
            <span class="detail-price">${fp(p.price)}</span>
            ${dsc > 0 && !out ? `<span class="detail-discount">-${dsc}%</span><span class="detail-old">${fp(p.oldPrice)}</span>` : ''}
          </div>
          ${vesRate > 0 ? `<small class="prc-bs">(${fpBs(p.price)})</small>` : ''}
        </div>
        <div class="detail-feats">
          ${p.material ? `<div><i class="fas fa-tree"></i> Material: <strong>${esc(p.material)}</strong></div>` : ''}
          ${p.measures ? `<div><i class="fas fa-ruler-combined"></i> Medidas: <strong>${esc(p.measures)}</strong></div>` : ''}
          ${p.isCombo ? `<div><i class="fas fa-boxes-stacked"></i> Producto tipo combo</div>` : ''}
          ${p.shipping ? `<div><i class="fas fa-truck"></i> ${esc(p.shipping)}</div>` : ''}
          <div><i class="fas fa-map-marker-alt"></i> El Manglillo, Península de Macanao</div>
        </div>
        ${p.isCombo && p.comboItems?.length
          ? `<div class="combo-contents"><strong>Este combo incluye:</strong><ul>${p.comboItems.map(item =>
              `<li>${esc(item.title)} × ${Number(item.quantity) || 1}</li>`
            ).join('')}</ul></div>`
          : ''}
        <span class="sold-inline ${out ? 'out' : ''}"><i class="fas ${out ? 'fa-ban' : 'fa-fire'}"></i> ${out ? 'Agotado' : 'Disponible'}</span>
        ${p.description ? `<p class="detail-desc">${esc(p.description)}</p>` : ''}
        <div class="detail-actions">
          ${out
            ? `<button class="btn out" disabled><i class="fas fa-ban"></i> Producto agotado</button>`
            : `<button class="btn p" id="detailAddBtn"><i class="fas fa-cart-plus"></i> Agregar al carrito</button>`}
          <div class="detail-share">
            <button id="detailFavBtn" class="detail-fav ${faved ? 'on' : ''}">
              <i class="fas fa-heart"></i> <span>${faved ? 'En favoritos' : 'Favorito'}</span>
            </button>
            <button id="detailRevBtn"><i class="fas fa-star"></i> Reseñas (${revCount})</button>
            <button id="detailWaBtn"><i class="fab fa-whatsapp"></i> Consultar</button>
            ${isRoot ? `<button id="detailEditBtn"><i class="fas fa-pen"></i> Editar</button>` : ''}
          </div>
        </div>
      </div>`;

    const mainImage = $('detailMain');
    const openZoom = () => ImageZoom.open(im[this.idx] || PH, title);
    mainImage.addEventListener('click', openZoom);
    mainImage.addEventListener('keydown', e => {
      if (e.key === 'Enter' || e.key === ' ') {
        e.preventDefault();
        openZoom();
      }
    });
    $$('.detail-thumb').forEach(t => t.addEventListener('click', () => { this.idx = +t.dataset.i; this.render(); }));
    const btnAdd = $('detailAddBtn');
    if (btnAdd) btnAdd.addEventListener('click', () => addCart(p.id));
    $('detailWaBtn').addEventListener('click', () => {
      WA.open(CFG.WA, `Hola, quisiera cotizar el producto: ${title}\n\n¿Podrían indicarme el precio, disponibilidad y descripción?\nMedidas o acabados deseados: [escribir aquí]\nCantidad: [escribir aquí]\n\nUbicación: El Manglillo, Península de Macanao`);
    });
    const editBtn = $('detailEditBtn');
    if (editBtn) editBtn.addEventListener('click', () => { this.close(); openModal(p); });
    $('detailFavBtn').addEventListener('click', () => {
      const now = Favs.toggle(p.id);
      if (now === null) return;
      notifyFavoriteChange(now);
      renderFavs(); render(); renderRecent(); this.render();
    });
    $('detailRevBtn').addEventListener('click', () => {
      this.close();
      openReviewModal(p.id);
    });
    const ratingBox = $('detailContent').querySelector('[data-a="openReviews"]');
    if (ratingBox) ratingBox.addEventListener('click', () => {
      this.close();
      openReviewModal(p.id);
    });
  }
};

function openModal(p = null) {
  if (!St.isRoot) { UI.toast('Solo el administrador puede realizar esta acción', 'err'); return; }
  St.editId = p?.id ?? null;
  D.form.reset();
  St.comboItems = Array.isArray(p?.comboItems) ? p.comboItems.map(item => ({ ...item })) : [];
  St.imgs = p ? imgs(p) : [];
  if (p) {
    $('pTitle').textContent = 'Editar producto';
    const map = { pName: 'title', pCat: 'category', pPrice: 'price', pOld: 'oldPrice', pMat: 'material', pShip: 'shipping', pDesc: 'description' };
    Object.entries(map).forEach(([el, key]) => { $(el).value = p[key] ?? ''; });
    const t = effectiveTags(p);
    $('tN').checked = t.includes('nuevo');
    $('tO').checked = t.includes('oferta');
    $('tD').checked = t.includes('destacado');
    $('tA').checked = p.available !== false;
    $('pLength').value = p.length ?? '';
    $('pWidth').value = p.width ?? '';
    $('pHeight').value = p.height ?? '';
    $('pUnit').value = p.unit || 'cm';
    $('pQuantity').value = p.quantity ?? '';
    $('pLegacyMeasures').value = p.legacyMeasures
      || (p.length == null && p.width == null && p.height == null ? p.measures || '' : '');
    $('isCombo').checked = Boolean(p.isCombo);
    $('comboMode').value = p.comboMode || 'products';
  } else {
    $('pTitle').textContent = 'Nuevo producto';
    $('tA').checked = true;
    setTimeout(() => { $('tA').checked = true; }, 0);
  }
  updateProductFormMode();
  renderPrev();
  UI.mo(D.modal, 1);
  setTimeout(() => $('pName').focus(), 300);
}

function renderComboItems() {
  $('comboItemsList').innerHTML = St.comboItems.length
    ? St.comboItems.map(item => `<div class="combo-item">
        <span>${esc(item.title)} × ${item.quantity}</span>
        <button class="btn c" type="button" data-remove-combo-item="${esc(item.productId)}">Quitar</button>
      </div>`).join('')
    : '<p class="hnt">Agrega componentes para formar el combo.</p>';
}

function refreshComboProductOptions() {
  const select = $('comboProductSelect');
  const selected = select.value;
  const availableProducts = St.prod.filter(product =>
    !product.isCombo && String(product.id) !== String(St.editId)
  );
  select.innerHTML = '<option value="">Selecciona un producto</option>' + availableProducts.map(product =>
    `<option value="${esc(product.id)}">${esc(product.title || 'Producto sin nombre')}</option>`
  ).join('');
  if (availableProducts.some(product => String(product.id) === selected)) select.value = selected;
}

function updateProductFormMode() {
  const isLaser = $('pCat').value === 'grabados-laser';
  $('pHeightField').hidden = isLaser;
  $('pHeight').disabled = isLaser;
  $('pHeight').required = !isLaser;
  $('pQuantityField').hidden = !isLaser;
  $('pQuantity').disabled = !isLaser;
  $('pQuantity').required = isLaser;
  $('pQuantityHelp').hidden = !isLaser;

  const isCombo = $('isCombo').checked;
  $('comboBuilder').hidden = !isCombo;
  $('comboMode').disabled = !isCombo;
  const usesProducts = isCombo && $('comboMode').value === 'products';
  const usesManual = isCombo && $('comboMode').value === 'manual';
  $('comboProductsPanel').hidden = !usesProducts;
  ['comboProductSelect', 'comboItemQuantity', 'addComboItem'].forEach(id => {
    $(id).disabled = !usesProducts;
  });
  $('comboManualPanel').hidden = !usesManual;
  ['manualComboItemName', 'manualComboItemQuantity', 'addManualComboItem'].forEach(id => {
    $(id).disabled = !usesManual;
  });
  $('comboItemsList').hidden = !isCombo;
  if (usesProducts) refreshComboProductOptions();
  renderComboItems();
}

function changeComboMode() {
  const useManualItems = $('comboMode').value === 'manual';
  St.comboItems = St.comboItems.filter(item => Boolean(item.isManual) === useManualItems);
  updateProductFormMode();
}

function addComboProduct() {
  const productId = $('comboProductSelect').value;
  const quantity = Number($('comboItemQuantity').value);
  const product = St.prod.find(item => String(item.id) === String(productId));
  if (!product || !Number.isInteger(quantity) || quantity < 1) {
    UI.toast('Selecciona un producto y una cantidad válida.', 'err');
    return;
  }
  const existing = St.comboItems.find(item => String(item.productId) === String(product.id));
  if (existing) existing.quantity += quantity;
  else St.comboItems.push({
    productId: product.id,
    title: product.title || 'Producto',
    quantity,
    unitPrice: Number(product.price) || 0,
    image: imgs(product)[0] || ''
  });
  $('comboItemQuantity').value = '1';
  renderComboItems();
}

function addManualComboProduct() {
  const title = $('manualComboItemName').value.trim();
  const quantity = Number($('manualComboItemQuantity').value);
  if (!title || !Number.isInteger(quantity) || quantity < 1) {
    UI.toast('Escribe el nombre del componente y una cantidad válida.', 'err');
    return;
  }
  St.comboItems.push({
    productId: `manual-${Date.now()}-${Math.random().toString(36).slice(2)}`,
    title,
    quantity,
    unitPrice: 0,
    image: '',
    isManual: true
  });
  $('manualComboItemName').value = '';
  $('manualComboItemQuantity').value = '1';
  renderComboItems();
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
      if (St.cropper) {
        St.cropper.destroy();
        St.cropper = null;
      }
      UI.mo(D.cropM, 1);
      requestAnimationFrame(() => {
        if (D.cropM.classList.contains('open')) {
          St.cropper = new Cropper(D.cropImg, { viewMode: 1, autoCropArea: 0.9, background: false });
        }
      });
    };
  };
  r.readAsDataURL(f);
}

let _reviewProductId = null;
let _reviewStars = 5;

function openReviewModal(id) {
  if (!requireLogin('dejar una reseña')) return;
  const p = St.prod.find(x => String(x.id) === String(id));
  if (!p) return;
  _reviewProductId = String(id);
  _reviewStars = 5;

  $('revTitle').innerHTML = `<i class="fas fa-star" style="color:#f5b301"></i> ${esc(cap(p.title))}`;

  renderReviewSummary();
  renderReviewList();
  updateStarInput();

  $('revName').value = '';
  $('revText').value = '';
  $('revStarsInput').querySelectorAll('button').forEach(b => b.classList.remove('on'));

  UI.mo($('reviewModal'), 1);
}

function renderReviewSummary() {
  const id = _reviewProductId;
  const avg = Reviews.avg(id);
  const count = Reviews.count(id);
  const el = $('revSummary');

  if (count === 0) {
    el.innerHTML = `
      <div class="big-num">—</div>
      <div class="info">
        <span class="stars">${Reviews.starsHTML(0)}</span>
        <small>Aún sin reseñas</small>
      </div>`;
    return;
  }

  el.innerHTML = `
    <div class="big-num">${avg.toFixed(1)}</div>
    <div class="info">
      <span class="stars">${Reviews.starsHTML(avg)}</span>
      <small>${count} reseña${count !== 1 ? 's' : ''}</small>
    </div>`;
}

function renderReviewList() {
  const list = Reviews.forProduct(_reviewProductId);
  const el = $('revList');
  const isRoot = St.isRoot;

  if (!list.length) {
    el.innerHTML = `
      <div class="rev-empty">
        <i class="fas fa-comments"></i>
        <p style="margin:0;font-size:.85rem">Sé el primero en opinar</p>
      </div>`;
    return;
  }

  const frag = document.createDocumentFragment();
  list.forEach(r => {
    const d = new Date(r.date);
    const fecha = d.toLocaleDateString('es-VE', { day: '2-digit', month: 'short', year: 'numeric' });
    const item = document.createElement('div');
    item.className = 'rev-item';
    item.innerHTML = `
      <div class="rev-item-header">
        <div>
          <b>${esc(r.name)}</b>
          <div class="rev-item-stars">${Reviews.starsHTML(r.stars)}</div>
        </div>
        <div style="display:flex;align-items:center;gap:.5rem">
          <small>${fecha}</small>
          ${isRoot ? `<button type="button" class="rev-item-del" data-rev-del="${esc(r.id)}" aria-label="Eliminar"><i class="fas fa-trash"></i></button>` : ''}
        </div>
      </div>
      <p class="rev-item-text">${esc(r.text)}</p>`;
    frag.appendChild(item);
  });
  el.replaceChildren(frag);
}

function updateStarInput() {
  const btns = $('revStarsInput').querySelectorAll('button');
  btns.forEach(b => {
    const v = +b.dataset.v;
    b.classList.toggle('on', v <= _reviewStars);
  });
}

async function init() {
  try {
    Theme.init();

    if (!LS.has('aem_products')) {
      St.prod = [];
      LS.set('aem_products', St.prod);
    } else {
      St.prod = LS.get('aem_products').filter(product =>
        !String(product.id || '').startsWith('demo-')
      );
      LS.set('aem_products', St.prod);
      normalizeProducts(St.prod);
    }

    St.cart = LS.get('aem_cart');
    St.recent = Recent.load();
    St.favs = Favs.load();
    St.reviews = Reviews.load();
    Favs.save();
    Recent.save();

    render();
    renderCart();
    renderRecent();
    renderFavs();

    // Auth Supabase
    if (!ADMIN_PREVIEW) {
      await Auth.init();
      updateAdminUI();
      updateUserButton();
    }

    const syncOferta = () => {
      const price = +$('pPrice').value || 0;
      const old = +$('pOld').value || 0;
      $('tO').checked = old > 0 && old > price;
    };
    $('pPrice').addEventListener('input', syncOferta);
    $('pOld').addEventListener('input', syncOferta);

    if (Cloud.on) {
      await Cloud.pullSettings();
      await Cloud.pullReviews();
      Cloud.pull();
      setInterval(() => {
        if (document.visibilityState === 'visible') Cloud.pull();
      }, CFG.SYNC_MS);
      document.addEventListener('visibilitychange', () => {
        if (!document.hidden) Cloud.pull();
      }, { passive: true });
    }
  } catch (err) {
    console.error('Error en init:', err);
  }
}

/* ══════ Guardar producto ══════ */
D.form.addEventListener('submit', async e => {
  e.preventDefault();
  if (!St.isRoot) { UI.toast('Solo el administrador puede realizar esta acción', 'err'); return; }

  const wasEdit = St.editId !== null;
  const t  = $('pName').value.trim();
  const c  = $('pCat').value;
  const p  = +$('pPrice').value;
  const op = $('pOld').value ? +$('pOld').value : null;
  const url = $('pUrl').value.trim();
  const im = St.imgs.length ? [...St.imgs] : (url ? [url] : []);
  let tg = [$('tN'), $('tO'), $('tD')].filter(x => x.checked).map(x => x.value);

  if (!t || !c || !Number.isFinite(p) || p < 0) { UI.toast('Completa los campos', 'err'); return; }
  if (!im.length) { UI.toast('Sube una imagen o pega una URL', 'err'); return; }
  if (op && op <= p) { UI.toast('Precio anterior debe ser mayor', 'err'); return; }
  const isLaser = c === 'grabados-laser';
  const isCombo = $('isCombo').checked;
  const comboMode = $('comboMode').value;
  const length = Number($('pLength').value);
  const width = Number($('pWidth').value);
  const height = isLaser ? null : Number($('pHeight').value);
  const quantity = isLaser ? Number($('pQuantity').value) : null;
  const unit = $('pUnit').value;
  if (!Number.isFinite(length) || length <= 0
    || !Number.isFinite(width) || width <= 0
    || (isLaser ? !Number.isInteger(quantity) || quantity < 1 : !Number.isFinite(height) || height <= 0)) {
    UI.toast(isLaser
      ? 'Completa largo y ancho con medidas mayores que cero y una cantidad entera mayor que cero.'
      : 'Completa largo, ancho y alto con medidas mayores que cero.', 'err');
    $('pLength').focus();
    return;
  }
  if (isCombo && !St.comboItems.length) {
    UI.toast('Agrega al menos un componente al combo.', 'err');
    return;
  }

  const ofertaIdx = tg.indexOf('oferta');
  if (op && op > p) {
    if (ofertaIdx === -1) tg.push('oferta');
  } else if (ofertaIdx > -1) {
    tg = tg.filter(x => x !== 'oferta');
  }

  const dimensionText = isLaser
    ? `Largo: ${length} ${unit} · Ancho: ${width} ${unit} · Cantidad: ${quantity}`
    : `Largo: ${length} ${unit} · Ancho: ${width} ${unit} · Alto: ${height} ${unit}`;
  const legacyMeasures = $('pLegacyMeasures').value.trim();
  const data = {
    id: St.editId ?? ('p-' + Date.now()),
    title: cap(t), category: c, price: p, oldPrice: op,
    images: im, image: im[0], tags: tg,
    available: $('tA').checked,
    material: $('pMat').value.trim(),
    measures: legacyMeasures ? `${dimensionText} · ${legacyMeasures}` : dimensionText,
    length, width, height, unit, quantity, legacyMeasures,
    isCombo,
    comboMode: isCombo ? comboMode : '',
    comboItems: isCombo ? St.comboItems.map(item => ({ ...item })) : [],
    shipping: $('pShip').value.trim(),
    description: $('pDesc').value.trim()
  };

  const submitButton = D.form.querySelector('button[type="submit"]');
  const submitLabel = submitButton.textContent;
  submitButton.disabled = true;
  submitButton.textContent = 'Guardando...';
  try {
    const res = await Cloud.upsert(data);
    if (!res.ok) {
      UI.toast('Error al guardar: ' + (res.error || 'desconocido'), 'err');
      return;
    }
    const savedProduct = res.product || data;

    if (wasEdit) {
      const i = St.prod.findIndex(x => String(x.id) === String(St.editId));
      if (i > -1) St.prod[i] = savedProduct;
    } else {
      St.prod.push(savedProduct);
    }

    Save.products();
    render();
    UI.mo(D.modal, 0);
    St.imgs = []; St.editId = null; St.comboItems = [];
    UI.toast(wasEdit ? 'Actualizado' : 'Agregado');
  } finally {
    submitButton.disabled = false;
    submitButton.textContent = submitLabel;
  }
});

['pCat', 'isCombo'].forEach(id => $(id).addEventListener('change', updateProductFormMode));
$('comboMode').addEventListener('change', changeComboMode);
$('addComboItem').addEventListener('click', addComboProduct);
$('addManualComboItem').addEventListener('click', addManualComboProduct);
$('comboItemsList').addEventListener('click', event => {
  const button = event.target.closest('[data-remove-combo-item]');
  if (!button) return;
  St.comboItems = St.comboItems.filter(item => String(item.productId) !== button.dataset.removeComboItem);
  renderComboItems();
});

/* ══════ Carrito ══════ */
function addCart(id) {
  if (!requireLogin('usar el carrito')) return;
  const p = St.prod.find(x => String(x.id) === String(id));
  if (!p) return;
  if (isOut(p)) { UI.toast('Producto agotado', 'err'); return; }
  const i = St.cart.find(x => String(x.id) === String(id));
  if (i) i.quantity++;
  else St.cart.push({
    id: p.id, title: cap(p.title), price: +p.price || 0,
    image: imgs(p)[0] || PH, quantity: 1,
    category: p.category || '',
    material: p.material || '',
    measures: p.measures || '',
    height: p.height ?? null,
    width: p.width ?? null,
    length: p.length ?? null,
    unit: p.unit || 'cm',
    quantityIncluded: p.quantity ?? null,
    isCombo: Boolean(p.isCombo),
    comboItems: Array.isArray(p.comboItems) ? p.comboItems.map(item => ({ ...item })) : [],
    description: p.description || ''
  });
  Save.cart(); renderCart(); openCart();
  UI.toast(`${cap(p.title)} agregado`);
}

function renderCart() {
  const qty = St.cart.reduce((s, i) => s + i.quantity, 0);
  const c1 = $('cartCount'), c2 = $('cartCountM');
  if (c1) c1.textContent = qty;
  if (c2) c2.textContent = qty;
  const statCartEl = $('statCart');
  if (statCartEl) statCartEl.textContent = qty;

  if (!St.cart.length) {
    D.cartItems.innerHTML = '<div class="ce"><i class="fas fa-shopping-cart"></i><p>Tu carrito está vacío</p></div>';
    D.cartTotal.textContent = '$0';
    return;
  }
  const hasOut = St.cart.some(i => {
    const p = St.prod.find(x => String(x.id) === String(i.id));
    return p && isOut(p);
  });
  let tot = 0;
  const frag = document.createDocumentFragment();
  if (hasOut) {
    const warn = document.createElement('div');
    warn.className = 'cart-warn';
    warn.innerHTML = '<i class="fas fa-exclamation-triangle"></i> Algunos productos están agotados.';
    frag.appendChild(warn);
  }
  St.cart.forEach(i => {
    const s = i.price * i.quantity; tot += s;
    const prod = St.prod.find(x => String(x.id) === String(i.id));
    const out = prod && isOut(prod);
    const el = document.createElement('div');
    el.className = 'cit';
    el.dataset.id = i.id;
    el.innerHTML = `
      <img src="${esc(i.image)}" loading="lazy" decoding="async" onerror="this.src='${PH}'" alt="" style="${out ? 'filter:grayscale(.85)' : ''}">
      <div><b>${esc(cap(i.title))}</b><small>${fp(i.price)}</small>
        ${(prod?.isCombo || i.isCombo) && (prod?.comboItems || i.comboItems || []).length
          ? `<small class="cart-combo-contents">Incluye: ${(prod?.comboItems || i.comboItems).map(item => `${esc(item.title)} × ${Number(item.quantity) || 1}`).join(', ')}</small>`
          : (prod?.isCombo || i.isCombo) ? '<small class="cart-combo-contents">Combo personalizado</small>' : ''}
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

const openCart = () => {
  if (!requireLogin('usar el carrito')) return;
  D.cart.classList.add('open');
  $('cartBackdrop').classList.add('on');
  document.body.style.overflow = 'hidden';
};
const closeCart = () => { D.cart.classList.remove('open'); $('cartBackdrop').classList.remove('on'); document.body.style.overflow = ''; };

/* ══════ Delegación grid ══════ */
D.grid.addEventListener('click', async e => {
  const card = e.target.closest('.card'); if (!card) return;
  const id = card.dataset.id;
  const b = e.target.closest('[data-a]');
  if (b) {
    const a = b.dataset.a;

    if (a === 'openReviews') {
      e.stopPropagation();
      openReviewModal(b.dataset.id || id);
      return;
    }
    if (a === 'fav') {
      const now = Favs.toggle(id);
      if (now === null) return;
      b.classList.toggle('on', now);
      notifyFavoriteChange(now);
      renderFavs(); renderRecent();
      return;
    }
    if (a === 'hist') {
      if (Recent.has(id)) {
        St.recent = St.recent.filter(x => String(x) !== String(id));
        Recent.save();
        UI.toast('Quitado');
      } else {
        Recent.add(id);
        UI.toast('Añadido');
      }
      render(); renderRecent();
      return;
    }
    if (a === 'cart') { addCart(id); return; }
    if (!St.isRoot) { UI.toast('Solo el administrador puede realizar esta acción', 'err'); return; }
    if (a === 'toggle') {
      const p = St.prod.find(x => String(x.id) === String(id));
      if (!p) return;
      p.available = isOut(p);
      await Cloud.upsert(p);
      Save.products(); render();
      UI.toast(p.available === false ? 'Agotado' : 'Disponible');
      return;
    }
    if (a === 'edit') { const p = St.prod.find(x => String(x.id) === String(id)); if (p) openModal(p); return; }
    if (a === 'del') {
      const p = St.prod.find(x => String(x.id) === String(id));
      if (!p) return;
      UI.ask(`¿Eliminar "${cap(p.title)}"?`, async () => {
        const res = await Cloud.remove(String(id));
        if (!res.ok) {
          UI.toast('Error: ' + res.error, 'err');
          return;
        }
        St.prod = St.prod.filter(x => String(x.id) !== String(id));
        St.favs = St.favs.filter(x => String(x) !== String(id));
        St.recent = St.recent.filter(x => String(x) !== String(id));
        delete St.reviews[String(id)];
        Reviews.save(); Favs.save(); Recent.save(); Save.products();
        render(); renderRecent(); renderFavs();
        UI.toast('Eliminado', 'err');
      });
      return;
    }
  }
  if (e.target.closest('.ci') || e.target.closest('.cb2 h3')) Detail.open(id);
});

const recentGrid = $('recentGrid');
if (recentGrid) {
  recentGrid.addEventListener('click', e => {
    const card = e.target.closest('.card'); if (!card) return;
    const id = card.dataset.id;
    const b = e.target.closest('[data-a]');
    if (b) {
      const a = b.dataset.a;
      if (a === 'openReviews') {
        e.stopPropagation();
        openReviewModal(b.dataset.id || id);
        return;
      }
      if (a === 'fav') {
        const now = Favs.toggle(id);
        if (now === null) return;
        b.classList.toggle('on', now);
        notifyFavoriteChange(now);
        renderFavs(); render();
        return;
      }
      if (a === 'hist') {
        St.recent = St.recent.filter(x => String(x) !== String(id));
        Recent.save(); renderRecent(); render();
        return;
      }
    }
    Detail.open(id);
  });
}

const favGrid = $('favGrid');
if (favGrid) {
  favGrid.addEventListener('click', e => {
    const card = e.target.closest('.card'); if (!card) return;
    const id = card.dataset.id;
    const b = e.target.closest('[data-a]');
    if (b) {
      const a = b.dataset.a;
      if (a === 'openReviews') {
        e.stopPropagation();
        openReviewModal(b.dataset.id || id);
        return;
      }
      if (a === 'fav') {
        const now = Favs.toggle(id);
        if (now === null) return;
        b.classList.toggle('on', now);
        notifyFavoriteChange(now);
        renderFavs(); render(); renderRecent();
        return;
      }
      if (a === 'hist') {
        if (Recent.has(id)) {
          St.recent = St.recent.filter(x => String(x) !== String(id));
          Recent.save();
        } else {
          Recent.add(id);
        }
        render(); renderRecent();
        return;
      }
      if (a === 'cart') { addCart(id); return; }
    }
    Detail.open(id);
  });
}

D.cartItems.addEventListener('click', e => {
  const b = e.target.closest('[data-a]'); if (!b) return;
  const id = b.closest('.cit').dataset.id, a = b.dataset.a;
  const it = St.cart.find(x => String(x.id) === String(id)); if (!it) return;
  if (a === 'rm') { St.cart = St.cart.filter(x => String(x.id) !== String(id)); UI.toast('Eliminado', 'err'); }
  else if (a === 'inc') it.quantity++;
  else if (a === 'dec') { it.quantity--; if (it.quantity <= 0) St.cart = St.cart.filter(x => String(x.id) !== String(id)); }
  Save.cart(); renderCart();
});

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

/* ══════ Dropdown de usuario ══════ */
$('userBtn')?.addEventListener('click', e => {
  e.stopPropagation();
  const drop = $('userDrop');
  if (drop?.classList.contains('open')) closeUserDrop();
  else openUserDrop();
});

document.addEventListener('click', e => {
  const wrap = $('userDropWrap');
  if (wrap && !wrap.contains(e.target)) closeUserDrop();
});

document.addEventListener('keydown', e => {
  if (e.key === 'Escape') closeUserDrop();
});

$('udProfileBtn')?.addEventListener('click', () => {
  closeUserDrop();
  if (St.user) Profile.open();
  else { switchAuthTab('login'); UI.mo(D.loginM, 1); }
});

$('udOrdersBtn')?.addEventListener('click', () => {
  closeUserDrop();
  if (St.user) Profile.orders();
  else { switchAuthTab('login'); UI.mo(D.loginM, 1); }
});
$('udFavBtn')?.addEventListener('click', () => {
  closeUserDrop();
  if (!requireLogin('ver tus favoritos')) return;
  renderFavs();
  UI.mo($('favModal'), 1);
});

$('udHistBtn')?.addEventListener('click', () => {
  closeUserDrop();
  const sec = $('recientes');
  if (sec && sec.style.display !== 'none') {
    sec.scrollIntoView({ behavior: 'smooth', block: 'start' });
  } else {
    UI.toast('Aún no has visto ningún producto', 'err');
  }
});

$('udLogoutBtn')?.addEventListener('click', () => {
  closeUserDrop();
  if (!St.user) {
    switchAuthTab('login');
    UI.mo(D.loginM, 1);
    return;
  }
  UI.ask('¿Cerrar sesión?', async () => {
    try {
      await Auth.logout();
    } catch (error) {
      UI.toast(translateError(error.message), 'err');
      return;
    }
    updateUserButton();
    updateAdminUI();
    closeUserDrop();
    UI.toast('Sesión cerrada');
  });
});

$('histBtn')?.addEventListener('click', () => {
  const sec = $('recientes');
  if (sec && sec.style.display !== 'none') {
    sec.scrollIntoView({ behavior: 'smooth', block: 'start' });
  } else {
    UI.toast('Aún no has visto ningún producto', 'err');
  }
});

$('favBtn')?.addEventListener('click', () => {
  if (!requireLogin('ver tus favoritos')) return;
  renderFavs();
  UI.mo($('favModal'), 1);
});
$('closeFavModal')?.addEventListener('click', () => UI.mo($('favModal'), 0));
$('favModal')?.addEventListener('click', e => { if (e.target === $('favModal')) UI.mo($('favModal'), 0); });
$('clearFavBtn')?.addEventListener('click', () => {
  if (!requireLogin('gestionar tus favoritos')) return;
  if (!St.favs.length) { UI.toast('No hay favoritos', 'err'); return; }
  UI.ask('¿Vaciar todos los favoritos?', () => {
    Favs.clear(); renderFavs(); render(); renderRecent();
    UI.toast('Favoritos vaciados');
  });
});

$('histBtnM')?.addEventListener('click', () => {
  closeMenu();
  setTimeout(() => {
    const sec = $('recientes');
    if (sec && sec.style.display !== 'none') {
      sec.scrollIntoView({ behavior: 'smooth', block: 'start' });
    } else {
      UI.toast('Aún no has visto ningún producto', 'err');
    }
  }, 200);
});

$('favBtnM')?.addEventListener('click', () => {
  closeMenu();
  setTimeout(() => {
    if (!requireLogin('ver tus favoritos')) return;
    renderFavs();
    UI.mo($('favModal'), 1);
  }, 200);
});

$('closeReviewModal')?.addEventListener('click', () => UI.mo($('reviewModal'), 0));
$('reviewModal')?.addEventListener('click', e => {
  if (e.target === $('reviewModal')) UI.mo($('reviewModal'), 0);
});

$('revStarsInput')?.addEventListener('click', e => {
  const b = e.target.closest('button[data-v]');
  if (!b) return;
  _reviewStars = +b.dataset.v;
  updateStarInput();
});

$('revStarsInput')?.addEventListener('mouseover', e => {
  const b = e.target.closest('button[data-v]');
  if (!b) return;
  const v = +b.dataset.v;
  $('revStarsInput').querySelectorAll('button').forEach(x => {
    x.classList.toggle('on', +x.dataset.v <= v);
  });
});

$('revStarsInput')?.addEventListener('mouseleave', () => {
  updateStarInput();
});

$('reviewForm')?.addEventListener('submit', async e => {
  e.preventDefault();
  if (!requireLogin('dejar una reseña')) return;
  if (!_reviewProductId) return;
  const name = $('revName').value.trim();
  const text = $('revText').value.trim();
  if (!name || !text) { UI.toast('Completa nombre y comentario', 'err'); return; }

  try {
    await Reviews.add(_reviewProductId, name, _reviewStars, text);
  } catch (error) {
    UI.toast(translateError(error.message), 'err');
    return;
  }
  $('revName').value = '';
  $('revText').value = '';
  _reviewStars = 5;
  updateStarInput();

  renderReviewSummary();
  renderReviewList();
  render();
  renderRecent();
  UI.toast('¡Gracias por tu reseña!');
});

$('revList')?.addEventListener('click', async e => {
  const b = e.target.closest('[data-rev-del]');
  if (!b) return;
  if (!St.isRoot) { UI.toast('Solo el administrador puede realizar esta acción', 'err'); return; }
  const revId = b.dataset.revDel;
  UI.ask('¿Eliminar esta reseña?', async () => {
    try {
      await Reviews.remove(_reviewProductId, revId);
    } catch (error) {
      UI.toast(translateError(error.message), 'err');
      return;
    }
    renderReviewSummary();
    renderReviewList();
    render();
    renderRecent();
    UI.toast('Reseña eliminada', 'err');
  });
});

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

$('cartBtn').addEventListener('click', openCart);
$('closeCartBtn').addEventListener('click', closeCart);
$('cartBackdrop').addEventListener('click', closeCart);

$('checkoutBtn').addEventListener('click', async () => {
  const checkoutButton = $('checkoutBtn');
  if (checkoutButton.disabled) return;
  if (!requireLogin('finalizar el pedido')) return;
  if (!St.cart.length) { UI.toast('Carrito vacío', 'err'); return; }
  if (!$('orderTermsAccepted').checked) {
    UI.toast('Acepta los términos y condiciones para continuar', 'err');
    return;
  }
  const hasOut = St.cart.some(i => {
    const p = St.prod.find(x => String(x.id) === String(i.id));
    return p && isOut(p);
  });
  if (hasOut) { UI.toast('Quita los productos agotados', 'err'); return; }

  const whatsappPopup = window.open('', '_blank');
  let whatsappRedirected = false;
  const originalLabel = checkoutButton.innerHTML;
  checkoutButton.disabled = true;
  checkoutButton.innerHTML = '<i class="fas fa-spinner fa-spin"></i> Enviando...';
  try {
    const tot = St.cart.reduce((s, i) => s + i.price * i.quantity, 0);
    const order = {
      id: Date.now(),
      date: new Date().toISOString(),
      userEmail: St.user?.email || null,
      items: St.cart.map(item => {
        const product = St.prod.find(p => String(p.id) === String(item.id));
        return {
          ...item,
          isCombo: product?.isCombo ?? item.isCombo ?? false,
          comboItems: product?.comboItems || item.comboItems || []
        };
      }),
      status: 'pendiente'
    };
    const orders = LS.get('aem_orders');
    orders.push(order);
    LS.set('aem_orders', orders);

    const txt = St.cart.map(i => {
      const product = St.prod.find(p => String(p.id) === String(i.id)) || i;
      const dimensions = [product.length, product.width, product.height]
        .some(value => value != null && value !== '')
        ? product.category === 'grabados-laser'
          ? `Medidas: Largo ${product.length ?? '-'} ${product.unit || 'cm'} · Ancho ${product.width ?? '-'} ${product.unit || 'cm'} · Cantidad: ${product.quantity ?? '-'}`
          : `Medidas: Largo ${product.length ?? '-'} ${product.unit || 'cm'} · Ancho ${product.width ?? '-'} ${product.unit || 'cm'} · Alto ${product.height ?? '-'} ${product.unit || 'cm'}`
        : product.measures ? `Medidas: ${product.measures}` : '';
      const characteristics = [
        product.category ? `Categoría: ${cap(product.category)}` : '',
        product.material ? `Material: ${product.material}` : '',
        dimensions,
        (product.isCombo || i.isCombo) && (product.comboItems || i.comboItems)?.length
          ? `Incluye: ${(product.comboItems || i.comboItems).map(item => `${item.title} × ${Number(item.quantity) || 1}`).join(', ')}`
          : product.isCombo || i.isCombo ? 'Combo personalizado' : '',
        product.description ? `Detalles: ${product.description}` : ''
      ].filter(Boolean).join('\n');
      return `• ${cap(i.title)}\n${characteristics ? `${characteristics}\n` : ''}Precio unitario: ${fp(i.price)}\nCantidad: ${i.quantity}\nSubtotal: ${fp(i.price * i.quantity)}`;
    }).join('\n\n');
    const cliente = St.profile?.display_name || St.user?.email || '';
    const clienteTxt = cliente ? `\n\nCliente: ${cliente}` : '';
    const msg = `NOTA DE ENTREGA\n\n${txt}\n\nTOTAL A PAGAR: ${fp(tot)}${clienteTxt}\n\nEntrega en El Manglillo, Península de Macanao\n\nhttps://arte-en-madera.vercel.app/creaciones%20marcano/index.html`;

    whatsappRedirected = WA.open(CFG.WA, msg, whatsappPopup);
    St.cart = [];
    Save.cart(); renderCart(); closeCart();
    $('orderTermsAccepted').checked = false;
    try {
      await Cloud.createOrder(order);
    } catch (error) {
      UI.toast('Pedido guardado localmente, pero no se pudo sincronizar', 'err');
    }
  } finally {
    if (!whatsappRedirected && whatsappPopup && !whatsappPopup.closed) whatsappPopup.close();
    checkoutButton.disabled = false;
    checkoutButton.innerHTML = originalLabel;
  }
});

$('closeWaModal').addEventListener('click', () => UI.mo($('waModal'), 0));
$('waModal').addEventListener('click', e => { if (e.target === $('waModal')) UI.mo($('waModal'), 0); });
$('closeQuoteFormBtn').addEventListener('click', () => UI.mo($('quoteFormModal'), 0));
$('cancelQuoteFormBtn').addEventListener('click', () => UI.mo($('quoteFormModal'), 0));
$('quoteFormModal').addEventListener('click', e => {
  if (e.target === $('quoteFormModal')) UI.mo($('quoteFormModal'), 0);
});
$('quoteForm').addEventListener('submit', submitQuote);
$('quoteImage').addEventListener('change', previewQuoteImage);
$('quoteLaserType').addEventListener('change', () => {
  const showOther = $('quoteLaserType').value === 'Otro';
  $('quoteLaserOtherLabel').hidden = !showOther;
  $('quoteLaserOther').disabled = !showOther;
  if (!showOther) $('quoteLaserOther').value = '';
});
$('closeCustomOrderBtn').addEventListener('click', () => CustomOrder.close());
$('cancelCustomOrderBtn').addEventListener('click', () => CustomOrder.close());
$('customOrderModal').addEventListener('click', e => {
  if (e.target === $('customOrderModal')) CustomOrder.close();
});
$('customOrderForm').addEventListener('submit', e => CustomOrder.submit(e));
$('orderReferences').addEventListener('change', e => {
  try {
    CustomOrder.validateFiles([...e.target.files]);
    CustomOrder.renderFiles([...e.target.files]);
    $('orderError').textContent = '';
  } catch (error) {
    e.target.value = '';
    $('orderFileList').innerHTML = '';
    $('orderError').textContent = error.message;
  }
});
$$('[data-quote-category]').forEach(b => {
  b.addEventListener('click', () => {
    closeMenu();
    requestQuote(b.dataset.quoteCategory);
  });
});
$('laserQuoteBtn').addEventListener('click', e => {
  e.preventDefault();
  e.stopPropagation();
  closeMenu();
  requestQuote('Grabados láser');
});
$('quoteContactBtn').addEventListener('click', () => {
  window.open($('waAppBtn').href, '_blank', 'noopener');
  UI.mo($('waModal'), 0);
});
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

$('clearRecentBtn')?.addEventListener('click', () => {
  Recent.clear();
  UI.toast('Historial limpiado');
});

const Theme = {
  init() {
    this.apply(localStorage.getItem('aem_theme') || (matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light'));
    D.themeBtn.addEventListener('click', () => this.toggle());
  },
  apply(t) {
    ROOT.setAttribute('data-theme', t);
    const iconClass = t === 'dark' ? 'fas fa-sun' : 'fas fa-moon';
    D.themeBtn.querySelector('i').className = iconClass;
    if (D.themeBtnM) {
      D.themeBtnM.querySelector('i').className = iconClass;
      D.themeBtnM.setAttribute('aria-label', t === 'dark' ? 'Cambiar a tema claro' : 'Cambiar a tema oscuro');
    }
    SiteSettings.apply(SiteSettings.data);
  },
  toggle() {
    const next = ROOT.getAttribute('data-theme') === 'dark' ? 'light' : 'dark';
    this.apply(next);
    localStorage.setItem('aem_theme', next);
    UI.toast(next === 'dark' ? 'Modo oscuro' : 'Modo claro');
  }
};

function switchAuthTab(tab) {
  $$('.auth-form').forEach(f => f.classList.toggle('active', f.dataset.form === tab));
  $('authTitle').textContent = tab === 'login' ? 'Iniciar sesión' : 'Crear cuenta';
  $('loginError').classList.remove('on');
  $('regError').classList.remove('on');
}

$$('[data-goto]').forEach(b => b.addEventListener('click', () => switchAuthTab(b.dataset.goto)));

$('loginForm').addEventListener('submit', async e => {
  e.preventDefault();
  const email = $('loginEmail').value;
  const pass = $('loginPassword').value;
  const btn = e.target.querySelector('button[type="submit"]');
  btn.disabled = true;
  const r = await Auth.login(email, pass);
  btn.disabled = false;
  if (r.ok) {
    UI.mo(D.loginM, 0);
    updateAdminUI();
    UI.toast(`¡Bienvenido, ${(St.profile?.display_name || 'usuario').split(' ')[0]}!`);
    GuidedTour.startIfNeeded();
  } else {
    $('loginError').textContent = r.error;
    $('loginError').classList.add('on');
  }
});

$('registerForm').addEventListener('submit', async e => {
  e.preventDefault();
  const name = $('regName').value.trim();
  const email = $('regEmail').value.trim();
  const pass = $('regPassword').value;
  const pass2 = $('regPassword2').value;
  if (pass !== pass2) {
    $('regError').textContent = 'Las contraseñas no coinciden';
    $('regError').classList.add('on'); return;
  }
  const btn = e.target.querySelector('button[type="submit"]');
  btn.disabled = true;
  const r = await Auth.register(name, email, pass);
  btn.disabled = false;
  if (r.ok) {
    UI.mo(D.loginM, 0); updateAdminUI();
    $('registerForm').reset();
    UI.toast(`¡Cuenta creada! ${name.split(' ')[0]}`);
    GuidedTour.startIfNeeded();
  } else if (r.pendingConfirmation) {
    $('registerForm').reset();
    UI.toast(r.message);
    switchAuthTab('login');
    $('loginEmail').value = email;
    $('loginError').textContent = 'Confirma tu correo antes de iniciar sesión';
    $('loginError').classList.add('on');
  } else {
    $('regError').textContent = r.error;
    $('regError').classList.add('on');
  }
});

$('openLoginBtn')?.addEventListener('click', () => {
  closeMenu();
  if (St.user) Profile.open();
  else { switchAuthTab('login'); UI.mo(D.loginM, 1); }
});
$('closeLoginBtn').addEventListener('click', () => UI.mo(D.loginM, 0));
D.loginM.addEventListener('click', e => { if (e.target === D.loginM) UI.mo(D.loginM, 0); });
$('openTermsFromRegister').addEventListener('click', event => {
  event.preventDefault();
  UI.mo($('termsModal'), 1);
});
$('openTermsFromCart').addEventListener('click', event => {
  event.preventDefault();
  UI.mo($('termsModal'), 1);
});
$('closeTermsBtn').addEventListener('click', () => UI.mo($('termsModal'), 0));
$('termsModal').addEventListener('click', event => {
  if (event.target === $('termsModal')) UI.mo($('termsModal'), 0);
});

const Recover = {
  data: { email: '' },
  passwordFormOpened: false,
  step(n) {
    $$('.rec').forEach(f => f.classList.toggle('active', f.id === 'recStep' + n));
    $('recTitle').textContent = ['Recuperar contraseña', 'Verificar código', 'Nueva contraseña'][n - 1];
    [1, 2, 3].forEach(i => $('recErr' + i)?.classList.remove('on'));
  },
  err(n, msg) { $('recErr' + n).textContent = msg; $('recErr' + n).classList.add('on'); },
  clearRecoveryUrl() {
    const url = new URL(window.location.href);
    ['recovery', 'error', 'error_code', 'error_description', 'type']
      .forEach(key => url.searchParams.delete(key));
    url.hash = '';
    window.history.replaceState(null, '', url);
  },
  openPasswordForm() {
    if (this.passwordFormOpened) return;
    this.passwordFormOpened = true;
    $('recStep3').reset();
    this.step(3);
    UI.mo(D.loginM, 0);
    UI.mo(D.recoverM, 1);
    this.clearRecoveryUrl();
    setTimeout(() => $('recNewPass').focus(), 300);
  },
  showExpiredLink() {
    this.passwordFormOpened = false;
    this.step(1);
    this.err(1, 'El enlace venció o ya fue utilizado. Solicita uno nuevo.');
    UI.mo(D.loginM, 0);
    UI.mo(D.recoverM, 1);
    this.clearRecoveryUrl();
  },
  async send(email, sourceStep = 1) {
    email = String(email || '').toLowerCase().trim();
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
      return this.err(sourceStep, 'Ingresa un correo electrónico válido.');
    }
    const button = $(sourceStep === 2 ? 'recResend' : 'recSendBtn');
    const originalLabel = button.innerHTML;
    button.disabled = true;
    button.innerHTML = '<i class="fas fa-spinner fa-spin"></i> Enviando código...';
    try {
      const result = await Auth.resetPassword(email);
      if (result.error) {
        this.err(sourceStep, result.error);
        return;
      }
      this.data.email = email;
      $('recSentEmail').textContent = email;
      $('recCode').value = '';
      this.step(2);
    } catch (error) {
      this.err(sourceStep, translateError(error.message));
    } finally {
      button.disabled = false;
      button.innerHTML = originalLabel;
    }
  },
  async verifyCode() {
    const token = $('recCode').value.trim();
    if (!/^\d{6}$/.test(token)) return this.err(2, 'Ingresa el código de 6 dígitos.');
    const button = $('recVerifyCodeBtn');
    const originalLabel = button.innerHTML;
    button.disabled = true;
    button.innerHTML = '<i class="fas fa-spinner fa-spin"></i> Verificando...';
    try {
      const result = await Auth.verifyRecoveryCode(this.data.email, token);
      if (result.error) {
        this.err(2, result.error);
        return;
      }
      this.openPasswordForm();
    } catch (error) {
      this.err(2, translateError(error.message));
    } finally {
      button.disabled = false;
      button.innerHTML = originalLabel;
    }
  },
  async updatePassword() {
    const password = $('recNewPass').value;
    const confirmation = $('recNewPass2').value;
    if (password.length < 6) return this.err(3, 'La contraseña debe tener al menos 6 caracteres.');
    if (password !== confirmation) return this.err(3, 'Las contraseñas no coinciden.');
    const button = $('recSavePasswordBtn');
    const originalLabel = button.innerHTML;
    button.disabled = true;
    button.innerHTML = '<i class="fas fa-spinner fa-spin"></i> Guardando...';
    try {
      const result = await Auth.updatePassword(password);
      if (result.error) {
        this.err(3, result.error);
        return;
      }
      this.passwordFormOpened = false;
      $('recStep3').reset();
      UI.mo(D.recoverM, 0);
      UI.toast('Contraseña actualizada correctamente.');
    } catch (error) {
      this.err(3, translateError(error.message));
    } finally {
      button.disabled = false;
      button.innerHTML = originalLabel;
    }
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
$('recStep2').addEventListener('submit', e => { e.preventDefault(); Recover.verifyCode(); });
$('recCode').addEventListener('input', () => {
  $('recCode').value = $('recCode').value.replace(/\D/g, '').slice(0, 6);
});
$('recResend').addEventListener('click', () => Recover.send(Recover.data.email, 2));
$('recChangeEmail').addEventListener('click', () => {
  $('recEmail').value = Recover.data.email;
  Recover.step(1);
});
$('recStep3').addEventListener('submit', e => {
  e.preventDefault();
  Recover.updatePassword();
});
$$('[data-password-toggle]').forEach(button => {
  button.addEventListener('click', () => {
    const input = $(button.dataset.passwordToggle);
    if (!input) return;
    const show = input.type === 'password';
    input.type = show ? 'text' : 'password';
    const label = show ? 'Ocultar contraseña' : 'Mostrar contraseña';
    button.setAttribute('aria-label', label);
    button.setAttribute('title', label);
    button.setAttribute('aria-pressed', String(show));
    button.querySelector('i').className = show ? 'fas fa-eye-slash' : 'fas fa-eye';
  });
});

const Profile = {
  open() {
    if (!St.user) { switchAuthTab('login'); UI.mo(D.loginM, 1); return; }

    const name = St.profile?.display_name || St.user.email.split('@')[0];
    const email = St.user.email;

    $('profileAvatar').textContent = (name || '?').charAt(0).toUpperCase();
    $('profileName').textContent = name;
    $('profileEmail').textContent = email;

    const orders = LS.get('aem_orders');
    const myOrders = orders.filter(o => !o.userEmail || o.userEmail === email);
    $('statOrders').textContent = myOrders.length;
    if (Cloud.on) {
      SB.from('orders')
        .select('id', { count: 'exact', head: true })
        .eq('user_id', St.user.id)
        .then(({ count, error }) => {
          if (!error && typeof count === 'number') $('statOrders').textContent = count;
        });
    }
    $('statCart').textContent = St.cart.reduce((sum, i) => sum + i.quantity, 0);
    $('statSince').textContent = St.user.created_at
      ? new Date(St.user.created_at).toLocaleDateString('es-VE', { month: 'short', year: '2-digit' })
      : '—';

    UI.mo($('profileModal'), 1);
  },
  close() { UI.mo($('profileModal'), 0); },

  edit() {
    if (!St.user) return;
    $('editName').value = St.profile?.display_name || '';
    UI.mo($('profileModal'), 0);
    setTimeout(() => UI.mo($('editProfileModal'), 1), 200);
  },

  async save(name) {
    name = name.trim();
    if (name.length < 2) { UI.toast('Nombre muy corto', 'err'); return; }
    if (!St.user) return;
    try {
      const { error } = await SB
        .from('profiles')
        .update({ display_name: name })
        .eq('id', St.user.id);
      if (error) throw error;
      St.profile.display_name = name;
      UI.mo($('editProfileModal'), 0);
      updateAdminUI();
      UI.toast('Nombre actualizado');
    } catch (e) {
      UI.toast(translateError(e.message), 'err');
    }
  },

  async orders() {
    UI.mo($('profileModal'), 0);
    const body = $('ordersBody');
    body.innerHTML = '<p class="orders-empty" role="status">Cargando tus pedidos y cotizaciones...</p>';
    setTimeout(() => UI.mo($('ordersModal'), 1), 200);
    const email = String(St.user?.email || '').trim().toLowerCase();
    let orders = LS.get('aem_orders').slice();
    if (email) {
      orders = orders.filter(o => !o.userEmail || String(o.userEmail).trim().toLowerCase() === email);
    }
    let remoteOrders = [];
    let loadError = '';
    if (Cloud.on && St.user) {
      try {
        const { data, error } = await SB
          .from('orders')
          .select('id,user_id,customer_name,phone,piece_type,measures,material,description,budget,status,base_amount,shipping,discount,total,admin_notes,reject_reason,reference_files,data,created_at')
          .eq('user_id', St.user.id)
          .order('created_at', { ascending: false });
        if (error) throw error;
        remoteOrders = (data || []).map(row => ({
          ...(row.data || {}),
          ...row,
          id: row.id,
          date: row.created_at || row.data?.date,
          userEmail: row.data?.userEmail || email
        }));
      } catch (error) {
        loadError = translateError(error.message);
        UI.toast(`No se pudieron sincronizar tus pedidos: ${loadError}`, 'err');
      }
    }
    const combined = new Map();
    orders.forEach(order => combined.set(String(order.id), order));
    remoteOrders.forEach(order => combined.set(String(order.id), order));
    orders = [...combined.values()].sort((first, second) =>
      (Date.parse(second.date || second.created_at || '') || 0)
      - (Date.parse(first.date || first.created_at || '') || 0)
    );
    const syncError = loadError
      ? `<p class="er" role="alert">No se pudieron sincronizar los pedidos en línea. ${esc(loadError)} Se muestran los pedidos guardados en este dispositivo.</p>`
      : '';
    if (!orders.length) {
      body.innerHTML = `${syncError}
        <div class="orders-empty">
          <i class="fas fa-receipt"></i>
          <h3>Aún no tienes pedidos ni cotizaciones</h3>
          <p style="margin:0;font-size:.85rem">Cuando realices una compra o solicitud, aparecerá aquí</p>
        </div>`;
    } else {
      body.innerHTML = `${syncError}${orders.map(o => {
        const date = new Date(o.date);
        const fecha = date.toLocaleDateString('es-VE', { day: '2-digit', month: 'short', year: 'numeric' });
        const items = (o.items || []).map(i =>
          `<div class="order-item"><span>${esc(cap(i.title))} × ${i.quantity}${i.isCombo && i.comboItems?.length
            ? `<small class="cart-combo-contents">Incluye: ${i.comboItems.map(item => `${esc(item.title)} × ${Number(item.quantity) || 1}`).join(', ')}</small>`
            : ''}</span><span>${fp(i.price * i.quantity)}</span></div>`
        ).join('');
        const customDetails = o.piece_type ? `
          <div class="order-item"><span>Pieza</span><span>${esc(o.piece_type)}</span></div>
          <div class="order-item"><span>Medidas</span><span>${esc(o.measures)}</span></div>
          ${o.admin_notes ? `<p style="font-size:.82rem;margin:.4rem 0 0">${esc(o.admin_notes)}</p>` : ''}
          ${o.reject_reason ? `<p style="font-size:.82rem;margin:.4rem 0 0;color:#c0392b">${esc(o.reject_reason)}</p>` : ''}
        ` : '';
        const status = { pendiente: 'Pendiente', pending: 'Pendiente', approved: 'Aprobado', rejected: 'Rechazado', completed: 'Completado' }[o.status] || o.status || 'Pendiente';
        const paymentStatus = o.paid || o.data?.paid ? 'Confirmado' : 'Pendiente';
        const itemTotal = (o.items || []).reduce((s, i) => s + i.price * i.quantity, 0);
        const tot = Number(o.total || 0) || itemTotal;
        return `<div class="order-card">
          <div class="order-card-header">
            <b>${o.piece_type ? 'Cotización' : 'Pedido'} #${String(o.id).slice(-6)}</b>
            <small>${fecha}</small>
          </div>
          ${items}
          ${customDetails}
          <div class="order-item"><span>Estado</span><span>${esc(status)}</span></div>
          <div class="order-item"><span>Pago</span><span>${paymentStatus}</span></div>
          <div class="order-total"><span>Total</span><strong>${fp(tot)}</strong></div>
        </div>`;
      }).join('')}`;
    }
  },

  logout() {
    UI.ask('¿Cerrar sesión?', async () => {
      await Auth.logout();
      UI.mo($('profileModal'), 0);
      updateAdminUI();
      updateUserButton();
      UI.toast('Sesión cerrada');
    });
  }
};

$('closeProfileBtn').addEventListener('click', () => Profile.close());
$('profileModal').addEventListener('click', e => { if (e.target === $('profileModal')) Profile.close(); });
$('editProfileBtn').addEventListener('click', () => Profile.edit());
$('logoutBtn').addEventListener('click', () => Profile.logout());
$('viewOrdersBtn').addEventListener('click', () => Profile.orders());

$('closeEditProfileBtn').addEventListener('click', () => UI.mo($('editProfileModal'), 0));
$('cancelEditProfileBtn').addEventListener('click', () => UI.mo($('editProfileModal'), 0));
$('editProfileModal').addEventListener('click', e => { if (e.target === $('editProfileModal')) UI.mo($('editProfileModal'), 0); });
$('editProfileForm').addEventListener('submit', e => {
  e.preventDefault();
  Profile.save($('editName').value);
});

$('closeOrdersBtn').addEventListener('click', () => UI.mo($('ordersModal'), 0));
$('ordersModal').addEventListener('click', e => { if (e.target === $('ordersModal')) UI.mo($('ordersModal'), 0); });

const openMenu  = () => { D.nav.classList.add('open'); D.navOv.classList.add('on'); D.nav.setAttribute('aria-hidden', 'false'); document.body.style.overflow = 'hidden'; };
const closeMenu = () => { D.nav.classList.remove('open'); D.navOv.classList.remove('on'); D.nav.setAttribute('aria-hidden', 'true'); document.body.style.overflow = ''; };

D.menu.addEventListener('click', openMenu);
$('themeBtnM')?.addEventListener('click', () => {
  closeMenu();
  Theme.toggle();
});
$('startTourBtnM')?.addEventListener('click', () => {
  closeMenu();
  setTimeout(() => GuidedTour.open(), 320);
});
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

$$('#nav a[data-category]').forEach(a => {
  a.addEventListener('click', () => {
    const category = a.dataset.category;
    St.cat = category;
    St.tag = null;
    $$('.f').forEach(button => button.classList.toggle('on', button.dataset.cat === category));
    render();
  });
});

document.addEventListener('keydown', e => {
  if (GuidedTour.active && e.key === 'Tab') {
    const skip = $('tourSkip');
    const next = $('tourNext');
    if (e.shiftKey && document.activeElement === skip) {
      e.preventDefault();
      next.focus();
    } else if (!e.shiftKey && document.activeElement === next) {
      e.preventDefault();
      skip.focus();
    }
  }
  if (e.key === 'Escape') {
    if (GuidedTour.active) {
      GuidedTour.finish();
      return;
    }
    if (ImageZoom.isOpen()) {
      ImageZoom.close();
      return;
    }
    closeCart(); closeMenu(); closeUserDrop();
    [D.modal, D.confirm, D.cropM, D.loginM, D.recoverM, D.detailM,
     $('waModal'), $('quoteFormModal'), $('customOrderModal'), $('profileModal'), $('editProfileModal'), $('ordersModal'),
     $('favModal'), $('reviewModal'), $('termsModal')]
      .forEach(m => UI.mo(m, 0));
  }
});

$('closeDetailModal').addEventListener('click', () => Detail.close());
D.detailM.addEventListener('click', e => { if (e.target === D.detailM) Detail.close(); });

if (document.readyState === 'loading') {
  document.addEventListener('DOMContentLoaded', init);
} else {
  init();
}

if ($('openAddComboBtn')) {
  $('openAddComboBtn').addEventListener('click', () => {
    if ($('openAddProductBtn')) $('openAddProductBtn').click();
  });
}

if ($('ordersBtnM')) {
  $('ordersBtnM').addEventListener('click', async () => {
    if (typeof Drawer !== 'undefined' && Drawer.close) Drawer.close();
    closeMenu();
    if (St.user) await Profile.orders();
    else { switchAuthTab('login'); UI.mo(D.loginM, 1); }
  });
}

})();