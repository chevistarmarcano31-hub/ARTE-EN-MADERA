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
  let productComboItems = [];
  let pastedProductImages = [];
  let previewSelectMode = false;
  let orderChannel = null;
  const THEME_KEY = 'admin-theme';

  function ensureThemeToggle() {
    let toggle = $('themeToggle');
    if (toggle) return toggle;
    toggle = document.createElement('button');
    toggle.id = 'themeToggle';
    toggle.className = 'theme-toggle button secondary';
    toggle.type = 'button';
    document.body.prepend(toggle);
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
    hiddenSections: []
  };
  const SETTINGS_FIELDS = {
    siteLogoImage: 'logoImage', siteBrandName: 'brandName', siteBrandSubtitle: 'brandSubtitle',
    siteNavHomeLabel: 'navHomeLabel', siteNavProductsLabel: 'navProductsLabel',
    siteNavAboutLabel: 'navAboutLabel', siteNavQuoteLabel: 'navQuoteLabel', siteNavLaserLabel: 'navLaserLabel',
    sitePageTitle: 'pageTitle', siteMetaDescription: 'metaDescription', siteMetaKeywords: 'metaKeywords',
    siteHeroBadge: 'heroBadge', siteHeroTitle: 'heroTitle', siteHeroDescription: 'heroDescription',
    siteHeroButtonText: 'heroButtonText', siteHeroImage: 'heroImage',
    siteQuoteEyebrow: 'quoteEyebrow', siteQuoteTitle: 'quoteTitle', siteQuoteDescription: 'quoteDescription',
    siteQuotePiecesTitle: 'quotePiecesTitle', siteQuotePiecesDescription: 'quotePiecesDescription',
    siteQuoteLaserTitle: 'quoteLaserTitle', siteQuoteLaserDescription: 'quoteLaserDescription',
    siteCatalogEyebrow: 'catalogEyebrow', siteCatalogTitle: 'catalogTitle',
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

  function renderOrders() {
    $('adminOrders').innerHTML = orders.map(order => {
      const data = order.data || {};
      const custom = Boolean(order.piece_type || data.piece_type);
      const items = (data.items || []).map(item =>
        `<p>${escapeHtml(item.title)} × ${Number(item.quantity) || 1} · $${Number(item.price || 0).toLocaleString('en-US')}${item.isCombo && item.comboItems?.length
          ? `<small class="order-combo-contents">Incluye: ${item.comboItems.map(component => `${escapeHtml(component.title)} × ${Number(component.quantity) || 1}`).join(', ')}</small>`
          : ''}</p>`
      ).join('');
      const total = custom
        ? Number(order.total || data.total || 0)
        : (data.items || []).reduce((sum, item) => sum + Number(item.price || 0) * (Number(item.quantity) || 1), 0);
      const status = order.status || data.status || 'pending';
      const paid = Boolean(data.paid);
      const statusLabels = {
        pending: 'Pendiente',
        approved: 'Aprobado',
        rejected: 'Rechazado',
        completed: 'Completado'
      };
      return `<article class="data-row">
        <div>
          <h3>Pedido #${escapeHtml(String(order.id).slice(-8))}</h3>
          <p>${escapeHtml(order.customer_name || data.userEmail || 'Cliente sin correo')} · ${formatDate(order.created_at || data.date)}</p>
          ${custom ? `<p>${escapeHtml(order.piece_type || data.piece_type)} · ${escapeHtml(order.measures || data.measures || 'Sin medidas')}</p>` : ''}
          ${items}
          <p><strong>Total: $${total.toLocaleString('en-US')} · ${statusLabels[status] || status}</strong> <span class="paid-status ${paid ? 'is-paid' : ''}">${paid ? 'Pago confirmado' : 'Pago pendiente'}</span></p>
        </div>
        <div class="data-actions">
          ${custom
            ? `<button class="button primary" data-review-order="${escapeHtml(order.id)}" type="button">Revisar pedido</button>`
            : `<button class="button secondary" data-confirm-order="${escapeHtml(order.id)}" type="button">Confirmar al cliente</button>
              <select class="status-select" data-order-status="${escapeHtml(order.id)}" aria-label="Estado del pedido">
                ${['pending', 'approved', 'rejected', 'completed'].map(value =>
                  `<option value="${value}" ${status === value ? 'selected' : ''}>${statusLabels[value]}</option>`
                ).join('')}
              </select>`}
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
    const files = order.reference_files || data.reference_files || [];
    const refs = files.map(file => {
      const url = escapeHtml(file.url || '');
      if (file.type === 'video') {
        return `<div><video src="${url}" controls preload="metadata"></video><a href="${url}" target="_blank" rel="noopener">${escapeHtml(file.name || 'Video')}</a></div>`;
      }
      return `<div><img src="${url}" alt="${escapeHtml(file.name || 'Referencia')}"><a href="${url}" target="_blank" rel="noopener">${escapeHtml(file.name || 'Imagen')}</a></div>`;
    }).join('');

    $('orderDialogId').value = order.id;
    $('orderDialogTitle').textContent = `Pedido #${String(order.id).slice(-8)}`;
    $('orderDetailInfo').innerHTML = `
      <p><strong>Cliente:</strong> ${escapeHtml(order.customer_name || data.customer_name || 'Sin nombre')}</p>
      <p><strong>Teléfono:</strong> ${escapeHtml(order.phone || data.phone || 'Sin teléfono')}</p>
      <p><strong>Pieza:</strong> ${escapeHtml(order.piece_type || data.piece_type || 'Sin especificar')}</p>
      <p><strong>Medidas:</strong> ${escapeHtml(order.measures || data.measures || 'Sin medidas')}</p>
      <p><strong>Material:</strong> ${escapeHtml(order.material || data.material || 'Sin especificar')}</p>
      <p><strong>Descripción:</strong> ${escapeHtml(order.description || data.description || 'Sin descripción')}</p>
      <p><strong>Presupuesto aproximado:</strong> ${order.budget != null ? `$${Number(order.budget).toLocaleString('en-US')}` : 'No indicado'}</p>
      ${refs ? `<div class="order-reference-grid">${refs}</div>` : '<p>Sin archivos de referencia.</p>'}`;
    $('orderBaseAmount').value = Number(order.base_amount || 0);
    $('orderShipping').value = Number(order.shipping || 0);
    $('orderDiscount').value = Number(order.discount || 0);
    $('orderAdminNotes').value = order.admin_notes || '';
    $('orderRejectReason').value = order.reject_reason || '';
    const status = order.status || data.status || 'pending';
    $('approveOrderBtn').hidden = status !== 'pending';
    $('rejectOrderBtn').hidden = status !== 'pending';
    $('completeOrderBtn').hidden = status !== 'approved';
    $('orderDecisionError').classList.add('hidden');
    updateOrderTotalPreview();
    $('orderDetailDialog').showModal();
  }

  function openOrderWhatsApp(order, approved) {
    let phone = String(order.phone || '').replace(/\D/g, '');
    if (phone.startsWith('0')) phone = `58${phone.slice(1)}`;
    if (!phone) return;
    const total = Number(order.total || 0);
    const message = approved
      ? `Hola ${order.customer_name || ''}, tu pedido #${String(order.id).slice(-8)} fue aprobado.\n\nTotal a pagar: $${total.toLocaleString('en-US')}${order.admin_notes ? `\nNotas: ${order.admin_notes}` : ''}`
      : `Hola ${order.customer_name || ''}, tu pedido #${String(order.id).slice(-8)} fue rechazado.${order.reject_reason ? `\nMotivo: ${order.reject_reason}` : ''}`;
    window.open(`https://wa.me/${phone}?text=${encodeURIComponent(message)}`, '_blank', 'noopener');
  }

  async function confirmOrderToClient(id) {
    const order = orders.find(item => item.id === id);
    if (!order) return;
    const data = order.data || {};
    let phone = String(order.phone || data.phone || '').replace(/\D/g, '');
    if (!phone) {
      const entered = window.prompt('Número de WhatsApp del cliente (incluye el código de país):');
      if (!entered) return;
      phone = entered.replace(/\D/g, '');
    }
    if (phone.startsWith('0')) phone = `58${phone.slice(1)}`;
    else if (phone.length === 10 && phone.startsWith('4')) phone = `58${phone}`;
    if (phone.length < 10) {
      notify('Ingresa un número de WhatsApp válido.', true);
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
    const message = `NOTA DE ENTREGA\n\n${rows}\n\nTOTAL A PAGAR: $${total.toLocaleString('en-US')}\n\nCliente: ${order.customer_name || data.userEmail || 'Cliente'}\n\nUbicación: El Manglillo, Península de Macanao\n\nSitio: https://arte-en-madera.vercel.app/creaciones%20marcano/index.html`;

    if (!order.phone || !data.phone) {
      const updatedData = { ...data, phone };
      const { error } = await client.from('orders').update({ phone, data: updatedData }).eq('id', order.id);
      if (error) {
        notify(`No se pudo guardar el teléfono: ${translateError(error.message)}`, true);
        return;
      }
      order.phone = phone;
      order.data = updatedData;
    }
    window.open(`https://wa.me/${phone}?text=${encodeURIComponent(message)}`, '_blank', 'noopener');
  }

  async function saveOrderDecision(status) {
    const id = $('orderDialogId').value;
    const order = orders.find(item => item.id === id);
    if (!order) return;
    const baseAmount = Number($('orderBaseAmount').value) || 0;
    const shipping = Number($('orderShipping').value) || 0;
    const discount = Number($('orderDiscount').value) || 0;
    const adminNotes = $('orderAdminNotes').value.trim();
    const rejectReason = $('orderRejectReason').value.trim();
    if (status === 'approved' && baseAmount < 0) {
      $('orderDecisionError').textContent = 'El monto base no puede ser negativo.';
      $('orderDecisionError').classList.remove('hidden');
      return;
    }
    const values = status === 'approved'
      ? { status, base_amount: baseAmount, shipping, discount, admin_notes: adminNotes, reject_reason: '' }
      : status === 'rejected'
        ? { status, base_amount: 0, shipping: 0, discount: 0, admin_notes: adminNotes, reject_reason: rejectReason }
        : { status, admin_notes: adminNotes };
    const data = { ...(order.data || {}), ...values };
    const updateQuery = client
      .from('orders')
      .update({ ...values, data })
      .eq('id', id);
    const guardedQuery = order.status === null || order.status === undefined
      ? updateQuery.is('status', null)
      : updateQuery.eq('status', order.status);
    let updateResult;
    try {
      updateResult = await guardedQuery.select('*').maybeSingle();
    } catch (error) {
      const message = error && typeof error.message === 'string' ? error.message : String(error);
      $('orderDecisionError').textContent = `No se pudo actualizar: ${translateError(message)}`;
      $('orderDecisionError').classList.remove('hidden');
      return;
    }
    const { data: updatedOrder, error } = updateResult;
    if (error) {
      $('orderDecisionError').textContent = `No se pudo actualizar: ${translateError(error.message)}`;
      $('orderDecisionError').classList.remove('hidden');
      return;
    }
    if (!updatedOrder) {
      $('orderDetailDialog').close();
      notify('Otro administrador ya actualizó este pedido. Se actualizará la lista.');
      loadDashboardData().catch(error => notify(`No se pudo actualizar la lista: ${translateError(error.message)}`, true));
      return;
    }
    Object.assign(order, updatedOrder);
    renderOrders();
    renderStats();
    $('orderDetailDialog').close();
    notify(status === 'approved' ? 'Pedido aprobado.' : 'Pedido rechazado.');
    if (status === 'approved' || status === 'rejected') openOrderWhatsApp(order, status === 'approved');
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
      return [key, field.type === 'range' ? Number(field.value) : field.value.trim()];
    }));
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
      notify('Pedidos actualizados.');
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
    $('products').innerHTML = visible.map(product => {
      const image = escapeHtml(product.image || product.images?.[0] || '');
      const state = product.available === false ? 'Agotado' : 'Disponible';
      return `<article class="product-row">
        <img src="${image}" alt="" onerror="this.style.visibility='hidden'">
        <div><h3>${escapeHtml(product.title || 'Sin nombre')}<span class="badge ${product.available === false ? 'off' : ''}">${state}</span></h3>
        <p class="product-meta">${escapeHtml(product.category || 'Sin categoría')} · $${Number(product.price || 0).toLocaleString('en-US')}</p></div>
        <div class="row-actions"><button class="small-button" data-edit="${escapeHtml(product.id)}" type="button">Editar</button>
        <button class="small-button danger" data-delete="${escapeHtml(product.id)}" type="button">Eliminar</button></div>
      </article>`;
    }).join('');
  }

  async function loadProducts() {
    const { data, error } = await client.from('products').select('id,data').order('created_at', { ascending: false });
    if (error) throw error;
    products = (data || []).map(productData);
    renderStats();
    renderProducts();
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
    $('productId').value = product.id || '';
    $('title').value = product.title || '';
    $('category').value = product.category || '';
    $('price').value = product.price ?? '';
    $('oldPrice').value = product.oldPrice ?? '';
    $('image').value = product.image || product.images?.[0] || '';
    $('imageFiles').value = '';
    pastedProductImages = [];
    updateProductImageStatus();
    $('description').value = product.description || '';
    $('material').value = product.material || '';
    $('height').value = product.height ?? '';
    $('width').value = product.width ?? '';
    $('length').value = product.length ?? '';
    $('unit').value = product.unit || 'cm';
    $('quantity').value = product.quantity ?? '';
    $('extraMeasures').value = product.extraMeasures
      || (product.height == null && product.width == null && product.length == null ? product.measures || '' : '');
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
    refreshComboProductOptions();
    updateProductFormMode();
  }

  function openProduct(product) {
    fillForm(product);
    $('productDialog').showModal();
  }

  function updateProductImageStatus() {
    const count = $('imageFiles').files.length + pastedProductImages.length;
    $('imagePasteStatus').textContent = count
      ? `${count} ${count === 1 ? 'imagen lista' : 'imágenes listas'} para subir.`
      : 'Aún no hay imágenes seleccionadas.';
  }

  async function uploadProductImages(id, files) {
    const urls = [];
    for (const file of files) {
      if (!file.type.startsWith('image/')) {
        throw new Error(`${file.name} no es una imagen válida.`);
      }
      if (file.size > 10 * 1024 * 1024) {
        throw new Error(`${file.name} supera el límite de 10 MB.`);
      }
      const extension = file.name.includes('.') ? file.name.split('.').pop().toLowerCase() : 'jpg';
      const path = `${id}/${Date.now()}-${crypto.randomUUID()}.${extension}`;
      const { error } = await client.storage.from('products').upload(path, file, {
        cacheControl: '3600',
        upsert: false
      });
      if (error) throw error;
      const { data } = client.storage.from('products').getPublicUrl(path);
      urls.push(data.publicUrl);
    }
    return urls;
  }

  async function saveProduct(event) {
    event.preventDefault();
    const category = $('category').value;
    const isLaser = category === 'grabados-laser';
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
    const image = $('image').value.trim();
    const files = [...$('imageFiles').files, ...pastedProductImages];
    const existingProduct = products.find(product => product.id === id);
    const existingImages = existingProduct?.images?.length
      ? existingProduct.images
      : existingProduct?.image ? [existingProduct.image] : [];
    let uploadedImages = [];
    $('formError').classList.add('hidden');
    try {
      uploadedImages = await uploadProductImages(id, files);
    } catch (error) {
      $('formError').textContent = `No se pudo subir la imagen: ${translateError(error.message)}`;
      $('formError').classList.remove('hidden');
      return;
    }
    const images = image
      ? [image, ...existingImages.filter(url => url !== image), ...uploadedImages]
      : [...existingImages, ...uploadedImages];
    const extraMeasures = $('extraMeasures').value.trim();
    const dimensions = isLaser
      ? `Largo: ${length} ${unit} · Ancho: ${width} ${unit} · Cantidad: ${quantity}`
      : `Largo: ${length} ${unit} · Ancho: ${width} ${unit} · Alto: ${height} ${unit}`;
    const measures = extraMeasures ? `${dimensions} · ${extraMeasures}` : dimensions;
    const data = {
      id, title: $('title').value.trim(), category,
      price: Number($('price').value), oldPrice: $('oldPrice').value ? Number($('oldPrice').value) : null,
      image: images[0] || '', images, tags, available: $('available').checked,
      description: $('description').value.trim(), material: $('material').value.trim(),
      height, width, length, unit, quantity,
      extraMeasures,
      measures,
      isCombo,
      comboMode: isCombo ? comboMode : '',
      comboItems: isCombo ? productComboItems.map(item => ({ ...item })) : [],
      shipping: $('shipping').value.trim()
    };
    const { error } = await client.from('products').upsert({ id, data }, { onConflict: 'id' });
    if (error) {
      $('formError').textContent = `No se pudo guardar: ${translateError(error.message)}`;
      $('formError').classList.remove('hidden');
      return;
    }
    $('productDialog').close();
    await loadProducts();
    notify('Producto guardado correctamente.');
  }

  async function deleteProduct(id) {
    const product = products.find(item => item.id === id);
    if (!product || !window.confirm(`¿Eliminar "${product.title || 'este producto'}"?`)) return;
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
  $('imageFiles').addEventListener('change', updateProductImageStatus);
  $('productForm').addEventListener('paste', event => {
    const files = Array.from(event.clipboardData?.items || [])
      .filter(item => item.type.startsWith('image/'))
      .map(item => item.getAsFile())
      .filter(Boolean);
    if (!files.length) return;
    event.preventDefault();

    const validFiles = files.filter(file => file.size <= 10 * 1024 * 1024);
    const invalidFiles = files.filter(file => file.size > 10 * 1024 * 1024);
    pastedProductImages.push(...validFiles);
    updateProductImageStatus();
    if (invalidFiles.length) {
      $('imagePasteStatus').textContent += ` No se pudieron pegar ${invalidFiles.length} ${invalidFiles.length === 1 ? 'imagen' : 'imágenes'}: máximo 10 MB por archivo.`;
    }
  });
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
  $('cancelDialog').addEventListener('click', () => $('productDialog').close());
  $('closeDialog').addEventListener('click', () => $('productDialog').close());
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
    const status = select.value;
    const data = { ...(order.data || {}), status };
    let updateResult;
    try {
      updateResult = await client
        .from('orders')
        .update({ status, data })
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
    renderOrders();
    renderStats();
    notify('Estado del pedido actualizado.');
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
  $('closeOrderDialog').addEventListener('click', () => $('orderDetailDialog').close());
  $('orderDecisionForm').addEventListener('submit', event => {
    event.preventDefault();
    saveOrderDecision('approved');
  });
  $('rejectOrderBtn').addEventListener('click', () => saveOrderDecision('rejected'));
  $('completeOrderBtn').addEventListener('click', () => saveOrderDecision('completed'));
  $('adminReviews').addEventListener('click', async event => {
    const button = event.target.closest('[data-delete-review]');
    if (!button || !window.confirm('¿Eliminar esta reseña?')) return;
    const { error } = await client.from('reviews').delete().eq('id', button.dataset.deleteReview);
    if (error) { notify(`No se pudo eliminar: ${translateError(error.message)}`, true); return; }
    reviews = reviews.filter(review => review.id !== button.dataset.deleteReview);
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
  $('products').addEventListener('click', event => {
    const edit = event.target.closest('[data-edit]');
    const remove = event.target.closest('[data-delete]');
    if (edit) openProduct(products.find(product => product.id === edit.dataset.edit));
    if (remove) deleteProduct(remove.dataset.delete);
  });
  initialize().catch(error => {
    console.error('Error al iniciar administración:', error);
    show('loginView');
    $('loginError').textContent = 'No se pudo conectar con Supabase.';
    $('loginError').classList.remove('hidden');
  });
})();
