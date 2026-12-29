(() => {
  'use strict';

  const config = window.SUPABASE_CONFIG;
  const supabase = window.supabase;
  const $ = id => document.getElementById(id);
  const views = ['loadingView', 'loginView', 'deniedView', 'adminView'];
  let client;
  let products = [];
  let orders = [];
  let reviews = [];
  let users = [];
  let settings = {};
  let productImageItems = [];
  let productComboItems = [];
  let primaryProductImageId = '';
  let isSavingProduct = false;
  let isSavingOrderDecision = false;
  let heroMediaItems = [];
  let previewSelectMode = false;
  let orderChannel = null;
  const THEME_KEY = 'admin-theme';

  function ensureThemeToggle() {
    let toggle = $('themeToggle');
    if (toggle) return toggle;
    const actions = document.querySelector('.top-actions');
    if (!actions) return null;
    toggle = document.createElement('button');
    toggle.id = 'themeToggle';
    toggle.className = 'button secondary';
    toggle.type = 'button';
    actions.prepend(toggle);
    return toggle;
  }

  function applyTheme(theme) {
    const isDark = theme === 'dark';
    document.documentElement.dataset.theme = theme;
    document.querySelector('meta[name="theme-color"]')?.setAttribute('content', isDark ? '#17120e' : '#352217');
    const toggle = ensureThemeToggle();
    if (toggle) {
      toggle.textContent = isDark ? 'Modo claro' : 'Modo oscuro';
      toggle.setAttribute('aria-label', isDark ? 'Activar modo claro' : 'Activar modo oscuro');
    }
  }

  function initializeTheme() {
    ensureThemeToggle();
    const saved = window.localStorage.getItem(THEME_KEY);
    const theme = saved || (window.matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light');
    applyTheme(theme);
    ensureThemeToggle()?.addEventListener('click', () => {
      const next = document.documentElement.dataset.theme === 'dark' ? 'light' : 'dark';
      window.localStorage.setItem(THEME_KEY, next);
      applyTheme(next);
    });
  }

  const DEFAULT_SETTINGS = {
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
    heroBadge: 'Hecho a mano',
    heroTitle: 'Arte en <em>madera</em> para tu hogar',
    heroDescription: 'Piezas únicas elaboradas por Enrique Marcano con maderas nobles.',
    heroButtonText: 'Hacer cotización',
    heroImage: 'hero.jpg',
    heroMediaItems: [],
    heroInterval: 5,
    quoteEyebrow: 'Atención personalizada',
    quoteTitle: 'Cotización y grabados láser',
    quoteDescription: 'Cuéntanos qué necesitas y prepara tu solicitud.',
    quotePiecesTitle: 'Cotización de piezas',
    quotePiecesDescription: 'Solicita presupuesto para muebles y piezas personalizadas',
    quoteLaserTitle: 'Grabados láser',
    quoteLaserDescription: 'Personaliza nombres, fechas y diseños',
    catalogEyebrow: 'Colección',
    catalogTitle: 'Productos destacados',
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
    contentWidth: 1180,
    buttonRadius: 12,
    fontSerif: '"Libre Caslon Condensed","Playfair Display",Georgia,serif',
    fontSans: 'Inter,system-ui,Arial,sans-serif',
    sectionOrder: ['inicio', 'cotizaciones', 'productos', 'recientes', 'nosotros'],
    hiddenSections: [],
    topbarBg: '#faf7f2',
    topbarBgDark: '#111111',
    menuBg: '#ffffff',
    menuBgDark: '#241b15'
  };
  const SETTINGS_FIELDS = {
    siteLogoImage: 'logoImage', siteBrandName: 'brandName', siteBrandSubtitle: 'brandSubtitle',
    siteNavHomeLabel: 'navHomeLabel', siteNavProductsLabel: 'navProductsLabel',
    siteNavAboutLabel: 'navAboutLabel', siteNavQuoteLabel: 'navQuoteLabel', siteNavLaserLabel: 'navLaserLabel',
    siteTopbarBg: 'topbarBg', siteTopbarBgDark: 'topbarBgDark', siteMenuBg: 'menuBg', siteMenuBgDark: 'menuBgDark',
    sitePageTitle: 'pageTitle', siteMetaDescription: 'metaDescription', siteMetaKeywords: 'metaKeywords',
    siteHeroBadge: 'heroBadge', siteHeroTitle: 'heroTitle', siteHeroDescription: 'heroDescription',
    siteHeroButtonText: 'heroButtonText', siteHeroImage: 'heroImage', siteHeroInterval: 'heroInterval',
    siteQuoteEyebrow: 'quoteEyebrow', siteQuoteTitle: 'quoteTitle', siteQuoteDescription: 'quoteDescription',
    siteQuotePiecesTitle: 'quotePiecesTitle', siteQuotePiecesDescription: 'quotePiecesDescription',
    siteQuoteLaserTitle: 'quoteLaserTitle', siteQuoteLaserDescription: 'quoteLaserDescription',
    siteCatalogEyebrow: 'catalogEyebrow', siteCatalogTitle: 'catalogTitle', siteFeaturedThreshold: 'featuredOrderThreshold', siteFeaturedViewsThreshold: 'featuredViewsThreshold', siteNewDays: 'newDays',
    siteRecentEyebrow: 'recentEyebrow', siteRecentTitle: 'recentTitle',
    siteAboutEyebrow: 'aboutEyebrow', siteAboutTitle: 'aboutTitle', siteAboutDescription: 'aboutDescription',
    siteFooterDescription: 'footerDescription', siteFooterContactTitle: 'footerContactTitle',
    siteFooterCopyright: 'footerCopyright', siteTermsConditions: 'termsConditions', siteContactName: 'contactName',
    siteContactEmail: 'contactEmail',
    siteContactPhone: 'contactPhone', siteContactPhoneRaw: 'contactPhoneRaw',
    siteContactLocation: 'contactLocation', siteWhatsappNumber: 'whatsappNumber',
    siteInstagramUrl: 'instagramUrl', siteFacebookUrl: 'facebookUrl', siteTiktokUrl: 'tiktokUrl',
    siteThemePrimary: 'themePrimary', siteThemeDark: 'themeDark', siteThemeAccent: 'themeAccent',
    siteThemeBackground: 'themeBackground', siteThemeCard: 'themeCard',
    siteThemeDarkPrimary: 'themeDarkPrimary', siteThemeDarkText: 'themeDarkText',
    siteThemeDarkAccent: 'themeDarkAccent', siteThemeDarkBackground: 'themeDarkBackground',
    siteThemeDarkCard: 'themeDarkCard', siteContentWidth: 'contentWidth',
    siteButtonRadius: 'buttonRadius', siteFontSerif: 'fontSerif', siteFontSans: 'fontSans'
  };
  const CATEGORY_FIELDS = {
    mesa: 'siteCategoryMesa',
    silla: 'siteCategorySilla',
    decoracion: 'siteCategoryDecoracion',
    cocina: 'siteCategoryCocina',
    'grabados-laser': 'siteCategoryLaser'
  };
  const SECTION_LABELS = {
    inicio: 'Portada',
    cotizaciones: 'Cotizaciones',
    productos: 'Productos',
    recientes: 'Vistos recientemente',
    nosotros: 'Nosotros'
  };
  let sectionOrder = [...DEFAULT_SETTINGS.sectionOrder];

  const show = id => views.forEach(view => $(view).classList.toggle('hidden', view !== id));
  const escapeHtml = value => String(value ?? '').replace(/[&<>"']/g, char => ({
    '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'
  }[char]));
  const whatsappShareUrl = message => `https://wa.me/?text=${encodeURIComponent(message)}`;
  const openWhatsAppChat = (url, popup = null) => {
    const chatWindow = popup && !popup.closed ? popup : window.open('', '_blank');
    if (!chatWindow) return false;
    chatWindow.opener = null;
    chatWindow.location.href = url;
    return true;
  };
  const productData = row => ({ ...(row.data || {}), id: row.id });
  const translateError = message => {
    const text = String(message || '').toLowerCase();
    if (text.includes('failed to fetch') || text.includes('networkerror')) return 'No hay conexión con el servidor.';
    if (text.includes('jwt expired') || text.includes('session')) return 'Tu sesión expiró. Inicia sesión nuevamente.';
    if (text.includes('permission denied') || text.includes('forbidden') || text.includes('unauthorized')) return 'No tienes permisos para realizar esta acción.';
    if (text.includes('row-level security')) return 'No tienes permiso para guardar estos datos.';
    if (text.includes('invalid api key')) return 'La conexión con el servicio no está configurada.';
    if (text.includes('invalid login')) return 'La cuenta no está registrada o la contraseña es incorrecta.';
    return 'Ocurrió un error. Intenta nuevamente.';
  };

  function notify(message, error = false) {
    const notice = $('notice');
    notice.textContent = message;
    notice.className = `message${error ? ' error' : ''}`;
    clearTimeout(notify.timer);
    notify.timer = setTimeout(() => notice.classList.add('hidden'), 3500);
  }

  function confirmAction({ title, message, acceptLabel = 'Eliminar' }) {
    const dialog = $('confirmDialog');
    const cancelButton = $('confirmDialogCancel');
    const acceptButton = $('confirmDialogAccept');
    $('confirmDialogTitle').textContent = title;
    $('confirmDialogMessage').textContent = message;
    acceptButton.textContent = acceptLabel;

    return new Promise(resolve => {
      let settled = false;
      const cleanup = () => {
        cancelButton.removeEventListener('click', cancel);
        acceptButton.removeEventListener('click', accept);
        dialog.removeEventListener('cancel', onCancel);
        dialog.removeEventListener('click', onBackdrop);
      };
      const finish = confirmed => {
        if (settled) return;
        settled = true;
        cleanup();
        if (dialog.open) dialog.close();
        resolve(confirmed);
      };
      const cancel = () => finish(false);
      const accept = () => finish(true);
      const onCancel = event => {
        event.preventDefault();
        finish(false);
      };
      const onBackdrop = event => {
        if (event.target === dialog) finish(false);
      };

      cancelButton.addEventListener('click', cancel);
      acceptButton.addEventListener('click', accept);
      dialog.addEventListener('cancel', onCancel);
      dialog.addEventListener('click', onBackdrop);
      dialog.showModal();
      cancelButton.focus();
    });
  }

  function renderStats() {
    $('totalCount').textContent = products.length;
    $('availableCount').textContent = products.filter(product => product.available !== false).length;
    $('unavailableCount').textContent = products.filter(product => product.available === false).length;
    $('ordersCount').textContent = orders.length;
    $('reviewsCount').textContent = reviews.length;
    $('usersCount').textContent = users.length;
  }

  const formatDate = value => value
    ? new Date(value).toLocaleString('es-VE', { dateStyle: 'medium', timeStyle: 'short' })
    : 'Sin fecha';

  function getOrderLabel(order) {
    const isCustom = o => Boolean(o.piece_type || (o.data && o.data.piece_type));
    const custom = isCustom(order);
    const sameType = orders
      .filter(o => isCustom(o) === custom)
      .sort((a, b) => new Date(a.created_at || 0) - new Date(b.created_at || 0));
    const num = Math.max(1, sameType.findIndex(o => o.id === order.id) + 1);
    return `${custom ? 'Cotización' : 'Pedido'} #${num}`;
  }

  let activeOrderFilter = 'all';

  function renderOrders() {
    const filteredOrders = orders.filter(order => {
      const data = order.data || {};
      const custom = Boolean(order.piece_type || data.piece_type);
      const status = order.status || data.status || 'pending';
      const paid = Boolean(data.paid);
      const isArchived = Boolean(data.archived);
      if (activeOrderFilter === 'archived') return isArchived;
      if (isArchived) return false;
      if (activeOrderFilter === 'orders') return !custom;
      if (activeOrderFilter === 'quotes') return custom;
      if (activeOrderFilter === 'pending') return status === 'pending';
      return true;
    });
    $('adminOrders').innerHTML = filteredOrders.map(order => {
      const data = order.data || {};
      const custom = Boolean(order.piece_type || data.piece_type);
      const items = (data.items || []).map(item =>
        `<p>${escapeHtml(item.title)} × ${Number(item.quantity) || 1} · $${Number(item.price || 0).toLocaleString('en-US')}${item.isCombo && item.comboItems?.length
          ? `<small class="order-combo-contents">Incluye: ${item.comboItems.map(component => `${escapeHtml(component.title)} × ${Number(component.quantity) || 1}`).join(', ')}</small>`
          : ''}</p>`
      ).join('');
      const customTotal = Math.max(
        0,
        Number(order.base_amount ?? data.base_amount ?? 0)
        + Number(order.shipping ?? data.shipping ?? 0)
        - Number(order.discount ?? data.discount ?? 0)
      );
      const total = custom
        ? Number(order.total || data.total || customTotal)
        : (data.items || []).reduce((sum, item) => sum + Number(item.price || 0) * (Number(item.quantity) || 1), 0);
      const status = order.status || data.status || 'pending';
      const paid = Boolean(data.paid);
      const files = (order.reference_files && order.reference_files.length)
        ? order.reference_files
        : (data.reference_files && data.reference_files.length)
          ? data.reference_files
          : (data.items || []).filter(i => i.image).map(i => ({ url: i.image, name: i.title, type: 'image' }));
      const thumbs = files.slice(0, 3).map(file => {
        const url = escapeHtml(file.url || '');
        if (!url) return '';
        if (file.type === 'video') {
          return `<video src="${url}" muted preload="metadata"></video>`;
        }
        return `<img src="${url}" alt="${escapeHtml(file.name || 'Imagen del pedido')}">`;
      }).join('');
      const statusLabels = {
        pending: 'Pendiente',
        approved: 'Aprobado',
        rejected: 'Rechazado',
        completed: 'Completado'
      };
      const clientLabel = order.customer_name || data.customer_name || data.userEmail || 'Cliente';
      const contactLabel = order.phone || data.phone || data.social || '';
      const quoteAction = custom && total > 0
        ? status === 'approved'
          ? 'Confirmar precio'
          : status === 'completed'
            ? 'Confirmar pedido listo'
            : ''
        : '';
      return `<article class="data-row">
        <div>
          <h3>${escapeHtml(getOrderLabel(order))}</h3>
          <p>${escapeHtml(clientLabel)}${contactLabel ? ` · ${escapeHtml(contactLabel)}` : ''} · ${formatDate(order.created_at || data.date)}</p>
          ${custom ? `<p>${escapeHtml(order.piece_type || data.piece_type)} · ${escapeHtml(order.measures || data.measures || 'Sin medidas')}</p>` : ''}
          ${items}
          ${thumbs ? `<div class="order-thumb-row">${thumbs}</div>` : ''}
          <p><strong>${custom && total === 0 ? 'Cotización pendiente de monto' : `Total: $${total.toLocaleString('en-US')}`} · ${statusLabels[status] || status}</strong> <span class="paid-status ${paid ? 'is-paid' : ''}">${paid ? 'Pago confirmado' : 'Pago pendiente'}</span></p>
        </div>
        <div class="data-actions">
          <button class="button primary" data-review-order="${escapeHtml(order.id)}" type="button">${custom ? 'Revisar / Cotizar' : 'Ver / Cotizar'}</button>
          ${custom
            ? quoteAction ? `<button class="button secondary" data-confirm-order="${escapeHtml(order.id)}" type="button">${quoteAction}</button>` : ''
            : `<button class="button secondary" data-confirm-order="${escapeHtml(order.id)}" type="button">Confirmar al cliente</button>`}
          <select class="status-select" data-order-status="${escapeHtml(order.id)}" aria-label="${custom ? 'Estado de la cotización' : 'Estado del pedido'}">
            ${['pending', 'approved', 'rejected', 'completed'].map(value =>
              `<option value="${value}" ${status === value ? 'selected' : ''}>${statusLabels[value]}</option>`
            ).join('')}
          </select>
          <button class="button secondary" data-order-paid="${escapeHtml(order.id)}" type="button" aria-pressed="${paid}">${paid ? 'Desmarcar pago' : 'Marcar pagado'}</button>
        </div>
      </article>`;
    }).join('') || '<p class="empty">No hay pedidos registrados.</p>';
  }

  async function updateOrderPayment(orderId, button) {
    const order = orders.find(item => String(item.id) === String(orderId));
    if (!order) return;
    const paid = !Boolean(order.data?.paid);
    const data = { ...(order.data || {}), paid };
    button.disabled = true;
    let result;
    try {
      result = await client
        .from('orders')
        .update({ data })
        .eq('id', order.id)
        .select('id')
        .maybeSingle();
    } catch (error) {
      button.disabled = false;
      notify(`No se pudo actualizar el pago: ${translateError(error.message)}`, true);
      return;
    }
    if (result.error || !result.data) {
      button.disabled = false;
      const message = result.error
        ? translateError(result.error.message)
        : 'No se encontró el pedido o no tienes permisos para actualizarlo.';
      notify(`No se pudo actualizar el pago: ${message}`, true);
      return;
    }
    order.data = data;
    renderOrders();
    renderStats();
    notify(paid ? 'Pago marcado como confirmado.' : 'Pago marcado como pendiente.');
  }

  function updateOrderTotalPreview() {
    const base = Number($('orderBaseAmount').value) || 0;
    const shipping = Number($('orderShipping').value) || 0;
    const discount = Number($('orderDiscount').value) || 0;
    $('orderTotalPreview').value = `$${Math.max(0, base + shipping - discount).toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;
  }

  function openOrderDetail(id) {
    const order = orders.find(item => item.id === id);
    if (!order) return;
    const data = order.data || {};
    const files = (order.reference_files && order.reference_files.length)
      ? order.reference_files
      : (data.reference_files && data.reference_files.length)
        ? data.reference_files
        : (data.items || []).filter(item => item.image).map(item => ({ url: item.image, name: item.title, type: 'image' }));
    const refs = files.map(file => {
      const url = escapeHtml(file.url || '');
      if (file.type === 'video') {
        return `<div><video src="${url}" controls preload="metadata"></video><a href="${url}" target="_blank" rel="noopener">${escapeHtml(file.name || 'Video')}</a></div>`;
      }
      return `<div><img src="${url}" alt="${escapeHtml(file.name || 'Referencia')}"><a href="${url}" target="_blank" rel="noopener">${escapeHtml(file.name || 'Imagen')}</a></div>`;
    }).join('');

    const custom = Boolean(order.piece_type || data.piece_type);
    const items = data.items || [];
    const itemsTotal = items.reduce((sum, item) => sum + Number(item.price || 0) * (Number(item.quantity) || 1), 0);
    const clientName = order.customer_name || data.customer_name || data.userEmail || 'Cliente';
    const contact = order.phone || data.phone || data.social || data.userEmail || 'No indicado';

    $('orderDialogId').value = order.id;
    $('orderDialogTitle').textContent = getOrderLabel(order);
    if (custom) {
      $('orderDetailInfo').innerHTML = `
        <p><strong>Cliente:</strong> ${escapeHtml(clientName)}</p>
        <p><strong>Teléfono / Red social:</strong> ${escapeHtml(contact)}</p>
        <p><strong>Pieza:</strong> ${escapeHtml(order.piece_type || data.piece_type || 'Sin especificar')}</p>
        <p><strong>Medidas:</strong> ${escapeHtml(order.measures || data.measures || 'Sin medidas')}</p>
        <p><strong>Material:</strong> ${escapeHtml(order.material || data.material || 'Sin especificar')}</p>
        <p><strong>Descripción:</strong> ${escapeHtml(order.description || data.description || 'Sin descripción')}</p>
        <p><strong>Presupuesto aproximado:</strong> ${order.budget != null ? `$${Number(order.budget).toLocaleString('en-US')}` : 'No indicado'}</p>
        ${refs ? `<div class="order-reference-grid">${refs}</div>` : '<p>Sin archivos de referencia.</p>'}`;
      $('orderBaseAmount').value = Number(order.base_amount || 0);
    } else {
      const itemsHtml = items.map(item =>
        `<p>• ${escapeHtml(item.title)} × ${Number(item.quantity) || 1} — $${(Number(item.price || 0) * (Number(item.quantity) || 1)).toLocaleString('en-US')}</p>`
      ).join('') || '<p>Sin productos.</p>';
      $('orderDetailInfo').innerHTML = `
        <p><strong>Cliente:</strong> ${escapeHtml(clientName)}</p>
        <p><strong>Teléfono / Red social:</strong> ${escapeHtml(contact)}</p>
        <p><strong>Productos del pedido:</strong></p>
        ${itemsHtml}
        <p><strong>Total establecido:</strong> $${itemsTotal.toLocaleString('en-US')}</p>
        ${refs ? `<div class="order-reference-grid">${refs}</div>` : ''}`;
      $('orderBaseAmount').value = Number(order.base_amount || itemsTotal || 0);
    }
    $('orderShipping').value = Number(order.shipping || 0);
    $('orderDiscount').value = Number(order.discount || 0);
    $('orderAdminNotes').value = order.admin_notes || '';
    $('orderRejectReason').value = order.reject_reason || '';
    const status = order.status || data.status || 'pending';
    $('approveOrderBtn').textContent = custom ? 'Aceptar cotización' : 'Aceptar pedido';
    $('rejectOrderBtn').textContent = custom ? 'Rechazar cotización' : 'Rechazar pedido';
    $('completeOrderBtn').textContent = custom ? 'Marcar cotización completada' : 'Marcar completado';
    $('approveOrderBtn').hidden = status !== 'pending';
    $('rejectOrderBtn').hidden = status !== 'pending';
    $('completeOrderBtn').hidden = status !== 'approved';
    $('orderDecisionError').classList.add('hidden');
    $('orderDecisionStatus').classList.add('hidden');
    $('orderDecisionStatus').textContent = '';
    const mergeWrap = $('mergeTargetWrap');
    const mergeSelect = $('mergeTargetOrderId');
    if (mergeWrap && mergeSelect) {
      const canMerge = custom && status === 'pending';
      mergeWrap.hidden = !canMerge;
      mergeSelect.innerHTML = '<option value="">Mantener como cotización independiente</option>';
      if (canMerge) {
        const clientId = order.user_id || data.user_id || '';
        const unpaidOrders = orders.filter(item => {
          const itemData = item.data || {};
          const itemIsCustom = Boolean(item.piece_type || itemData.piece_type);
          const itemStatus = item.status || itemData.status || 'pending';
          const sameClient = (clientId && (item.user_id === clientId || itemData.user_id === clientId))
            || (order.customer_name && item.customer_name === order.customer_name);
          return item.id !== order.id && !itemIsCustom && itemStatus === 'pending' && !itemData.archived && sameClient;
        });
        unpaidOrders.forEach(item => {
          const opt = document.createElement('option');
          opt.value = item.id;
          opt.textContent = `${getOrderLabel(item)} · ${item.customer_name || item.data?.userEmail || 'Cliente'}`;
          mergeSelect.appendChild(opt);
        });
      }
    }
    updateOrderTotalPreview();
    $('orderDetailDialog').showModal();
  }

  function openOrderWhatsApp(order, approved, popup = null) {
    const total = Number(order.total || 0);
    const files = order.reference_files || (order.data && order.data.reference_files) || [];
    const refs = files.length
      ? `\n\nReferencias:\n${files.map(file => `• ${file.url}`).join('\n')}`
      : '';
    const message = approved
      ? `Hola ${order.customer_name || ''}, tu pedido #${String(order.id).slice(-8)} fue aprobado.\n\nTotal a pagar: $${total.toLocaleString('en-US')}${order.admin_notes ? `\nNotas: ${order.admin_notes}` : ''}${refs}`
      : `Hola ${order.customer_name || ''}, tu pedido #${String(order.id).slice(-8)} fue rechazado.${order.reject_reason ? `\nMotivo: ${order.reject_reason}` : ''}${refs}`;
    const opened = openWhatsAppChat(whatsappShareUrl(message), popup);
    if (!opened) notify('El navegador bloqueó WhatsApp. Permite ventanas emergentes e inténtalo de nuevo.', true);
    return opened;
  }

  async function confirmOrderToClient(id, popup = null) {
    const order = orders.find(item => item.id === id);
    if (!order) return;
    const data = order.data || {};
    const isQuote = Boolean(order.piece_type || data.piece_type);
    if (isQuote) {
      const base = Number(order.base_amount ?? data.base_amount ?? 0);
      const shipping = Number(order.shipping ?? data.shipping ?? 0);
      const discount = Number(order.discount ?? data.discount ?? 0);
      const calculatedTotal = Math.max(0, base + shipping - discount);
      const total = Number(order.total || data.total || calculatedTotal);
      if (total <= 0) {
        notify('Asigna un monto a la cotización antes de confirmar al cliente.', true);
        return;
      }

      const customer = order.customer_name || data.customer_name || data.userEmail || 'Cliente';
      const quoteNumber = getOrderLabel(order).toLowerCase();
      const readyForPickup = (order.status || data.status) === 'completed';
      const pickupLocation = String(settings.contactLocation || '').trim() || DEFAULT_SETTINGS.contactLocation;
      const quoteMessage = readyForPickup
        ? [
            `Hola ${customer}, el pedido asociado a tu ${quoteNumber} está listo para retirar.`,
            `Pieza: ${order.piece_type || data.piece_type || 'Personalizada'}`,
            `Lugar de retiro: ${pickupLocation}`,
            `Total acordado: $${total.toLocaleString('en-US')}`,
            'Responde a este mensaje para coordinar el día y la hora del retiro.'
          ].join('\n\n')
        : [
            `Hola ${customer}, el precio de tu ${quoteNumber} está listo:`,
            `Pieza: ${order.piece_type || data.piece_type || 'Personalizada'}`,
            order.measures || data.measures ? `Medidas: ${order.measures || data.measures}` : '',
            order.material || data.material ? `Material: ${order.material || data.material}` : '',
            order.description || data.description ? `Descripción: ${order.description || data.description}` : '',
            '',
            `Monto base: $${base.toLocaleString('en-US')}`,
            shipping ? `Envío: $${shipping.toLocaleString('en-US')}` : '',
            discount ? `Descuento: -$${discount.toLocaleString('en-US')}` : '',
            `Total cotizado: $${total.toLocaleString('en-US')}`,
            order.admin_notes || data.admin_notes ? `Notas: ${order.admin_notes || data.admin_notes}` : '',
            '',
            'Si acepta el precio, responda a este mensaje para coordinar el pedido.'
          ].filter(Boolean).join('\n');
      const opened = openWhatsAppChat(whatsappShareUrl(quoteMessage), popup);
      if (!opened) {
        if (popup && !popup.closed) popup.close();
        notify('El navegador bloqueó WhatsApp. Permite ventanas emergentes e inténtalo de nuevo.', true);
      }
      return;
    }

    const items = data.items || [];
    const rows = items.map(item => {
      const product = products.find(value => String(value.id) === String(item.id)) || item;
      const dimensions = [product.length, product.width, product.height]
        .some(value => value != null && value !== '')
        ? product.category === 'grabados-laser'
          ? `Medidas: Largo ${product.length ?? '-'} ${product.unit || 'cm'} · Ancho ${product.width ?? '-'} ${product.unit || 'cm'} · Cantidad: ${product.quantity ?? '-'}`
          : `Medidas: Largo ${product.length ?? '-'} ${product.unit || 'cm'} · Ancho ${product.width ?? '-'} ${product.unit || 'cm'} · Alto ${product.height ?? '-'} ${product.unit || 'cm'}`
        : product.measures ? `Medidas: ${product.measures}` : '';
      const details = [
        product.category ? `Categoría: ${String(product.category).charAt(0).toUpperCase()}${String(product.category).slice(1)}` : '',
        product.material ? `Material: ${product.material}` : '',
        dimensions,
        product.description ? `Detalles: ${product.description}` : ''
      ].filter(Boolean).join('\n');
      const quantity = Number(item.quantity) || 1;
      const price = Number(item.price) || 0;
      return `• ${item.title}\n${details ? `${details}\n` : ''}Precio unitario: $${price.toLocaleString('en-US')}\nCantidad: ${quantity}\nSubtotal: $${(price * quantity).toLocaleString('en-US')}`;
    }).join('\n\n');
    const total = items.reduce((sum, item) =>
      sum + (Number(item.price) || 0) * (Number(item.quantity) || 1), 0);
    const message = `NOTA DE ENTREGA\n\n${rows}\n\nTOTAL A PAGAR: $${total.toLocaleString('en-US')}\n\nCliente: ${order.customer_name || data.userEmail || 'Cliente'}\n\nEntrega en El Manglillo, Península de Macanao\n\nhttps://arte-en-madera.vercel.app/creaciones%20marcano/index.html`;

    const waUrl = whatsappShareUrl(message);
    if (!openWhatsAppChat(waUrl)) notify('El navegador bloqueó WhatsApp. Permite ventanas emergentes e inténtalo de nuevo.', true);
  }

  function setOrderDecisionBusy(saving) {
    isSavingOrderDecision = saving;
    $('orderDecisionForm').querySelectorAll('input, textarea, select, button').forEach(control => {
      control.disabled = saving;
    });
    $('orderDecisionForm').setAttribute('aria-busy', String(saving));
    $('orderDecisionStatus').textContent = saving ? 'Guardando el estado…' : '';
    $('orderDecisionStatus').classList.toggle('hidden', !saving);
  }

  async function saveOrderDecision(status, popup = null) {
    if (isSavingOrderDecision) {
      if (popup && !popup.closed) popup.close();
      return;
    }
    const id = $('orderDialogId').value;
    const order = orders.find(item => item.id === id);
    if (!order) {
      if (popup && !popup.closed) popup.close();
      $('orderDecisionError').textContent = 'No se encontró este pedido o cotización. Cierra el detalle y actualiza la lista.';
      $('orderDecisionError').classList.remove('hidden');
      return;
    }
    const isQuote = Boolean(order.piece_type || order.data?.piece_type);
    const baseAmount = Number($('orderBaseAmount').value) || 0;
    const shipping = Number($('orderShipping').value) || 0;
    const discount = Number($('orderDiscount').value) || 0;
    const adminNotes = $('orderAdminNotes').value.trim();
    const rejectReason = $('orderRejectReason').value.trim();
    if (status === 'approved' && baseAmount < 0) {
      if (popup && !popup.closed) popup.close();
      $('orderDecisionError').textContent = 'El monto base no puede ser negativo.';
      $('orderDecisionError').classList.remove('hidden');
      return;
    }
    const total = Math.max(0, baseAmount + shipping - discount);
    if (isQuote && status === 'approved' && total <= 0) {
      if (popup && !popup.closed) popup.close();
      $('orderDecisionError').textContent = 'Indica un monto total mayor que cero antes de aceptar la cotización.';
      $('orderDecisionError').classList.remove('hidden');
      $('orderBaseAmount').focus();
      return;
    }
    const mergeTargetId = isQuote && status === 'approved' && $('mergeTargetOrderId')
      ? $('mergeTargetOrderId').value
      : '';
    const values = status === 'approved'
      ? { status, base_amount: baseAmount, shipping, discount, total, admin_notes: adminNotes, reject_reason: '', ...(mergeTargetId ? { mergedIntoOrderId: mergeTargetId } : {}) }
      : status === 'rejected'
        ? { status, base_amount: 0, shipping: 0, discount: 0, total: 0, admin_notes: adminNotes, reject_reason: rejectReason }
        : { status, admin_notes: adminNotes };
    const data = { ...(order.data || {}), ...values };
    if (mergeTargetId) {
      const targetOrder = orders.find(item => item.id === mergeTargetId);
      if (targetOrder) {
        const targetData = { ...(targetOrder.data || {}) };
        const targetItems = Array.isArray(targetData.items) ? [...targetData.items] : [];
        targetItems.push({
          title: `${getOrderLabel(order)}: ${order.piece_type || data.piece_type || 'Cotización'}`,
          price: total,
          quantity: 1,
          isQuote: true,
          quoteId: order.id
        });
        targetData.items = targetItems;
        const newTargetTotal = targetItems.reduce((sum, it) => sum + (Number(it.price) || 0) * (Number(it.quantity) || 1), 0);
        targetData.total = newTargetTotal;
        const { error: mergeErr } = await client
          .from('orders')
          .update({ total: newTargetTotal, data: targetData })
          .eq('id', targetOrder.id);
        if (mergeErr) {
          if (popup && !popup.closed) popup.close();
          $('orderDecisionError').textContent = `No se pudo vincular al pedido: ${translateError(mergeErr.message)}`;
          $('orderDecisionError').classList.remove('hidden');
          return;
        }
        targetOrder.total = newTargetTotal;
        targetOrder.data = targetData;
      }
    }
    $('orderDecisionError').classList.add('hidden');
    setOrderDecisionBusy(true);
    let updatedOrder;
    try {
      const updateQuery = client
        .from('orders')
        .update({ ...values, data })
        .eq('id', id);
      const guardedQuery = order.status === null || order.status === undefined
        ? updateQuery.is('status', null)
        : updateQuery.eq('status', order.status);
      const { data: result, error } = await guardedQuery.select('*').maybeSingle();
      if (error) throw error;
      updatedOrder = result;
    } catch (error) {
      setOrderDecisionBusy(false);
      if (popup && !popup.closed) popup.close();
      const message = error && typeof error.message === 'string' ? error.message : String(error);
      const recordLabel = isQuote ? 'la cotización' : 'el pedido';
      const actionLabel = status === 'approved'
        ? (isQuote ? `aceptar ${recordLabel}` : `aprobar ${recordLabel}`)
        : status === 'rejected'
          ? `rechazar ${recordLabel}`
          : `completar ${recordLabel}`;
      $('orderDecisionError').textContent = `No se pudo ${actionLabel}: ${translateError(message)}`;
      $('orderDecisionError').classList.remove('hidden');
      return;
    }
    setOrderDecisionBusy(false);
    if (!updatedOrder) {
      if (popup && !popup.closed) popup.close();
      $('orderDetailDialog').close();
      notify('El pedido o la cotización cambió de estado en otra sesión. Se actualizará la lista.', true);
      loadDashboardData().catch(error => notify(`No se pudo actualizar la lista: ${translateError(error.message)}`, true));
      return;
    }
    Object.assign(order, updatedOrder);
    renderOrders();
    renderStats();
    $('orderDetailDialog').close();
    const messages = {
      approved: isQuote ? 'Cotización aprobada.' : 'Pedido aprobado.',
      rejected: isQuote ? 'Cotización rechazada.' : 'Pedido rechazado.',
      completed: isQuote ? 'Cotización completada.' : 'Pedido completado.'
    };
    notify(messages[status]);
    if (status === 'approved' && isQuote) confirmOrderToClient(order.id, popup);
    else if (status === 'approved' || status === 'rejected') openOrderWhatsApp(order, status === 'approved', popup);
    else if (popup && !popup.closed) popup.close();
  }

  function renderReviews() {
    $('adminReviews').innerHTML = reviews.map(review => {
      const data = review.data || {};
      const product = products.find(item => item.id === review.product_id);
      return `<article class="data-row">
        <div>
          <h3>${escapeHtml(data.name || 'Cliente')} · ${Array.from({ length: Number(data.stars) || 0 }, () => '<svg class="review-star" viewBox="0 0 24 24" aria-hidden="true"><path d="m12 2.7 2.8 5.7 6.3.9-4.6 4.5 1.1 6.3-5.6-3-5.6 3 1.1-6.3-4.6-4.5 6.3-.9L12 2.7Z"/></svg>').join('')}</h3>
          <p>${escapeHtml(product?.title || review.product_id)} · ${formatDate(review.created_at || data.date)}</p>
          <p>${escapeHtml(data.text || '')}</p>
        </div>
        <div class="data-actions">
          <button class="small-button danger" data-delete-review="${escapeHtml(review.id)}" type="button">Eliminar</button>
        </div>
      </article>`;
    }).join('') || '<p class="empty">No hay reseñas registradas.</p>';
  }

  function renderUsers() {
    $('adminUsers').innerHTML = users.map(user => `<article class="data-row">
      <div>
        <h3>${escapeHtml(user.display_name || 'Sin nombre')}</h3>
        <p>${escapeHtml(user.email || 'Correo no disponible')} · Registrado: ${formatDate(user.created_at)}</p>
      </div>
      <div class="data-actions">
        <select class="role-select" data-user-role="${escapeHtml(user.id)}" aria-label="Rol del usuario">
          <option value="client" ${user.role === 'client' ? 'selected' : ''}>Cliente</option>
          <option value="root" ${user.role === 'root' ? 'selected' : ''}>Administrador</option>
        </select>
      </div>
    </article>`).join('') || '<p class="empty">No hay usuarios registrados.</p>';
  }

  function fillSettings(data = {}) {
    settings = {
      ...DEFAULT_SETTINGS,
      ...data,
      categoryLabels: { ...DEFAULT_SETTINGS.categoryLabels, ...data.categoryLabels }
    };
    Object.entries(SETTINGS_FIELDS).forEach(([id, key]) => { $(id).value = settings[key] ?? ''; });
    heroMediaItems = Array.isArray(data.heroMediaItems) && data.heroMediaItems.length
      ? data.heroMediaItems.filter(item => typeof item === 'string' && item.trim())
      : [String(data.heroImage || settings.heroImage || '').trim()].filter(Boolean);
    renderHeroMediaItems();
    Object.entries(CATEGORY_FIELDS).forEach(([category, id]) => {
      $(id).value = settings.categoryLabels[category] || DEFAULT_SETTINGS.categoryLabels[category];
    });
    sectionOrder = Array.isArray(settings.sectionOrder)
      ? [...settings.sectionOrder.filter(id => SECTION_LABELS[id]), ...Object.keys(SECTION_LABELS).filter(id => !settings.sectionOrder.includes(id))]
      : [...DEFAULT_SETTINGS.sectionOrder];
    settings.hiddenSections = Array.isArray(settings.hiddenSections)
      ? settings.hiddenSections.filter(id => SECTION_LABELS[id])
      : [];
    renderSectionSettings(settings.hiddenSections);
    updateRangeLabels();
    sendPreviewSettings();
  }

  function collectSettings() {
    const data = Object.fromEntries(Object.entries(SETTINGS_FIELDS).map(([id, key]) => {
      const field = $(id);
      return [key, field.type === 'range' || field.type === 'number' ? Number(field.value) : field.value.trim()];
    }));
    data.heroMediaItems = [...heroMediaItems];
    data.heroImage = heroMediaItems[0] || '';
    data.categoryLabels = Object.fromEntries(Object.entries(CATEGORY_FIELDS).map(([category, id]) => [category, $(id).value.trim()]));
    data.sectionOrder = [...$('siteSectionOrder').querySelectorAll('[data-section-id]')].map(item => item.dataset.sectionId);
    data.hiddenSections = [...$('siteSectionOrder').querySelectorAll('[data-section-visible]:not(:checked)')]
      .map(input => input.value);
    return data;
  }

  function renderSectionSettings(hiddenSections = []) {
    const hidden = new Set(hiddenSections);
    $('siteSectionOrder').innerHTML = sectionOrder.map((id, index) => `<li data-section-id="${id}">
      <label><input type="checkbox" data-section-visible value="${id}" ${hidden.has(id) ? '' : 'checked'}> ${SECTION_LABELS[id]}</label>
      <div>
        <button class="small-button" type="button" data-section-move="up" aria-label="Mover ${SECTION_LABELS[id]} arriba" ${index === 0 ? 'disabled' : ''}>↑</button>
        <button class="small-button" type="button" data-section-move="down" aria-label="Mover ${SECTION_LABELS[id]} abajo" ${index === sectionOrder.length - 1 ? 'disabled' : ''}>↓</button>
      </div>
    </li>`).join('');
  }

  function renderHeroMediaItems() {
    $('siteHeroImage').value = heroMediaItems[0] || '';
    $('siteHeroMediaList').innerHTML = heroMediaItems.map((url, index) => {
      const label = String(url).split(/[?#]/)[0].split('/').pop() || url;
      return `<li>
        <div class="hero-media-info"><strong>Medio ${index + 1}</strong><small>${escapeHtml(label)}</small></div>
        <div class="hero-media-actions">
          <button class="small-button" type="button" data-hero-media-action="up" data-hero-media-index="${index}" aria-label="Mover medio ${index + 1} arriba" ${index === 0 ? 'disabled' : ''}>↑</button>
          <button class="small-button" type="button" data-hero-media-action="down" data-hero-media-index="${index}" aria-label="Mover medio ${index + 1} abajo" ${index === heroMediaItems.length - 1 ? 'disabled' : ''}>↓</button>
          <button class="small-button danger" type="button" data-hero-media-action="remove" data-hero-media-index="${index}" aria-label="Quitar medio ${index + 1}" ${heroMediaItems.length === 1 ? 'disabled' : ''}>Quitar</button>
        </div>
      </li>`;
    }).join('') || '<li class="empty">Agrega al menos una imagen o video.</li>';
  }

  function updateRangeLabels() {
    $('contentWidthValue').textContent = `${$('siteContentWidth').value} px`;
    $('buttonRadiusValue').textContent = `${$('siteButtonRadius').value} px`;
  }

  function sendPreviewSettings() {
    const frame = $('sitePreview');
    if (!frame?.contentWindow) return;
    frame.contentWindow.postMessage({
      type: 'aem:admin-preview',
      settings: collectSettings(),
      selectMode: previewSelectMode
    }, '*');
    $('previewStatus').textContent = 'Vista previa conectada. Los cambios se reflejan al instante.';
  }

  function focusSetting(setting) {
    let fieldId = Object.entries(SETTINGS_FIELDS).find(([, key]) => key === setting)?.[0];
    if (!fieldId && setting.startsWith('category.')) fieldId = CATEGORY_FIELDS[setting.slice('category.'.length)];
    const field = fieldId && $(fieldId);
    if (!field) return;
    document.querySelector('[data-tab="content"]').click();
    field.scrollIntoView({ behavior: 'smooth', block: 'center' });
    field.focus({ preventScroll: true });
    $('previewStatus').textContent = `Editando: ${field.closest('label')?.firstChild.textContent.trim() || 'elemento seleccionado'}.`;
  }

  async function loadDashboardData() {
    const [settingsResult, ordersResult, reviewsResult, usersResult] = await Promise.all([
      client.from('site_settings').select('data').eq('key', 'main').maybeSingle(),
      client.from('orders').select('*').order('created_at', { ascending: false }),
      client.from('reviews').select('id,product_id,user_id,data,created_at').order('created_at', { ascending: false }),
      client.from('profiles').select('id,email,display_name,role,created_at').order('created_at', { ascending: false })
    ]);
    const firstError = [settingsResult, ordersResult, reviewsResult, usersResult].find(result => result.error)?.error;
    if (firstError) throw firstError;
    fillSettings(settingsResult.data?.data || {});
    orders = ordersResult.data || [];
    reviews = reviewsResult.data || [];
    users = usersResult.data || [];
    renderOrders();
    renderReviews();
    renderUsers();
    renderStats();
  }

  async function refreshOrders() {
    const button = $('refreshOrdersBtn');
    const label = button.querySelector('span');
    button.disabled = true;
    button.setAttribute('aria-busy', 'true');
    label.textContent = 'Actualizando...';
    try {
      const { data, error } = await client
        .from('orders')
        .select('*')
        .order('created_at', { ascending: false });
      if (error) throw error;
      orders = data || [];
      renderOrders();
      renderStats();
      notify('Pedidos y cotizaciones actualizados.');
    } catch (error) {
      notify(`No se pudieron recargar los pedidos: ${translateError(error.message)}`, true);
    } finally {
      button.disabled = false;
      button.removeAttribute('aria-busy');
      label.textContent = 'Recargar pedidos';
    }
  }

  function renderProducts() {
    const query = $('search').value.trim().toLowerCase();
    const filter = $('availabilityFilter').value;
    const visible = products.filter(product => {
      const matchesText = `${product.title || ''} ${product.category || ''}`.toLowerCase().includes(query);
      const matchesAvailability = filter === 'all'
        || (filter === 'available' && product.available !== false)
        || (filter === 'unavailable' && product.available === false);
      return matchesText && matchesAvailability;
    });
    $('emptyState').classList.toggle('hidden', visible.length > 0);
    const renderProductRow = product => {
      const image = escapeHtml(product.image || product.images?.[0] || '');
      const state = product.available === false ? 'Agotado' : 'Disponible';
      const comboBadge = product.isCombo ? '<span class="badge">Combo</span>' : '';
      return `<article class="product-row">
        <img src="${image}" alt="" onerror="this.style.visibility='hidden'">
        <div><h3>${escapeHtml(product.title || 'Sin nombre')}${comboBadge}<span class="badge ${product.available === false ? 'off' : ''}">${state}</span></h3>
        <p class="product-meta">${escapeHtml(product.category || 'Sin categoría')} · $${Number(product.price || 0).toLocaleString('en-US')}</p></div>
        <div class="row-actions"><button class="small-button" data-edit="${escapeHtml(product.id)}" type="button">Editar</button>
        <button class="small-button danger" data-delete="${escapeHtml(product.id)}" type="button">Eliminar</button></div>
      </article>`;
    };
    $('products').innerHTML = visible.map(renderProductRow).join('');
    if ($('adminCombos')) {
      const combos = products.filter(product => Boolean(product.isCombo || product.category === 'combos'));
      $('adminCombos').innerHTML = combos.length
        ? combos.map(renderProductRow).join('')
        : '<p class="empty">Aún no hay combos creados.</p>';
    }
  }

  async function loadProducts() {
    const { data, error } = await client.from('products').select('id,data').order('created_at', { ascending: false });
    if (error) throw error;
    products = (data || []).map(productData);
    renderStats();
    renderProducts();
  }

  function clearProductImageItems() {
    productImageItems.forEach(item => {
      if (item.previewUrl) URL.revokeObjectURL(item.previewUrl);
    });
    productImageItems = [];
    primaryProductImageId = '';
  }

  function renderProductImagePreview() {
    $('imageUploadProgress').value = 0;
    $('imageUploadProgress').classList.add('hidden');
    const imageUrl = $('image').value.trim();
    const manualImage = imageUrl && !primaryProductImageId && !productImageItems.some(item => item.url === imageUrl)
      ? [{ id: 'manual-url', url: imageUrl, name: 'Imagen desde URL', manual: true }]
      : [];
    const items = [...manualImage, ...productImageItems];

    $('imagePreview').innerHTML = items.map(item => {
      const isPrimary = item.manual || item.id === primaryProductImageId || (!primaryProductImageId && item.url === imageUrl);
      const preview = item.previewUrl || item.url;
      return `
        <article class="image-preview-card">
          <div class="image-preview-media">
            ${preview ? `<img src="${escapeHtml(preview)}" alt="${escapeHtml(item.name)}">` : '<span class="image-preview-fallback">Vista previa no disponible</span>'}
          </div>
          <div class="image-preview-meta">
            <small title="${escapeHtml(item.name)}">${escapeHtml(item.name)}</small>
            <span class="image-preview-badge">${isPrimary ? 'Portada' : item.file ? 'Nueva' : 'Guardada'}</span>
          </div>
          <div class="image-preview-actions">
            ${!isPrimary ? `<button type="button" class="small-button" data-primary-product-image="${escapeHtml(item.id)}">Usar de portada</button>` : ''}
            ${item.file ? `<button type="button" class="small-button danger" data-remove-product-image="${escapeHtml(item.id)}" aria-label="Quitar ${escapeHtml(item.name)}">Quitar</button>` : ''}
          </div>
        </article>`;
    }).join('');

    $('imagePreviewCount').textContent = items.length
      ? `${items.length} ${items.length === 1 ? 'imagen lista' : 'imágenes listas'} para el producto.`
      : 'Aún no hay imágenes seleccionadas.';
    const newImages = productImageItems.filter(item => item.file).length;
    $('imageUploadStatus').textContent = newImages
      ? `${newImages} ${newImages === 1 ? 'imagen nueva pendiente' : 'imágenes nuevas pendientes'}; se subirán al guardar el producto.`
      : imageUrl && !productImageItems.some(item => item.url === imageUrl)
        ? 'La imagen de portada por URL se guardará con el producto.'
      : items.length
        ? 'Las imágenes existentes se conservarán al guardar.'
        : 'Las imágenes nuevas se subirán al guardar el producto.';
  }

  function addProductImageFiles(files) {
    if (isSavingProduct) return;
    const invalidFiles = [];
    Array.from(files).forEach(file => {
      if (!file.type.startsWith('image/') || file.size > 10 * 1024 * 1024) {
        invalidFiles.push(file.name);
        return;
      }
      productImageItems.push({
        id: `product-image-${Date.now()}-${Math.random().toString(36).slice(2)}`,
        file,
        url: '',
        previewUrl: URL.createObjectURL(file),
        name: file.name
      });
    });

    if (!primaryProductImageId && !$('image').value.trim()) {
      const firstNewImage = productImageItems.find(item => item.file);
      if (firstNewImage) primaryProductImageId = firstNewImage.id;
    }

    if (invalidFiles.length) {
      $('formError').textContent = `No se pudieron agregar: ${invalidFiles.join(', ')}. Usa imágenes válidas de hasta 10 MB.`;
      $('formError').classList.remove('hidden');
    } else {
      $('formError').classList.add('hidden');
    }
    renderProductImagePreview();
  }

  function renderComboItems() {
    $('comboItemsList').innerHTML = productComboItems.length
      ? productComboItems.map(item => `<div class="combo-item">
          <span>${escapeHtml(item.title)} × ${item.quantity}</span>
          <button class="small-button danger" type="button" data-remove-combo-item="${escapeHtml(item.productId)}" aria-label="Quitar ${escapeHtml(item.title)}">Quitar</button>
        </div>`).join('')
      : '<p class="field-help">Agrega componentes para formar el combo.</p>';
  }

  function refreshComboProductOptions() {
    const select = $('comboProductSelect');
    const selected = select.value;
    const availableProducts = products.filter(product =>
      !product.isCombo && String(product.id) !== String($('productId').value)
    );
    select.innerHTML = '<option value="">Selecciona un producto</option>' + availableProducts.map(product =>
      `<option value="${escapeHtml(product.id)}">${escapeHtml(product.title || 'Producto sin nombre')}</option>`
    ).join('');
    if (availableProducts.some(product => String(product.id) === selected)) select.value = selected;
  }

  function updateProductFormMode() {
    const isLaser = $('category').value === 'grabados-laser';
    $('heightField').hidden = isLaser;
    $('height').disabled = isLaser;
    $('height').required = !isLaser;
    $('quantityField').hidden = !isLaser;
    $('quantity').disabled = !isLaser;
    $('quantity').required = isLaser;
    $('quantityHelp').hidden = !isLaser;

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
    productComboItems = productComboItems.filter(item => Boolean(item.isManual) === useManualItems);
    updateProductFormMode();
  }

  function addComboProduct() {
    const productId = $('comboProductSelect').value;
    const quantity = Number($('comboItemQuantity').value);
    const product = products.find(item => String(item.id) === String(productId));
    if (!product || !Number.isInteger(quantity) || quantity < 1) {
      $('formError').textContent = 'Selecciona un producto y una cantidad válida.';
      $('formError').classList.remove('hidden');
      return;
    }
    const existing = productComboItems.find(item => String(item.productId) === String(product.id));
    if (existing) existing.quantity += quantity;
    else productComboItems.push({
      productId: product.id,
      title: product.title || 'Producto',
      quantity,
      unitPrice: Number(product.price) || 0,
      image: product.image || product.images?.[0] || ''
    });
    $('comboItemQuantity').value = '1';
    $('formError').classList.add('hidden');
    renderComboItems();
  }

  function addManualComboProduct() {
    const title = $('manualComboItemName').value.trim();
    const quantity = Number($('manualComboItemQuantity').value);
    if (!title || !Number.isInteger(quantity) || quantity < 1) {
      $('formError').textContent = 'Escribe el nombre del componente y una cantidad válida.';
      $('formError').classList.remove('hidden');
      return;
    }
    productComboItems.push({
      productId: `manual-${Date.now()}-${Math.random().toString(36).slice(2)}`,
      title,
      quantity,
      unitPrice: 0,
      image: '',
      isManual: true
    });
    $('manualComboItemName').value = '';
    $('manualComboItemQuantity').value = '1';
    $('formError').classList.add('hidden');
    renderComboItems();
  }

  function fillForm(product = {}) {
    product = product || {};
    clearProductImageItems();
    const savedImages = Array.isArray(product.images) && product.images.length
      ? product.images
      : product.image ? [product.image] : [];
    productImageItems = savedImages.map((url, index) => ({
      id: `saved-product-image-${index}`,
      file: null,
      url,
      previewUrl: url,
      name: `Imagen ${index + 1}`
    }));
    $('productId').value = product.id || '';
    $('title').value = product.title || '';
    $('category').value = product.category || '';
    $('price').value = product.price ?? '';
    $('oldPrice').value = product.oldPrice ?? '';
    $('image').value = product.image || product.images?.[0] || '';
    $('imageFiles').value = '';
    $('description').value = product.description || '';
    $('material').value = product.material || '';
    $('length').value = product.length ?? '';
    $('width').value = product.width ?? '';
    $('height').value = product.height ?? '';
    $('unit').value = product.unit || 'cm';
    $('quantity').value = product.quantity ?? '';
    $('legacyMeasures').value = product.legacyMeasures
      || (product.length == null && product.width == null && product.height == null ? product.measures || '' : '');
    $('shipping').value = product.shipping || '';
    $('isCombo').checked = Boolean(product.isCombo);
    $('comboMode').value = product.comboMode || 'products';
    productComboItems = Array.isArray(product.comboItems) ? product.comboItems.map(item => ({ ...item })) : [];
    $('available').checked = product.available !== false;
    $('tagNew').checked = (product.tags || []).includes('nuevo');
    $('tagOffer').checked = (product.tags || []).includes('oferta');
    $('tagFeatured').checked = (product.tags || []).includes('destacado');
    $('dialogTitle').textContent = product.id ? 'Editar producto' : 'Nuevo producto';
    $('formError').classList.add('hidden');
    $('imageUploadProgress').value = 0;
    $('imageUploadProgress').classList.add('hidden');
    setProductSaving(false);
    renderProductImagePreview();
    refreshComboProductOptions();
    updateProductFormMode();
  }

  function openProduct(product) {
    fillForm(product);
    if ($('featured')) $('featured').disabled = !product;
    if ($('oldPrice')) {
      $('oldPrice').disabled = !product;
      if (!product) $('oldPrice').value = '';
    }
    if (!product && $('isNew')) $('isNew').checked = true;
    $('productDialog').showModal();
  }

  async function uploadProductImages(id, files, onProgress) {
    const urls = [];
    for (let index = 0; index < files.length; index += 1) {
      const file = files[index];
      if (!file.type.startsWith('image/')) {
        throw new Error(`${file.name} no es una imagen válida.`);
      }
      if (file.size > 10 * 1024 * 1024) {
        throw new Error(`${file.name} supera el límite de 10 MB.`);
      }
      onProgress(index + 1, files.length, file, false);
      const extension = file.name.includes('.') ? file.name.split('.').pop().toLowerCase() : 'jpg';
      const path = `${id}/${Date.now()}-${crypto.randomUUID()}.${extension}`;
      const { error } = await client.storage.from('products').upload(path, file, {
        cacheControl: '3600',
        upsert: false
      });
      if (error) throw error;
      const { data } = client.storage.from('products').getPublicUrl(path);
      urls.push(data.publicUrl);
      onProgress(index + 1, files.length, file, true);
    }
    return urls;
  }

  function setProductSaving(saving) {
    isSavingProduct = saving;
    $('productForm').querySelectorAll('input, select, textarea, button').forEach(control => {
      control.disabled = saving;
    });
    $('productForm').setAttribute('aria-busy', String(saving));
    $('saveProductButton').textContent = saving ? 'Guardando…' : 'Guardar producto';
    if (!saving) updateProductFormMode();
  }

  async function saveProduct(event) {
    event.preventDefault();
    if (isSavingProduct) return;
    const isLaser = $('category').value === 'grabados-laser';
    const isCombo = $('isCombo').checked;
    const comboMode = $('comboMode').value;
    const length = Number($('length').value);
    const width = Number($('width').value);
    const height = isLaser ? null : Number($('height').value);
    const quantity = isLaser ? Number($('quantity').value) : null;
    const unit = $('unit').value;
    if (!Number.isFinite(length) || length <= 0
      || !Number.isFinite(width) || width <= 0
      || (isLaser ? !Number.isInteger(quantity) || quantity < 1 : !Number.isFinite(height) || height <= 0)) {
      $('formError').textContent = isLaser
        ? 'Completa largo y ancho con medidas mayores que cero y una cantidad entera mayor que cero.'
        : 'Completa largo, ancho y alto con medidas mayores que cero.';
      $('formError').classList.remove('hidden');
      $('length').focus();
      return;
    }
    const dimensionText = isLaser
      ? `Largo: ${length} ${unit} · Ancho: ${width} ${unit} · Cantidad: ${quantity}`
      : `Largo: ${length} ${unit} · Ancho: ${width} ${unit} · Alto: ${height} ${unit}`;
    const legacyMeasures = $('legacyMeasures').value.trim();
    const measures = legacyMeasures ? `${dimensionText} · ${legacyMeasures}` : dimensionText;
    if (isCombo && !productComboItems.length) {
      $('formError').textContent = 'Agrega al menos un componente al combo.';
      $('formError').classList.remove('hidden');
      return;
    }
    const id = $('productId').value || `product-${Date.now()}`;
    const tags = [];
    if ($('tagNew').checked) tags.push('nuevo');
    if ($('tagOffer').checked) tags.push('oferta');
    if ($('tagFeatured').checked) tags.push('destacado');
    const imageUrl = $('image').value.trim();
    const files = productImageItems.filter(item => item.file);
    let uploadedImages = [];
    $('formError').classList.add('hidden');
    $('imageUploadProgress').value = 0;
    $('imageUploadProgress').classList.toggle('hidden', files.length === 0);
    setProductSaving(true);
    try {
      if (files.length) {
        $('imageUploadStatus').textContent = 'Preparando las imágenes…';
        uploadedImages = await uploadProductImages(id, files.map(item => item.file), (current, total, file, uploaded) => {
          $('imageUploadProgress').value = Math.round(((current - (uploaded ? 0 : 1)) / total) * 100);
          $('imageUploadStatus').textContent = uploaded
            ? `Imagen ${current} de ${total} subida.`
            : `Subiendo imagen ${current} de ${total}: ${file.name}`;
        });
      } else {
        $('imageUploadStatus').textContent = 'Guardando producto…';
      }

      $('imageUploadStatus').textContent = 'Guardando los datos del producto…';
      const uploadedUrls = new Map(files.map((item, index) => [item.id, uploadedImages[index]]));
      const image = primaryProductImageId
        ? uploadedUrls.get(primaryProductImageId) || productImageItems.find(item => item.id === primaryProductImageId)?.url || imageUrl
        : imageUrl;
      const images = [...new Set([
        image,
        ...productImageItems.map(item => item.file ? uploadedUrls.get(item.id) : item.url)
      ].filter(Boolean))];
      const data = {
        id, title: $('title').value.trim(), category: $('category').value,
        price: Number($('price').value), oldPrice: $('oldPrice').value ? Number($('oldPrice').value) : null,
        image: images[0] || '', images, tags, available: $('available').checked,
        description: $('description').value.trim(), material: $('material').value.trim(),
        measures, length, width, height, unit, quantity, legacyMeasures,
        isCombo,
        comboMode: isCombo ? comboMode : '',
        comboItems: isCombo ? productComboItems.map(item => ({ ...item })) : [],
        shipping: $('shipping').value.trim()
      };
      const { error } = await client.from('products').upsert({ id, data }, { onConflict: 'id' });
      if (error) throw error;
    } catch (error) {
      const message = error && typeof error.message === 'string' ? error.message : String(error);
      $('formError').textContent = `No se pudo guardar el producto: ${translateError(message)}`;
      $('formError').classList.remove('hidden');
      $('imageUploadStatus').textContent = 'No se completó el guardado. Revisa el error e inténtalo de nuevo.';
      return;
    } finally {
      setProductSaving(false);
    }

    $('productDialog').close();
    await loadProducts();
    notify('Producto guardado correctamente.');
  }

  async function deleteProduct(id) {
    const product = products.find(item => item.id === id);
    if (!product) return;
    const confirmed = await confirmAction({
      title: 'Eliminar producto',
      message: `¿Seguro que deseas eliminar "${product.title || 'este producto'}"? Esta acción no se puede deshacer.`,
      acceptLabel: 'Eliminar producto'
    });
    if (!confirmed) return;
    const { error } = await client.from('products').delete().eq('id', id);
    if (error) { notify(`No se pudo eliminar: ${translateError(error.message)}`, true); return; }
    await loadProducts();
    notify('Producto eliminado.');
  }

  async function initialize() {
    initializeTheme();
    if (!supabase || !config?.url || config.url.includes('TU-PROYECTO')) {
      show('loginView');
      $('loginError').textContent = 'Configura Supabase antes de usar el panel.';
      $('loginError').classList.remove('hidden');
      return;
    }
    client = supabase.createClient(config.url, config.anonKey, {
      auth: {
        persistSession: true,
        autoRefreshToken: true,
        detectSessionInUrl: true,
        storage: window.localStorage
      }
    });
    const { data, error } = await client.auth.getSession();
    if (error) throw error;
    await applySession(data.session);
    client.auth.onAuthStateChange((_event, session) => setTimeout(() => applySession(session), 0));
    const refreshSession = async () => {
      if (document.visibilityState !== 'visible') return;
      const { data: refreshed, error } = await client.auth.getSession();
      if (error) {
        console.warn('Error al actualizar la sesión:', translateError(error.message));
        return;
      }
      await applySession(refreshed.session);
    };
    window.addEventListener('focus', refreshSession);
    document.addEventListener('visibilitychange', refreshSession);
  }

  async function applySession(session) {
    if (!session?.user) { show('loginView'); return; }
    const { data, error } = await client.from('profiles').select('role').eq('id', session.user.id).single();
    if (error) throw error;
    if (data?.role !== 'root') { show('deniedView'); return; }
    show('adminView');
    await loadProducts();
    await loadDashboardData();
    subscribeOrderNotifications(session.user.id);
  }

  function subscribeOrderNotifications(userId) {
    if (orderChannel) client.removeChannel(orderChannel);
    orderChannel = client
      .channel(`admin-orders-${userId}`)
      .on('postgres_changes', {
        event: 'INSERT',
        schema: 'public',
        table: 'order_notifications',
        filter: `recipient_id=eq.${userId}`
      }, payload => {
        notify(payload.new.message);
        loadDashboardData().catch(error => console.error('No se pudo actualizar pedidos:', error));
      })
      .subscribe();
  }

  document.querySelectorAll('[data-password-toggle]').forEach(button => {
    button.addEventListener('click', () => {
      const input = $(button.dataset.passwordToggle);
      if (!input) return;
      const show = input.type === 'password';
      input.type = show ? 'text' : 'password';
      const label = show ? 'Ocultar contraseña' : 'Mostrar contraseña';
      button.querySelector('span').textContent = show ? 'Ocultar' : 'Mostrar';
      button.querySelector('i').className = show ? 'fas fa-eye-slash' : 'fas fa-eye';
      button.setAttribute('aria-label', label);
      button.setAttribute('title', label);
      button.setAttribute('aria-pressed', String(show));
    });
  });
  $('loginForm').addEventListener('submit', async event => {
    event.preventDefault();
    $('loginError').classList.add('hidden');
    const { error } = await client.auth.signInWithPassword({ email: $('email').value.trim(), password: $('password').value });
    if (error) { $('loginError').textContent = 'La cuenta no está registrada o la contraseña es incorrecta.'; $('loginError').classList.remove('hidden'); }
  });
  $('logout').addEventListener('click', () => client.auth.signOut());
  $('deniedLogout').addEventListener('click', () => client.auth.signOut());
  $('newProduct').addEventListener('click', () => openProduct());
  $('productForm').addEventListener('submit', saveProduct);
  $('category').addEventListener('change', updateProductFormMode);
  $('isCombo').addEventListener('change', updateProductFormMode);
  $('comboMode').addEventListener('change', changeComboMode);
  $('addComboItem').addEventListener('click', addComboProduct);
  $('addManualComboItem').addEventListener('click', addManualComboProduct);
  $('comboItemsList').addEventListener('click', event => {
    const button = event.target.closest('[data-remove-combo-item]');
    if (!button) return;
    productComboItems = productComboItems.filter(item => String(item.productId) !== button.dataset.removeComboItem);
    renderComboItems();
  });
  $('cancelDialog').addEventListener('click', () => {
    if (!isSavingProduct) $('productDialog').close();
  });
  $('closeDialog').addEventListener('click', () => {
    if (!isSavingProduct) $('productDialog').close();
  });
  $('productDialog').addEventListener('cancel', event => {
    if (isSavingProduct) event.preventDefault();
  });
  $('image').addEventListener('input', () => {
    primaryProductImageId = '';
    renderProductImagePreview();
  });
  $('chooseImageFiles').addEventListener('click', () => $('imageFiles').click());
  $('imageFiles').addEventListener('change', event => {
    addProductImageFiles(event.target.files);
    event.target.value = '';
  });
  $('productForm').addEventListener('paste', event => {
    const files = Array.from(event.clipboardData?.items || [])
      .filter(item => item.type.startsWith('image/'))
      .map(item => item.getAsFile())
      .filter(Boolean);
    if (!files.length) return;
    event.preventDefault();
    addProductImageFiles(files);
  });
  $('imageDropzone').addEventListener('dragover', event => {
    event.preventDefault();
    $('imageDropzone').classList.add('is-dragging');
  });
  $('imageDropzone').addEventListener('dragleave', () => $('imageDropzone').classList.remove('is-dragging'));
  $('imageDropzone').addEventListener('drop', event => {
    event.preventDefault();
    $('imageDropzone').classList.remove('is-dragging');
    addProductImageFiles(event.dataTransfer.files);
  });
  $('imagePreview').addEventListener('click', event => {
    if (isSavingProduct) return;
    const removeButton = event.target.closest('[data-remove-product-image]');
    if (removeButton) {
      const index = productImageItems.findIndex(item => item.id === removeButton.dataset.removeProductImage);
      if (index < 0) return;
      const [removed] = productImageItems.splice(index, 1);
      if (removed.previewUrl) URL.revokeObjectURL(removed.previewUrl);
      if (primaryProductImageId === removed.id) {
        primaryProductImageId = '';
        const savedImage = productImageItems.find(item => !item.file);
        $('image').value = savedImage ? savedImage.url : '';
        if (!savedImage) {
          const firstNewImage = productImageItems.find(item => item.file);
          if (firstNewImage) primaryProductImageId = firstNewImage.id;
        }
      }
      renderProductImagePreview();
      return;
    }

    const primaryButton = event.target.closest('[data-primary-product-image]');
    if (!primaryButton) return;
    const item = productImageItems.find(image => image.id === primaryButton.dataset.primaryProductImage);
    if (!item) return;
    if (item.file) {
      primaryProductImageId = item.id;
      $('image').value = '';
    } else {
      primaryProductImageId = '';
      $('image').value = item.url;
    }
    renderProductImagePreview();
  });
  $('imagePreview').addEventListener('error', event => {
    if (!(event.target instanceof HTMLImageElement)) return;
    const fallback = document.createElement('span');
    fallback.className = 'image-preview-fallback';
    fallback.textContent = 'Vista previa no compatible';
    event.target.replaceWith(fallback);
  }, true);
  $('productDialog').addEventListener('close', clearProductImageItems);
  $('search').addEventListener('input', renderProducts);
  $('availabilityFilter').addEventListener('change', renderProducts);
  document.querySelectorAll('[data-tab]').forEach(button => {
    button.addEventListener('click', () => {
      document.querySelectorAll('[data-tab]').forEach(tab => tab.classList.toggle('active', tab === button));
      document.querySelectorAll('[data-panel]').forEach(panel => panel.classList.toggle('active', panel.dataset.panel === button.dataset.tab));
    });
  });
  $('sitePreview').addEventListener('load', sendPreviewSettings);
  $('settingsForm').addEventListener('input', event => {
    if (event.target.type === 'range') updateRangeLabels();
    sendPreviewSettings();
  });
  $('settingsForm').addEventListener('change', sendPreviewSettings);
  $('siteSectionOrder').addEventListener('click', event => {
    const button = event.target.closest('[data-section-move]');
    if (!button) return;
    const item = button.closest('[data-section-id]');
    const index = sectionOrder.indexOf(item.dataset.sectionId);
    const nextIndex = index + (button.dataset.sectionMove === 'up' ? -1 : 1);
    if (nextIndex < 0 || nextIndex >= sectionOrder.length) return;
    const hidden = [...$('siteSectionOrder').querySelectorAll('[data-section-visible]:not(:checked)')].map(input => input.value);
    [sectionOrder[index], sectionOrder[nextIndex]] = [sectionOrder[nextIndex], sectionOrder[index]];
    renderSectionSettings(hidden);
    sendPreviewSettings();
  });
  $('siteHeroMediaList').addEventListener('click', event => {
    const button = event.target.closest('[data-hero-media-action]');
    if (!button) return;
    const index = Number(button.dataset.heroMediaIndex);
    if (!Number.isInteger(index) || index < 0 || index >= heroMediaItems.length) return;
    if (button.dataset.heroMediaAction === 'remove') {
      if (heroMediaItems.length < 2) return;
      heroMediaItems.splice(index, 1);
    } else {
      const nextIndex = index + (button.dataset.heroMediaAction === 'up' ? -1 : 1);
      if (nextIndex < 0 || nextIndex >= heroMediaItems.length) return;
      [heroMediaItems[index], heroMediaItems[nextIndex]] = [heroMediaItems[nextIndex], heroMediaItems[index]];
    }
    renderHeroMediaItems();
    sendPreviewSettings();
  });
  $('siteHeroAddUrl').addEventListener('click', () => {
    const url = $('siteHeroUrl').value.trim();
    if (!url) {
      notify('Escribe una URL o ruta antes de agregarla.', true);
      return;
    }
    let protocol;
    try { protocol = new URL(url, window.location.href).protocol; }
    catch {
      notify('La URL o ruta no es válida.', true);
      return;
    }
    if (!['http:', 'https:', 'file:'].includes(protocol)) {
      notify('Usa una URL http/https o una ruta de archivo.', true);
      return;
    }
    heroMediaItems.push(url);
    $('siteHeroUrl').value = '';
    renderHeroMediaItems();
    sendPreviewSettings();
  });
  $('previewSelectMode').addEventListener('click', () => {
    previewSelectMode = !previewSelectMode;
    $('previewSelectMode').setAttribute('aria-pressed', String(previewSelectMode));
    $('previewSelectMode').textContent = previewSelectMode ? 'Desactivar selección' : 'Seleccionar texto en la página';
    sendPreviewSettings();
  });
  window.addEventListener('message', event => {
    if (event.source !== $('sitePreview').contentWindow || event.data?.type !== 'aem:edit-target') return;
    focusSetting(String(event.data.setting || ''));
  });
  if (window.location.hash === '#pedidos') {
    document.querySelector('[data-tab="orders"]')?.click();
  }
  $('settingsForm').addEventListener('submit', async event => {
    event.preventDefault();
    const data = collectSettings();
    $('settingsError').classList.add('hidden');
    const { error } = await client.from('site_settings').upsert({ key: 'main', data }, { onConflict: 'key' });
    if (error) {
      $('settingsError').textContent = `No se pudo guardar: ${translateError(error.message)}`;
      $('settingsError').classList.remove('hidden');
      return;
    }
    settings = data;
    sendPreviewSettings();
    notify('Contenido de la página actualizado.');
  });
  $('resetSettings').addEventListener('click', () => {
    fillSettings(DEFAULT_SETTINGS);
    notify('Valores restaurados en el formulario.');
  });
  $('refreshOrdersBtn').addEventListener('click', refreshOrders);
  $('adminOrders').addEventListener('change', async event => {
    const select = event.target.closest('[data-order-status]');
    if (!select) return;
    const order = orders.find(item => item.id === select.dataset.orderStatus);
    if (!order) return;
    const previousStatus = order.status || order.data?.status || 'pending';
    const custom = Boolean(order.piece_type || order.data?.piece_type);
    const status = select.value;
    if (custom && status === 'completed' && previousStatus !== 'approved') {
      select.value = previousStatus;
      notify('Aprueba la cotización antes de marcarla lista para retirar.', true);
      return;
    }
    const baseAmount = Number(order.base_amount ?? order.data?.base_amount ?? 0);
    const shipping = Number(order.shipping ?? order.data?.shipping ?? 0);
    const discount = Number(order.discount ?? order.data?.discount ?? 0);
    const quoteTotal = Math.max(0, baseAmount + shipping - discount);
    if (custom && status === 'approved' && quoteTotal <= 0) {
      select.value = previousStatus;
      openOrderDetail(order.id);
      $('orderDecisionError').textContent = 'Asigna un monto antes de aprobar la cotización.';
      $('orderDecisionError').classList.remove('hidden');
      return;
    }
    const persistTotal = custom && ['approved', 'completed'].includes(status);
    const data = { ...(order.data || {}), status, ...(persistTotal ? { total: quoteTotal } : {}) };
    let updateResult;
    try {
      updateResult = await client
        .from('orders')
        .update({ status, ...(persistTotal ? { total: quoteTotal } : {}), data })
        .eq('id', order.id)
        .select('id')
        .maybeSingle();
    } catch (error) {
      select.value = previousStatus;
      const message = error && typeof error.message === 'string' ? error.message : String(error);
      notify(`No se pudo actualizar: ${translateError(message)}`, true);
      return;
    }
    const { data: updatedOrder, error } = updateResult;
    if (error || !updatedOrder) {
      select.value = previousStatus;
      const message = error
        ? translateError(error.message)
        : 'No se encontró el pedido o no tienes permisos para actualizarlo.';
      notify(`No se pudo actualizar: ${message}`, true);
      return;
    }
    order.status = status;
    order.data = data;
    if (persistTotal) order.total = quoteTotal;
    renderOrders();
    renderStats();
    notify(`Estado ${custom ? 'de la cotización' : 'del pedido'} actualizado.`);
  });
  $('adminOrders').addEventListener('click', event => {
    const paidButton = event.target.closest('[data-order-paid]');
    if (paidButton) {
      updateOrderPayment(paidButton.dataset.orderPaid, paidButton);
      return;
    }
    const confirm = event.target.closest('[data-confirm-order]');
    if (confirm) confirmOrderToClient(confirm.dataset.confirmOrder);
    const button = event.target.closest('[data-review-order]');
    if (button) openOrderDetail(button.dataset.reviewOrder);
  });
  ['orderBaseAmount', 'orderShipping', 'orderDiscount'].forEach(id => {
    $(id).addEventListener('input', updateOrderTotalPreview);
  });
  const approveOrder = event => {
    event.preventDefault();
    $('orderDecisionError').classList.add('hidden');
    if (!$('orderDecisionForm').reportValidity()) {
      $('orderDecisionError').textContent = 'Completa el monto base con un valor válido para aceptar la cotización.';
      $('orderDecisionError').classList.remove('hidden');
      return;
    }
    saveOrderDecision('approved', window.open('', '_blank'));
  };
  $('approveOrderBtn').addEventListener('click', approveOrder);
  $('orderDecisionForm').addEventListener('submit', approveOrder);
  $('closeOrderDialog').addEventListener('click', () => {
    if (!isSavingOrderDecision) $('orderDetailDialog').close();
  });
  $('orderDetailDialog').addEventListener('cancel', event => {
    if (isSavingOrderDecision) event.preventDefault();
  });
  $('rejectOrderBtn').addEventListener('click', () => saveOrderDecision('rejected', window.open('', '_blank')));
  $('completeOrderBtn').addEventListener('click', () => saveOrderDecision('completed'));
  $('adminReviews').addEventListener('click', async event => {
    const button = event.target.closest('[data-delete-review]');
    if (!button) return;
    const reviewId = button.dataset.deleteReview;
    const confirmed = await confirmAction({
      title: 'Eliminar reseña',
      message: '¿Seguro que deseas eliminar esta reseña? Esta acción no se puede deshacer.',
      acceptLabel: 'Eliminar reseña'
    });
    if (!confirmed) return;
    const { error } = await client.from('reviews').delete().eq('id', reviewId);
    if (error) { notify(`No se pudo eliminar: ${translateError(error.message)}`, true); return; }
    reviews = reviews.filter(review => review.id !== reviewId);
    renderReviews();
    renderStats();
    notify('Reseña eliminada.');
  });
  $('adminUsers').addEventListener('change', async event => {
    const select = event.target.closest('[data-user-role]');
    if (!select) return;
    const user = users.find(item => item.id === select.dataset.userRole);
    if (!user) return;
    const { error } = await client.from('profiles').update({ role: select.value }).eq('id', user.id);
    if (error) { notify(`No se pudo cambiar el rol: ${translateError(error.message)}`, true); select.value = user.role; return; }
    user.role = select.value;
    notify('Permisos del usuario actualizados.');
  });
  const handleProductListClick = event => {
    const edit = event.target.closest('[data-edit]');
    const remove = event.target.closest('[data-delete]');
    if (edit) openProduct(products.find(product => product.id === edit.dataset.edit));
    if (remove) deleteProduct(remove.dataset.delete);
  };
  $('products').addEventListener('click', handleProductListClick);
  if ($('adminCombos')) $('adminCombos').addEventListener('click', handleProductListClick);
  async function uploadSiteMediaFile(file, prefix) {
    if (!file) return null;
    if (!client) {
      notify('No hay conexión con el almacenamiento. Inicia sesión nuevamente.', true);
      return null;
    }
    const ext = (file.name.split('.').pop() || 'bin').toLowerCase().replace(/[^a-z0-9]/g, '') || 'bin';
    const path = `site/${prefix}-${Date.now()}-${Math.random().toString(36).slice(2, 8)}.${ext}`;
    notify(`Subiendo ${file.name}...`);
    let error;
    try {
      ({ error } = await client.storage.from('products').upload(path, file, {
        cacheControl: '3600',
        upsert: true
      }));
    } catch (uploadError) {
      notify(`No se pudo subir el archivo: ${translateError(uploadError.message)}`, true);
      return null;
    }
    if (error) {
      notify(`No se pudo subir el archivo: ${translateError(error.message)}`, true);
      return null;
    }
    const { data } = client.storage.from('products').getPublicUrl(path);
    if (!data?.publicUrl) {
      notify('El archivo se subió, pero no se pudo obtener su URL pública.', true);
      return null;
    }
    return data.publicUrl;
  }

  async function uploadSiteMedia(file, prefix, targetInputId) {
    const publicUrl = await uploadSiteMediaFile(file, prefix);
    if (!publicUrl) return;
    $(targetInputId).value = publicUrl;
    $(targetInputId).dispatchEvent(new Event('input', { bubbles: true }));
    notify('Archivo subido. Pulsa "Guardar cambios" para publicarlo.');
  }

  async function uploadHeroMediaFiles(files) {
    let uploaded = 0;
    let failed = false;
    for (const file of files) {
      if (!file.type.startsWith('image/') && !file.type.startsWith('video/')) {
        notify(`${file.name} no es una imagen ni un video.`, true);
        failed = true;
        break;
      }
      const publicUrl = await uploadSiteMediaFile(file, 'hero');
      if (!publicUrl) {
        failed = true;
        break;
      }
      heroMediaItems.push(publicUrl);
      uploaded += 1;
    }
    if (uploaded) {
      renderHeroMediaItems();
      sendPreviewSettings();
      if (!failed) notify('Medios subidos. Pulsa "Guardar cambios" para publicarlos.');
    }
  }

  $('archiveOrderBtn').addEventListener('click', async () => {
    const id = $('orderDialogId').value;
    const order = orders.find(item => item.id === id);
    if (!order) return;
    const data = { ...(order.data || {}), archived: !(order.data && order.data.archived) };
    const { error } = await client.from('orders').update({ data }).eq('id', order.id);
    if (error) {
      notify(`No se pudo archivar: ${translateError(error.message)}`, true);
      return;
    }
    order.data = data;
    $('orderDetailDialog').close();
    renderOrders();
    notify(data.archived ? 'Elemento archivado.' : 'Elemento restaurado.');
  });

  function openNewComboDialog() {
    openProduct(null);
    $('dialogTitle').textContent = 'Nuevo combo';
    $('isCombo').checked = true;
    $('isCombo').dispatchEvent(new Event('change', { bubbles: true }));
    if ($('comboMode')) {
      $('comboMode').value = 'products';
      $('comboMode').dispatchEvent(new Event('change', { bubbles: true }));
    }
  }

  if ($('newCombo')) $('newCombo').addEventListener('click', openNewComboDialog);
  if ($('newComboTabBtn')) $('newComboTabBtn').addEventListener('click', openNewComboDialog);

  $('orderFilters').addEventListener('click', event => {
    const btn = event.target.closest('[data-order-filter]');
    if (!btn) return;
    activeOrderFilter = btn.dataset.orderFilter;
    $('orderFilters').querySelectorAll('[data-order-filter]').forEach(el =>
      el.classList.toggle('active', el === btn)
    );
    renderOrders();
  });

  $('siteLogoFile').addEventListener('change', event => {
    const file = event.target.files && event.target.files[0];
    if (file) uploadSiteMedia(file, 'logo', 'siteLogoImage');
  });

  $('siteHeroFiles').addEventListener('change', event => {
    const files = Array.from(event.target.files || []);
    event.target.value = '';
    uploadHeroMediaFiles(files);
  });

  initialize().catch(error => {
    console.error('Error al iniciar administración:', error);
    show('loginView');
    $('loginError').textContent = 'No se pudo conectar con Supabase.';
    $('loginError').classList.remove('hidden');
  });
})();
