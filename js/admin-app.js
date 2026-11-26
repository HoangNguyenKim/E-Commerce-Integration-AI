/* Administration UI follows docs/backend-contract.json. */
(() => {
  'use strict';
  const A = window.Vy, e = A.escape, m = A.money;
  document.documentElement.lang = 'vi';
  document.querySelectorAll('link[rel="stylesheet"]').forEach(x => x.remove());
  const css = document.createElement('link'); css.rel = 'stylesheet'; css.href = '/assets/css/app.css'; document.head.append(css);
  document.body.innerHTML = `<header class="topbar"><a class="brand" href="/"><img src="/assets/img/vy-food.png" alt="Vy Food"></a><strong>Quản trị cửa hàng</strong><div class="header-actions"><span id="admin-name"></span><a class="button" href="/">Cửa hàng ↗</a><button id="logout" hidden>Đăng xuất</button></div></header><div id="notice" class="notice" role="status" hidden></div>
  <main class="shell"><section id="admin-gate" class="gate"><span class="eyebrow">VY FOOD · QUẢN TRỊ</span><h1>Đăng nhập quản trị</h1><p class="muted">Sử dụng tài khoản có quyền quản trị để quản lý cửa hàng.</p><form id="admin-login" class="stack"><label>Email<input name="email" type="email" required autocomplete="username"></label><label>Mật khẩu<input name="password" type="password" required autocomplete="current-password"></label><p id="login-error" class="form-error" role="alert"></p><button class="primary">Đăng nhập</button></form></section>
  <section id="admin-workspace" hidden><div class="section-heading"><div><span class="eyebrow">KHÔNG GIAN QUẢN LÝ</span><h1>Xin chào, quản trị viên</h1></div><button id="refresh-admin">↻ Làm mới dữ liệu</button></div><nav class="tabs"><button class="active" data-tab="dashboard">Tổng quan</button><button data-tab="products">Sản phẩm</button><button data-tab="categories">Danh mục</button><button data-tab="orders">Đơn hàng</button></nav>
  <section id="dashboard-panel"><div id="dashboard" class="metrics"></div><div class="panel"><h2>Vận hành cửa hàng</h2><p class="muted">Quản lý thực đơn, cập nhật tồn kho và xử lý đơn hàng trong các mục phía trên.</p><p>Quy trình đơn hàng: Chờ xác nhận → Đã xác nhận → Đang giao → Hoàn thành.</p><p>Chỉ các đơn đang chờ hoặc đã xác nhận mới có thể hủy.</p></div></section>
  <section id="products-panel" hidden><div class="section-heading"><h2>Thực đơn & tồn kho</h2><button id="new-product" class="primary">+ Thêm món</button></div><form id="product-filter" class="filters"><input name="q" type="search" placeholder="Tìm sản phẩm" aria-label="Tìm sản phẩm"><select name="category_id" id="admin-category-filter" aria-label="Danh mục"><option value="">Tất cả danh mục</option></select><button class="primary">Tìm kiếm</button></form><div class="table-wrap"><table><thead><tr><th>Món ăn</th><th>Danh mục</th><th>Giá</th><th>Tồn kho</th><th>Hiển thị</th><th>Thao tác</th></tr></thead><tbody id="admin-products"></tbody></table></div><div id="admin-pagination" class="pagination"></div></section>
  <section id="categories-panel" hidden><div class="section-heading"><h2>Danh mục món ăn</h2></div><form id="category-form" class="filters"><input name="name" required maxlength="120" placeholder="Tên danh mục mới" aria-label="Tên danh mục"><button class="primary">+ Thêm danh mục</button></form><div id="admin-categories" class="panel"></div></section>
  <section id="orders-panel" hidden><div class="section-heading"><h2>Quản lý đơn hàng</h2><select id="status-filter" aria-label="Lọc trạng thái"><option value="">Tất cả trạng thái</option>${Object.entries(A.statuses).map(([key,value]) => `<option value="${key}">${value}</option>`).join('')}</select></div><input id="order-search" type="search" placeholder="Tìm mã đơn, tên hoặc số điện thoại" aria-label="Tìm đơn hàng"><div id="admin-orders"></div></section></section></main>
  <dialog id="product-editor"><div class="dialog-heading"><h2 id="editor-title">Thêm món</h2><button data-close="product-editor" aria-label="Đóng">×</button></div><form id="product-form" class="stack"><input name="id" type="hidden"><label>Tên món<input name="title" required maxlength="200"></label><label>Danh mục<select id="editor-category" name="category_id" required></select></label><div class="form-columns"><label>Giá (VND)<input name="price" type="number" min="0" step="1" required></label><label>Tồn kho<input name="stock" type="number" min="0" step="1" required></label></div><label>Đường dẫn hình ảnh<input name="img" placeholder="/assets/img/products/ten-mon.jpeg" maxlength="1000"></label><label>Mô tả<textarea name="desc" maxlength="5000"></textarea></label><label class="checkbox-label"><input name="active" type="checkbox" checked> Hiển thị trên cửa hàng</label><p id="product-error" class="form-error" role="alert"></p><button class="primary">Lưu sản phẩm</button></form></dialog>`;
  const $ = x => document.querySelector(x);
  let products = [], categories = [], orders = [], page = 1, productRequest = 0;
  const transitions = { pending:['confirmed','cancelled'], confirmed:['shipping','cancelled'], shipping:['completed'], completed:[], cancelled:[] };
  async function dashboard() {
    const d = await A.request('/admin/dashboard');
    $('#dashboard').innerHTML = [['Tài khoản', d.total_users], ['Sản phẩm',d.total_products], ['Đơn hàng',d.total_orders], ['Chờ xác nhận',d.pending_orders], ['Doanh thu',m(d.total_revenue)]].map(([label,value]) => `<article class="metric"><span>${label}</span><strong>${e(value)}</strong></article>`).join('');
  }
  async function loadCategories() {
    categories = await A.request('/categories');
    const options = categories.map(c => `<option value="${c.id}">${e(c.name)}</option>`).join('');
    const previous = $('#admin-category-filter').value;
    $('#admin-category-filter').innerHTML = '<option value="">Tất cả danh mục</option>' + options; $('#admin-category-filter').value = previous;
    $('#editor-category').innerHTML = options;
    $('#admin-categories').innerHTML = categories.map(c => `<form class="category-row" data-category-form="${c.id}"><input name="name" required maxlength="120" value="${e(c.name)}" aria-label="Tên danh mục"><button>Lưu tên</button><button type="button" class="danger" data-delete-category="${c.id}">Xóa</button></form>`).join('') || '<p class="empty">Chưa có danh mục. Thêm danh mục trước khi tạo món.</p>';
  }
  async function loadProducts(nextPage = 1) {
    page = nextPage; const requestId = ++productRequest;
    const params = new URLSearchParams({page:String(page),page_size:'12'});
    for (const [key,value] of new FormData($('#product-filter'))) if(value !== '') params.set(key,value);
    const data = await A.request('/admin/products?' + params);
    if (requestId !== productRequest) return;
    products = data.items;
    $('#admin-products').innerHTML = products.map(p => `<tr><td><div class="table-product"><img loading="lazy" src="${A.image(p.img)}" alt=""><span>${e(p.title)}</span></div></td><td>${e(p.category_name)}</td><td>${m(p.price)}</td><td>${e(p.stock)}</td><td><span class="badge ${p.active ? 'completed' : 'cancelled'}">${p.active ? 'Đang bán' : 'Đã ẩn'}</span></td><td><div class="row-actions"><button data-edit="${p.id}">Sửa</button>${p.active ? `<button class="danger" data-delete="${p.id}">Ẩn món</button>` : `<button data-restore="${p.id}">Mở bán</button>`}</div></td></tr>`).join('') || '<tr><td colspan="6" class="empty">Không có sản phẩm phù hợp.</td></tr>';
    const pages = Math.ceil(data.total / data.page_size);
    $('#admin-pagination').innerHTML = pages > 1 ? `<button data-page="${page - 1}" ${page <= 1 ? 'disabled' : ''}>← Trước</button><span>Trang ${page} / ${pages} · ${data.total} sản phẩm</span><button data-page="${page + 1}" ${page >= pages ? 'disabled' : ''}>Tiếp →</button>` : `<span>${data.total} sản phẩm</span>`;
  }
  function renderOrders() {
    const status = $('#status-filter').value, query = $('#order-search').value.toLocaleLowerCase('vi-VN');
    const filtered = orders.filter(o => (!status || o.status === status) && `${o.code} ${o.recipient_name} ${o.phone}`.toLocaleLowerCase('vi-VN').includes(query));
    $('#admin-orders').innerHTML = filtered.map(o => A.orderMarkup(o) + `<div class="order-actions">${(transitions[o.status] || []).map(status => `<button data-order="${o.id}" data-status="${status}" class="${status === 'cancelled' ? 'danger' : 'primary'}">${e(A.statuses[status])}</button>`).join('')}</div></article>`).join('') || '<p class="empty">Không có đơn hàng phù hợp.</p>';
  }
  async function loadOrders() { orders = await A.request('/admin/orders'); renderOrders(); }
  async function refresh() { await Promise.all([loadCategories(),loadProducts(page),loadOrders(),dashboard()]); }
  async function authorize() {
    const user = (await A.request('/auth/me')).user;
    if (user.role !== 'admin') throw new Error('Tài khoản này không có quyền quản trị. Vui lòng đăng nhập bằng tài khoản quản trị.');
    $('#admin-gate').hidden = true; $('#admin-workspace').hidden = false; $('#admin-name').textContent = user.name; $('#logout').hidden = false;
    await refresh();
  }
  function editor(product = null) {
    const form = $('#product-form'); form.reset(); $('#product-error').textContent = '';
    form.elements.id.value = product?.id || '';
    for (const key of ['title','category_id','price','stock','img','desc']) if (product) form.elements[key].value = product[key] ?? '';
    if (!product) { form.elements.stock.value = '0'; form.elements.price.value = '0'; }
    form.elements.active.checked = product ? Boolean(product.active) : true;
    $('#editor-title').textContent = product ? 'Chỉnh sửa món ăn' : 'Thêm món mới'; $('#product-editor').showModal();
  }
  document.addEventListener('click', event => {
    const button = event.target.closest('button'); if (!button || (button.form && button.type !== 'button')) return;
    A.action(button, async () => {
      if (button.dataset.close) $('#' + button.dataset.close).close();
      else if (button.dataset.tab) {
        for (const name of ['dashboard','products','categories','orders']) $('#' + name + '-panel').hidden = name !== button.dataset.tab;
        document.querySelectorAll('[data-tab]').forEach(x => x.classList.toggle('active', x === button));
      } else if (button.dataset.page) await loadProducts(Number(button.dataset.page));
      else if (button.id === 'refresh-admin') await refresh();
      else if (button.id === 'new-product') editor();
      else if (button.dataset.edit) editor(products.find(p => p.id === Number(button.dataset.edit)));
      else if (button.dataset.delete) {
        if (!confirm('Ẩn món này khỏi cửa hàng?')) return;
        await A.request('/admin/products/' + button.dataset.delete, {method:'DELETE'}); await loadProducts(page); await dashboard();
      } else if (button.dataset.restore) {
        await A.request('/admin/products/' + button.dataset.restore, {method:'PUT',body:{active:true}}); await loadProducts(page); await dashboard();
      } else if (button.dataset.deleteCategory) {
        if (!confirm('Xóa danh mục này? Danh mục đang được dùng sẽ không thể xóa.')) return;
        await A.request('/admin/categories/' + button.dataset.deleteCategory, {method:'DELETE'}); await loadCategories();
      } else if (button.dataset.order) {
        if (!confirm('Cập nhật đơn hàng thành “' + A.statuses[button.dataset.status] + '”?')) return;
        await A.request('/admin/orders/' + button.dataset.order + '/status', {method:'PATCH',body:{status:button.dataset.status}}); await loadOrders(); await dashboard(); await loadProducts(page);
      } else if (button.id === 'logout') {
        await A.request('/auth/logout', {method:'POST'});
        try { await A.request('/auth/me'); throw new Error('Phiên đăng nhập chưa kết thúc.'); } catch(error) { if (error.status !== 401) throw error; }
        location.href = '/';
      }
    });
  });
  $('#admin-login').addEventListener('submit', event => {
    event.preventDefault(); const form = event.currentTarget;
    A.action(form.querySelector('button'), async () => {
      try { await A.request('/auth/login', {method:'POST',body:Object.fromEntries(new FormData(form))}); form.elements.password.value = ''; await authorize(); }
      catch(error) { $('#login-error').textContent = error.message; }
    });
  });
  $('#product-filter').addEventListener('submit', event => { event.preventDefault(); A.action(null, () => loadProducts()); });
  $('#product-form').addEventListener('submit', event => {
    event.preventDefault(); const form = event.currentTarget;
    A.action(form.querySelector('button.primary'), async () => {
      const fields = form.elements, id = fields.id.value;
      const body = {title:fields.title.value.trim(), desc:fields.desc.value, img:fields.img.value || '/assets/img/blank-image.png', price:Number(fields.price.value), stock:Number(fields.stock.value), category_id:Number(fields.category_id.value), active:fields.active.checked};
      try {
        const product = await A.request('/admin/products' + (id ? '/' + id : ''), {method:id ? 'PUT' : 'POST',body});
        await loadProducts(page); await dashboard(); $('#product-editor').close(); A.notify('Đã lưu ' + product.title);
      } catch(error) { $('#product-error').textContent = error.message; }
    });
  });
  $('#category-form').addEventListener('submit', event => {
    event.preventDefault(); const form = event.currentTarget;
    A.action(form.querySelector('button'), async () => { await A.request('/admin/categories', {method:'POST',body:{name:form.elements.name.value.trim()}}); await loadCategories(); form.reset(); A.notify('Đã thêm danh mục.'); });
  });
  $('#admin-categories').addEventListener('submit', event => {
    event.preventDefault(); const form = event.target;
    A.action(form.querySelector('button'), async () => { await A.request('/admin/categories/' + form.dataset.categoryForm, {method:'PUT',body:{name:form.elements.name.value.trim()}}); await loadCategories(); await loadProducts(page); A.notify('Đã cập nhật danh mục.'); });
  });
  $('#status-filter').addEventListener('change', renderOrders); $('#order-search').addEventListener('input', renderOrders);
  document.addEventListener('error', event => { if (event.target.tagName === 'IMG' && !event.target.src.endsWith('/blank-image.png')) event.target.src = '/assets/img/blank-image.png'; }, true);
  authorize().catch(error => { if (error.status !== 401) $('#login-error').textContent = error.message; });
})();
