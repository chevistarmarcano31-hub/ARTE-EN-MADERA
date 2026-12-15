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
  let orderChannel = null;

  const DEFAULT_SETTINGS = {
    heroBadge: 'Hecho a mano',
    heroTitle: 'Arte en <em>madera</em> para tu hogar',
    heroDescription: 'Piezas únicas elaboradas por Enrique Marcano con maderas nobles.',
    heroButtonText: 'Hacer cotización',
    heroImage: 'hero.jpg',
    catalogEyebrow: 'Colección',
    catalogTitle: 'Productos destacados',
    aboutEyebrow: 'Historia',
    aboutTitle: 'Pasión por la carpintería',
    aboutDescription: '',
    footerDescription: 'Muebles y decoración en madera natural.',
    contactName: 'Enrique Marcano',
    contactPhone: '0416-4961565',
    contactPhoneRaw: '+584269899285',
    contactLocation: 'El Manglillo, Península de Macanao',
    whatsappNumber: '584269899285',
    instagramUrl: 'https://www.instagram.com/arte_en_madera18/',
    facebookUrl: 'https://www.facebook.com/enriquejavier.marcanomarin?locale=es_LA',
    tiktokUrl: 'https://www.tiktok.com/@arte.en.madera.18?lang=es-419'
  };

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
        `<p>${escapeHtml(item.title)} × ${Number(item.quantity) || 1} · $${Number(item.price || 0).toLocaleString('en-US')}</p>`
      ).join('');
      const total = custom
        ? Number(order.total || data.total || 0)
        : (data.items || []).reduce((sum, item) => sum + Number(item.price || 0) * (Number(item.quantity) || 1), 0);
      const status = order.status || data.status || 'pending';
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
          <p><strong>Total: $${total.toLocaleString('en-US')} · ${statusLabels[status] || status}</strong></p>
        </div>
        <div class="data-actions">
          ${custom
            ? `<button class="button primary" data-review-order="${escapeHtml(order.id)}" type="button">Revisar pedido</button>`
            : `<select class="status-select" data-order-status="${escapeHtml(order.id)}" aria-label="Estado del pedido">
                ${['pending', 'approved', 'rejected', 'completed'].map(value =>
                  `<option value="${value}" ${status === value ? 'selected' : ''}>${statusLabels[value]}</option>`
                ).join('')}
              </select>`}
        </div>
      </article>`;
    }).join('') || '<p class="empty">No hay pedidos registrados.</p>';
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
    $('completeOrderBtn').hidden = order.status !== 'approved';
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
    const { error } = await client.from('orders').update({ ...values, data }).eq('id', id);
    if (error) {
      $('orderDecisionError').textContent = `No se pudo actualizar: ${translateError(error.message)}`;
      $('orderDecisionError').classList.remove('hidden');
      return;
    }
    Object.assign(order, values, { data, total: Math.max(0, values.base_amount + values.shipping - values.discount) });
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
          <h3>${escapeHtml(data.name || 'Cliente')} · ${'★'.repeat(Number(data.stars) || 0)}</h3>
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
    settings = { ...DEFAULT_SETTINGS, ...data };
    const fields = {
      siteHeroBadge: 'heroBadge', siteHeroTitle: 'heroTitle',
      siteHeroDescription: 'heroDescription', siteHeroButtonText: 'heroButtonText',
      siteHeroImage: 'heroImage', siteCatalogEyebrow: 'catalogEyebrow',
      siteCatalogTitle: 'catalogTitle', siteAboutEyebrow: 'aboutEyebrow',
      siteAboutTitle: 'aboutTitle', siteAboutDescription: 'aboutDescription',
      siteFooterDescription: 'footerDescription', siteContactName: 'contactName',
      siteContactPhone: 'contactPhone', siteContactPhoneRaw: 'contactPhoneRaw',
      siteContactLocation: 'contactLocation', siteWhatsappNumber: 'whatsappNumber',
      siteInstagramUrl: 'instagramUrl', siteFacebookUrl: 'facebookUrl',
      siteTiktokUrl: 'tiktokUrl'
    };
    Object.entries(fields).forEach(([id, key]) => { $(id).value = settings[key] || ''; });
  }

  function collectSettings() {
    const fields = {
      siteHeroBadge: 'heroBadge', siteHeroTitle: 'heroTitle',
      siteHeroDescription: 'heroDescription', siteHeroButtonText: 'heroButtonText',
      siteHeroImage: 'heroImage', siteCatalogEyebrow: 'catalogEyebrow',
      siteCatalogTitle: 'catalogTitle', siteAboutEyebrow: 'aboutEyebrow',
      siteAboutTitle: 'aboutTitle', siteAboutDescription: 'aboutDescription',
      siteFooterDescription: 'footerDescription', siteContactName: 'contactName',
      siteContactPhone: 'contactPhone', siteContactPhoneRaw: 'contactPhoneRaw',
      siteContactLocation: 'contactLocation', siteWhatsappNumber: 'whatsappNumber',
      siteInstagramUrl: 'instagramUrl', siteFacebookUrl: 'facebookUrl',
      siteTiktokUrl: 'tiktokUrl'
    };
    return Object.fromEntries(Object.entries(fields).map(([id, key]) => [key, $(id).value.trim()]));
  }

  async function loadDashboardData() {
    const [settingsResult, ordersResult, reviewsResult, usersResult] = await Promise.all([
      client.from('site_settings').select('data').eq('key', 'main').maybeSingle(),
      client.from('orders').select('id,user_id,customer_name,phone,piece_type,measures,material,description,budget,status,base_amount,shipping,discount,total,admin_notes,reject_reason,reference_files,data,created_at').order('created_at', { ascending: false }),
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

  function fillForm(product = {}) {
    $('productId').value = product.id || '';
    $('title').value = product.title || '';
    $('category').value = product.category || '';
    $('price').value = product.price ?? '';
    $('oldPrice').value = product.oldPrice ?? '';
    $('image').value = product.image || product.images?.[0] || '';
    $('description').value = product.description || '';
    $('material').value = product.material || '';
    $('measures').value = product.measures || '';
    $('shipping').value = product.shipping || '';
    $('available').checked = product.available !== false;
    $('tagNew').checked = (product.tags || []).includes('nuevo');
    $('tagOffer').checked = (product.tags || []).includes('oferta');
    $('tagFeatured').checked = (product.tags || []).includes('destacado');
    $('dialogTitle').textContent = product.id ? 'Editar producto' : 'Nuevo producto';
    $('formError').classList.add('hidden');
  }

  function openProduct(product) {
    fillForm(product);
    $('productDialog').showModal();
  }

  async function saveProduct(event) {
    event.preventDefault();
    const id = $('productId').value || `product-${Date.now()}`;
    const tags = [];
    if ($('tagNew').checked) tags.push('nuevo');
    if ($('tagOffer').checked) tags.push('oferta');
    if ($('tagFeatured').checked) tags.push('destacado');
    const image = $('image').value.trim();
    const data = {
      id, title: $('title').value.trim(), category: $('category').value,
      price: Number($('price').value), oldPrice: $('oldPrice').value ? Number($('oldPrice').value) : null,
      image, images: image ? [image] : [], tags, available: $('available').checked,
      description: $('description').value.trim(), material: $('material').value.trim(),
      measures: $('measures').value.trim(), shipping: $('shipping').value.trim()
    };
    $('formError').classList.add('hidden');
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
    if (!supabase || !config?.url || config.url.includes('TU-PROYECTO')) {
      show('loginView');
      $('loginError').textContent = 'Configura Supabase antes de usar el panel.';
      $('loginError').classList.remove('hidden');
      return;
    }
    client = supabase.createClient(config.url, config.anonKey);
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
    notify('Contenido de la página actualizado.');
  });
  $('resetSettings').addEventListener('click', () => {
    fillSettings(DEFAULT_SETTINGS);
    notify('Valores restaurados en el formulario.');
  });
  $('adminOrders').addEventListener('change', async event => {
    const select = event.target.closest('[data-order-status]');
    if (!select) return;
    const order = orders.find(item => item.id === select.dataset.orderStatus);
    if (!order) return;
    const data = { ...(order.data || {}), status: select.value };
    const { error } = await client.from('orders').update({ status: select.value, data }).eq('id', order.id);
    if (error) { notify(`No se pudo actualizar: ${translateError(error.message)}`, true); return; }
    order.data = data;
    notify('Estado del pedido actualizado.');
  });
  $('adminOrders').addEventListener('click', event => {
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
