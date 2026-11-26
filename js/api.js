/* Shared same-origin client. Authentication remains in HttpOnly cookies. */
window.Vy = {
  async request(path, options = {}) {
    const response = await fetch('/api' + path, {
      credentials: 'same-origin', ...options,
      headers: { 'Content-Type': 'application/json', ...options.headers },
      body: options.body === undefined ? undefined : JSON.stringify(options.body)
    });
    const data = await response.json().catch(() => ({}));
    if (!response.ok) {
      const detail = typeof data.detail === 'string' ? data.detail :
        Array.isArray(data.detail) ? data.detail.map(x => x.msg).join('; ') : 'Không thể hoàn tất yêu cầu.';
      const error = new Error(detail); error.status = response.status; throw error;
    }
    return data;
  },
  money: value => Number(value || 0).toLocaleString('vi-VN', { style: 'currency', currency: 'VND' }),
  escape: value => String(value ?? '').replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c])),
  image(value) { return /^(\.?\/?assets\/|\/assets\/|https?:\/\/)/i.test(value || '') ? this.escape(value) : '/assets/img/blank-image.png'; },
  statuses: { pending: 'Chờ xác nhận', confirmed: 'Đã xác nhận', shipping: 'Đang giao', completed: 'Hoàn thành', cancelled: 'Đã hủy' },
  notify(message, error = false) {
    const box = document.querySelector('#notice'); box.textContent = message; box.className = error ? 'notice error' : 'notice';
    box.hidden = false; clearTimeout(this.noticeTimer); this.noticeTimer = setTimeout(() => { box.hidden = true; }, 6500);
  },
  async action(button, fn) {
    if (button?.disabled) return;
    if (button) button.disabled = true;
    try { await fn(); } catch (error) { this.notify(error.message, true); }
    finally { if (button) button.disabled = false; }
  },
  orderMarkup(order) {
    const e = this.escape, m = this.money;
    return `<article class="order"><div class="between"><h3>${e(order.code || '#' + order.id)}</h3><span class="badge ${e(order.status)}">${e(this.statuses[order.status] || order.status)}</span></div><p class="muted">${e(new Date(order.created_at).toLocaleString('vi-VN'))}</p><p>${e(order.recipient_name)} · ${e(order.phone)}</p><p>${e(order.address)}</p>${order.note ? `<p>Ghi chú: ${e(order.note)}</p>` : ''}<ul class="order-items">${(order.items || []).map(item => `<li>${e(item.title)} × ${e(item.quantity)} <strong>${m(item.line_total ?? item.price * item.quantity)}</strong></li>`).join('')}</ul><div class="between"><strong>${m(order.total)}</strong><span>${order.payment_method === 'demo' ? 'Thanh toán mô phỏng' : 'Trả khi nhận hàng'} · ${order.payment_status === 'paid' ? 'Đã thanh toán' : 'Chưa thanh toán'}</span></div>`;
  }
};
