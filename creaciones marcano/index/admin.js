(() => {
  'use strict';

  const config = window.SUPABASE_CONFIG;
  const supabase = window.supabase;
  const $ = id => document.getElementById(id);
  const views = ['loadingView', 'loginView', 'deniedView', 'adminView'];
  let client;
  let products = [];
  let laserMedia = [];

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
    if (text.includes('invalid login')) return 'Correo o contraseña incorrectos.';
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

  function renderLaserMedia() {
    $('laserMediaList').innerHTML = laserMedia.map(item => {
      const preview = item.type === 'video'
        ? `<video class="media-preview" src="${escapeHtml(item.url)}" muted preload="metadata"></video>`
        : `<img class="media-preview" src="${escapeHtml(item.url)}" alt="" onerror="this.style.visibility='hidden'">`;
      return `<article class="media-row">
        ${preview}
        <div>
          <h3>${item.type === 'video' ? 'Video' : 'Imagen'} · Orden ${Number(item.position) || 1}</h3>
          <p>${escapeHtml(item.url)}</p>
          <p>${Number(item.duration) || 5} segundos · ${item.active ? 'Visible' : 'Oculto'}</p>
        </div>
        <div class="row-actions">
          <button class="small-button" data-edit-media="${escapeHtml(item.id)}" type="button">Editar</button>
          <button class="small-button danger" data-delete-media="${escapeHtml(item.id)}" type="button">Eliminar</button>
        </div>
      </article>`;
    }).join('') || '<p class="empty">No hay archivos configurados.</p>';
  }

  async function loadLaserMedia() {
    const { data, error } = await client
      .from('laser_media')
      .select('id, url, type, duration, position, active')
      .order('position', { ascending: true })
      .order('created_at', { ascending: true });
    if (error) throw error;
    laserMedia = data || [];
    renderLaserMedia();
  }

  function resetLaserMediaForm() {
    $('laserMediaForm').reset();
    $('laserMediaId').value = '';
    $('laserMediaDuration').value = 5;
    $('laserMediaPosition').value = laserMedia.length + 1;
    $('laserMediaActive').checked = true;
    $('laserMediaError').classList.add('hidden');
  }

  function editLaserMedia(id) {
    const item = laserMedia.find(media => media.id === id);
    if (!item) return;
    $('laserMediaId').value = item.id;
    $('laserMediaUrl').value = item.url;
    $('laserMediaType').value = item.type;
    $('laserMediaDuration').value = item.duration;
    $('laserMediaPosition').value = item.position;
    $('laserMediaActive').checked = item.active;
    $('laserMediaError').classList.add('hidden');
    $('laserMediaForm').scrollIntoView({ behavior: 'smooth', block: 'start' });
  }

  async function saveLaserMedia(event) {
    event.preventDefault();
    const id = $('laserMediaId').value || crypto.randomUUID();
    const data = {
      id,
      url: $('laserMediaUrl').value.trim(),
      type: $('laserMediaType').value,
      duration: Number($('laserMediaDuration').value),
      position: Number($('laserMediaPosition').value),
      active: $('laserMediaActive').checked
    };
    $('laserMediaError').classList.add('hidden');
    const { error } = await client.from('laser_media').upsert(data, { onConflict: 'id' });
    if (error) {
      $('laserMediaError').textContent = `No se pudo guardar: ${translateError(error.message)}`;
      $('laserMediaError').classList.remove('hidden');
      return;
    }
    resetLaserMediaForm();
    await loadLaserMedia();
    notify('Archivo de la galería guardado correctamente.');
  }

  async function deleteLaserMedia(id) {
    if (!window.confirm('¿Eliminar este archivo de la galería?')) return;
    const { error } = await client.from('laser_media').delete().eq('id', id);
    if (error) {
      notify(`No se pudo eliminar: ${translateError(error.message)}`, true);
      return;
    }
    await loadLaserMedia();
    resetLaserMediaForm();
    notify('Archivo eliminado.');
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
  }

  async function applySession(session) {
    if (!session?.user) { show('loginView'); return; }
    const { data, error } = await client.from('profiles').select('role').eq('id', session.user.id).single();
    if (error) throw error;
    if (data?.role !== 'root') { show('deniedView'); return; }
    show('adminView');
    await loadProducts();
    await loadLaserMedia();
    resetLaserMediaForm();
  }

  $('loginForm').addEventListener('submit', async event => {
    event.preventDefault();
    $('loginError').classList.add('hidden');
    const { error } = await client.auth.signInWithPassword({ email: $('email').value.trim(), password: $('password').value });
    if (error) { $('loginError').textContent = 'Correo o contraseña incorrectos.'; $('loginError').classList.remove('hidden'); }
  });
  $('logout').addEventListener('click', () => client.auth.signOut());
  $('deniedLogout').addEventListener('click', () => client.auth.signOut());
  $('newProduct').addEventListener('click', () => openProduct());
  $('productForm').addEventListener('submit', saveProduct);
  $('cancelDialog').addEventListener('click', () => $('productDialog').close());
  $('closeDialog').addEventListener('click', () => $('productDialog').close());
  $('search').addEventListener('input', renderProducts);
  $('availabilityFilter').addEventListener('change', renderProducts);
  $('laserMediaForm').addEventListener('submit', saveLaserMedia);
  $('cancelLaserMedia').addEventListener('click', resetLaserMediaForm);
  $('laserMediaList').addEventListener('click', event => {
    const edit = event.target.closest('[data-edit-media]');
    const remove = event.target.closest('[data-delete-media]');
    if (edit) editLaserMedia(edit.dataset.editMedia);
    if (remove) deleteLaserMedia(remove.dataset.deleteMedia);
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
