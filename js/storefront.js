/* Customer storefront, backed exclusively by the documented API. */
(() => {
  'use strict';
  const A = window.Vy, e = A.escape, m = A.money;
  document.documentElement.lang = 'vi';
  document.querySelectorAll('link[rel="stylesheet"]').forEach(x => x.remove());
  const css = document.createElement('link'); css.rel = 'stylesheet'; css.href = '/assets/css/app.css'; document.head.append(css);
  document.body.innerHTML = `
  <header class="topbar"><a class="brand" href="/"><img src="/assets/img/vy-food.png" alt="Vy Food"></a><nav><button data-view="catalog">Thực đơn</button><button data-view="orders">Đơn của tôi</button><a id="admin-link" hidden href="/admin.html">Quản trị</a></nav><div class="header-actions"><span id="user-name"></span><button id="auth-button">Đăng nhập</button><button id="cart-button" class="primary">Giỏ hàng <span id="cart-count">0</span></button></div></header><div id="notice" role="status" class="notice" hidden></div>
  <main class="shell"><section id="catalog-view"><div class="hero"><div><span class="eyebrow">VY FOOD · BẾP NHÀ CỦA BẠN</span><h1>Món ngon sẵn sàng.<br>Bữa vui trọn vẹn.</h1><p>Khám phá thực đơn đa dạng, chọn món bạn yêu thích và để chúng tôi chuẩn bị phần còn lại.</p><a class="button primary" href="#menu">Khám phá thực đơn ↓</a></div><img src="/assets/img/banner-1.png" alt="Thực đơn Vy Food"></div><div class="perks"><span>✦ Nguyên liệu chất lượng</span><span>✦ Chế biến tận tâm</span><span>✦ Giao hàng tận nơi</span></div><div id="menu" class="section-heading"><div><span class="eyebrow">HÔM NAY ĂN GÌ?</span><h2>Thực đơn của chúng tôi</h2></div><p id="product-count" class="muted"></p></div><form id="filters" class="filters"><input type="search" name="q" placeholder="Tìm tên món ăn…" aria-label="Tìm món"><select name="category_id" id="category-filter" aria-label="Danh mục"><option value="">Tất cả danh mục</option></select><input name="min_price" type="number" min="0" placeholder="Giá từ" aria-label="Giá từ"><input name="max_price" type="number" min="0" placeholder="Giá đến" aria-label="Giá đến"><button class="primary">Tìm món</button><button type="reset">Đặt lại</button></form><div id="products" class="product-grid" aria-live="polite"></div><div id="pagination" class="pagination"></div></section><section id="orders-view" hidden><div class="section-heading"><div><span class="eyebrow">TÀI KHOẢN CỦA BẠN</span><h1>Đơn hàng của tôi</h1></div><button id="refresh-orders">Làm mới</button></div><div id="orders"></div></section></main>
  <footer><strong>Vy Food</strong><p>Bữa ngon mỗi ngày · Đặt món trực tuyến</p><a href="/#menu">Khám phá thực đơn</a></footer>
  <dialog id="auth-dialog"><div class="dialog-heading"><h2 id="auth-title">Đăng nhập</h2><button type="button" data-close="auth-dialog" aria-label="Đóng">×</button></div><form id="auth-form" class="stack"><label class="register-only" hidden>Họ và tên<input name="name" maxlength="120" autocomplete="name"></label><label class="register-only" hidden>Số điện thoại<input name="phone" type="tel" autocomplete="tel"></label><label>Email<input name="email" type="email" required autocomplete="email"></label><label>Mật khẩu<input name="password" type="password" required minlength="8" maxlength="128" autocomplete="current-password"></label><p id="auth-error" class="form-error" role="alert"></p><button class="primary" type="submit">Tiếp tục</button><button id="toggle-auth" type="button">Chưa có tài khoản? Đăng ký</button></form></dialog>
  <dialog id="product-dialog"><div class="dialog-heading"><h2>Chi tiết món</h2><button data-close="product-dialog" aria-label="Đóng">×</button></div><div id="product-detail"></div></dialog>
  <dialog id="cart-dialog" class="wide-dialog"><div class="dialog-heading"><h2>Giỏ hàng của bạn</h2><button data-close="cart-dialog" aria-label="Đóng">×</button></div><div id="cart-items"></div><div class="between cart-total"><strong>Tổng cộng</strong><strong id="cart-total"></strong></div><button id="checkout-button" class="primary full">Tiến hành đặt hàng</button></dialog>
  <dialog id="checkout-dialog"><div class="dialog-heading"><h2>Thông tin giao hàng</h2><button data-close="checkout-dialog" aria-label="Đóng">×</button></div><form id="checkout-form" class="stack"><label>Tên người nhận<input name="recipient_name" required maxlength="120" autocomplete="name"></label><label>Số điện thoại<input name="phone" type="tel" required maxlength="30" autocomplete="tel"></label><label>Địa chỉ giao hàng<textarea name="address" required maxlength="500" autocomplete="street-address"></textarea></label><label>Ghi chú<textarea name="note" maxlength="1000"></textarea></label><label>Hình thức thanh toán<select name="payment_method"><option value="cod">Thanh toán khi nhận hàng (COD)</option><option value="demo">Thanh toán mô phỏng (không thu tiền thật)</option></select></label><p class="muted">Thanh toán mô phỏng chỉ phục vụ thử nghiệm. Không nhập thông tin thẻ.</p><strong id="checkout-total"></strong><button class="primary">Xác nhận đặt hàng</button></form></dialog>`;
  const $ = selector => document.querySelector(selector);
  let user = null, register = false, cart = { items: [], total: 0 }, page = 1, catalogRequest = 0;
  function showAuth() { $('#auth-error').textContent = ''; $('#auth-dialog').showModal(); }
  function requireUser() { if (user) return true; showAuth(); return false; }
  function renderUser() {
    $('#user-name').textContent = user?.name || '';
    $('#auth-button').textContent = user ? 'Đăng xuất' : 'Đăng nhập';
    $('#admin-link').hidden = user?.role !== 'admin';
  }
  async function loadProducts(nextPage = 1) {
    page = nextPage; const requestId = ++catalogRequest;
    const params = new URLSearchParams({page: String(page), page_size: '12'});
    for (const [key, value] of new FormData($('#filters'))) if (value !== '') params.set(key, value);
    $('#products').innerHTML = '<p class="empty">Đang tải thực đơn…</p>';
    try {
      const data = await A.request('/products?' + params);
      if (requestId !== catalogRequest) return;
      $('#product-count').textContent = `${data.total} món ăn`;
      $('#products').innerHTML = data.items.map(p => `<article class="product-card"><button class="image-button" data-detail="${p.id}" aria-label="Xem ${e(p.title)}"><img loading="lazy" src="${A.image(p.img)}" alt="${e(p.title)}"></button><div class="product-info"><span class="eyebrow">${e(p.category_name)}</span><h3><button class="text-button" data-detail="${p.id}">${e(p.title)}</button></h3><p class="muted description">${e(p.desc)}</p><div class="between"><strong>${m(p.price)}</strong><button class="primary" data-add="${p.id}" ${p.stock < 1 ? 'disabled' : ''}>${p.stock < 1 ? 'Hết món' : '+ Thêm'}</button></div></div></article>`).join('') || '<p class="empty">Không tìm thấy món phù hợp. Hãy thử bộ lọc khác.</p>';
      const pages = Math.ceil(data.total / data.page_size);
      $('#pagination').innerHTML = pages > 1 ? `<button data-page="${page - 1}" ${page <= 1 ? 'disabled' : ''}>← Trước</button><span>Trang ${page} / ${pages}</span><button data-page="${page + 1}" ${page >= pages ? 'disabled' : ''}>Tiếp →</button>` : '';
    } catch (error) { if (requestId === catalogRequest) { $('#products').innerHTML = '<p class="empty">Không tải được thực đơn. Kiểm tra kết nối và thử lại.</p>'; $('#pagination').innerHTML = '<button data-page="1">Thử lại</button>'; } throw error; }
  }
  function renderCart(data) {
    cart = data;
    $('#cart-count').textContent = cart.items.reduce((sum, x) => sum + x.quantity, 0);
    $('#cart-total').textContent = m(cart.total);
    $('#checkout-button').disabled = !cart.items.length;
    $('#cart-items').innerHTML = cart.items.map(item => `<article class="cart-row"><img src="${A.image(item.img)}" alt="${e(item.title)}"><div><h3>${e(item.title)}</h3><p>${m(item.price)}</p><div class="quantity"><button data-quantity="${item.id}" data-value="${item.quantity - 1}" aria-label="Giảm số lượng" ${item.quantity <= 1 ? 'disabled' : ''}>−</button><span>${item.quantity}</span><button data-quantity="${item.id}" data-value="${item.quantity + 1}" aria-label="Tăng số lượng">+</button><button data-remove="${item.id}" class="danger">Xóa</button></div></div><strong>${m(item.line_total)}</strong></article>`).join('') || '<p class="empty">Giỏ hàng đang trống. Thêm món ngon để bắt đầu!</p>';
  }
  async function refreshCart() { renderCart(await A.request('/cart')); }
  async function loadOrders() {
    $('#orders').innerHTML = '<p class="empty">Đang tải đơn hàng…</p>';
    try {
      const orders = await A.request('/orders');
      $('#orders').innerHTML = orders.map(o => A.orderMarkup(o) + `<div class="order-actions">${['pending', 'confirmed'].includes(o.status) ? `<button class="danger" data-cancel="${o.id}">Hủy đơn</button>` : ''}${o.payment_method === 'demo' && o.payment_status !== 'paid' && o.status !== 'cancelled' ? `<button class="primary" data-pay="${o.id}">Xác nhận thanh toán mô phỏng</button>` : ''}</div></article>`).join('') || '<p class="empty">Bạn chưa có đơn hàng nào.</p>';
    } catch (error) { $('#orders').innerHTML = '<p class="empty">Không tải được đơn hàng. Bấm Làm mới để thử lại.</p>'; throw error; }
  }
  async function view(name) {
    if (name === 'orders' && !requireUser()) return;
    $('#catalog-view').hidden = name !== 'catalog'; $('#orders-view').hidden = name !== 'orders';
    if (name === 'orders') await loadOrders();
  }
  document.addEventListener('click', event => {
    const button = event.target.closest('button'); if (!button || (button.form && button.type !== 'button')) return;
    A.action(button, async () => {
      if (button.dataset.close) $('#' + button.dataset.close).close();
      else if (button.dataset.view) await view(button.dataset.view);
      else if (button.dataset.page) await loadProducts(Number(button.dataset.page));
      else if (button.dataset.detail) {
        const p = await A.request('/products/' + button.dataset.detail);
        $('#product-detail').innerHTML = `<img class="detail-image" src="${A.image(p.img)}" alt="${e(p.title)}"><h2>${e(p.title)}</h2><p>${e(p.desc)}</p><p class="muted">Còn ${e(p.stock)} phần</p><div class="between"><strong>${m(p.price)}</strong><button class="primary" data-add="${p.id}" ${p.stock < 1 ? 'disabled' : ''}>Thêm vào giỏ</button></div>`;
        $('#product-dialog').showModal();
      } else if (button.dataset.add) {
        if (!requireUser()) return;
        await A.request('/cart/items', {method:'POST',body:{product_id:Number(button.dataset.add),quantity:1}});
        await refreshCart(); A.notify('Đã thêm món vào giỏ hàng.');
      } else if (button.dataset.quantity) {
        await A.request('/cart/items/' + button.dataset.quantity, {method:'PUT',body:{quantity:Number(button.dataset.value)}}); await refreshCart();
      } else if (button.dataset.remove) {
        await A.request('/cart/items/' + button.dataset.remove, {method:'DELETE'}); await refreshCart();
      } else if (button.dataset.cancel) {
        if (!confirm('Bạn muốn hủy đơn hàng này?')) return;
        await A.request('/orders/' + button.dataset.cancel + '/cancel', {method:'POST'}); await loadOrders(); await loadProducts(page);
      } else if (button.dataset.pay) {
        if (!confirm('Xác nhận thanh toán mô phỏng? Không có tiền thật được thu.')) return;
        await A.request('/payments/' + button.dataset.pay + '/demo-confirm', {method:'POST'}); await loadOrders();
      } else if (button.id === 'cart-button') { if (requireUser()) { await refreshCart(); $('#cart-dialog').showModal(); } }
      else if (button.id === 'auth-button') {
        if (!user) showAuth(); else {
          await A.request('/auth/logout', {method:'POST'});
          try { await A.request('/auth/me'); throw new Error('Phiên đăng nhập chưa kết thúc.'); } catch (error) { if (error.status !== 401) throw error; }
          user = null; renderUser(); renderCart({items:[],total:0}); await view('catalog'); A.notify('Đã đăng xuất.');
        }
      } else if (button.id === 'toggle-auth') {
        register = !register; document.querySelectorAll('.register-only').forEach(x => x.hidden = !register);
        $('#auth-form').elements.name.required = register;
        $('#auth-form').elements.password.autocomplete = register ? 'new-password' : 'current-password';
        $('#auth-title').textContent = register ? 'Đăng ký tài khoản' : 'Đăng nhập';
        button.textContent = register ? 'Đã có tài khoản? Đăng nhập' : 'Chưa có tài khoản? Đăng ký'; $('#auth-error').textContent = '';
      } else if (button.id === 'checkout-button') {
        if (!cart.items.length) return;
        $('#cart-dialog').close(); const form = $('#checkout-form'); form.elements.recipient_name.value = user.name; form.elements.phone.value = user.phone || '';
        $('#checkout-total').textContent = 'Tổng đơn hàng: ' + m(cart.total); $('#checkout-dialog').showModal();
      } else if (button.id === 'refresh-orders') await loadOrders();
    });
  });
  $('#filters').addEventListener('submit', event => { event.preventDefault(); A.action(null, () => loadProducts()); });
  $('#filters').addEventListener('reset', () => setTimeout(() => A.action(null, () => loadProducts()), 0));
  $('#auth-form').addEventListener('submit', event => {
    event.preventDefault(); const form = event.currentTarget;
    A.action(form.querySelector('[type="submit"]'), async () => {
      $('#auth-error').textContent = '';
      try {
        const data = Object.fromEntries(new FormData(form));
        await A.request(register ? '/auth/register' : '/auth/login', {method:'POST', body:register ? data : {email:data.email,password:data.password}});
        user = (await A.request('/auth/me')).user; renderUser(); await refreshCart(); form.reset(); $('#auth-dialog').close(); A.notify('Chào mừng ' + user.name + '!');
      } catch (error) { $('#auth-error').textContent = error.message; }
    });
  });
  $('#checkout-form').addEventListener('submit', event => {
    event.preventDefault(); const form = event.currentTarget;
    A.action(form.querySelector('button.primary'), async () => {
      const created = await A.request('/orders', {method:'POST',body:Object.fromEntries(new FormData(form))});
      const order = await A.request('/orders/' + created.id);
      $('#checkout-dialog').close(); form.reset(); await refreshCart(); await view('orders'); A.notify('Đã đặt đơn ' + (order.code || order.id));
    });
  });
  document.addEventListener('error', event => { if (event.target.tagName === 'IMG' && !event.target.src.endsWith('/blank-image.png')) event.target.src = '/assets/img/blank-image.png'; }, true);
  async function init() {
    await Promise.all([
      A.action(null, async () => { const categories = await A.request('/categories'); $('#category-filter').innerHTML += categories.map(c => `<option value="${c.id}">${e(c.name)}</option>`).join(''); }),
      A.action(null, () => loadProducts()),
      A.action(null, async () => { try { user = (await A.request('/auth/me')).user; renderUser(); await refreshCart(); } catch (error) { if (error.status !== 401) throw error; } })
    ]);
  }
  init();
})();
