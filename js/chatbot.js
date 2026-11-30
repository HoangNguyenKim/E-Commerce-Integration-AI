/**
 * Vy Food AI Chatbot Widget
 * Kết nối frontend Vy Food (storefront API) với RAG Chatbot API.
 * Hỗ trợ gợi ý món ăn, xem chi tiết và thêm trực tiếp vào giỏ hàng.
 */
(function () {
    'use strict';

    const API_URL = window.VYFOOD_CHATBOT_URL || 'http://localhost:8000/api/chat';

    // ── Đảm bảo CSS & Icon luôn có mặt sau khi storefront.js khởi tạo DOM ──
    function ensureStylesheet(href) {
        const exists = Array.from(document.querySelectorAll('link[rel="stylesheet"]'))
            .some(link => link.getAttribute('href') && link.getAttribute('href').includes(href));
        if (!exists) {
            const link = document.createElement('link');
            link.rel = 'stylesheet';
            link.href = href;
            document.head.appendChild(link);
        }
    }

    ensureStylesheet('/assets/font/font-awesome-pro-v6-6.2.0/css/all.min.css');
    ensureStylesheet('/assets/css/chatbot.css');

    // ── Đảm bảo DOM Widget tồn tại ─────────────────────────────────────────
    if (!document.getElementById('chatbot-fab')) {
        const wrapper = document.createElement('div');
        wrapper.innerHTML = `
            <button type="button" class="chatbot-fab" id="chatbot-fab" title="Chat với AI" aria-label="Chat với trợ lý AI Vy Food">
                <span class="fab-open"><i class="fa-regular fa-message-bot"></i></span>
                <span class="fab-close"><i class="fa-regular fa-xmark"></i></span>
            </button>
            <div class="chatbot-window" id="chatbot-window" role="region" aria-label="Trợ lý AI Vy Food">
                <div class="chatbot-header">
                    <div class="chatbot-avatar"><i class="fa-regular fa-robot"></i></div>
                    <div class="chatbot-header-info">
                        <h4>Vy Food AI</h4>
                        <p>Trợ lý tư vấn món ăn</p>
                    </div>
                </div>
                <div class="chatbot-messages" id="chatbot-messages"></div>
                <div class="chatbot-input">
                    <input type="text" id="chatbot-input" placeholder="Hỏi về món ăn..." autocomplete="off">
                    <button type="button" id="chatbot-send" title="Gửi" aria-label="Gửi tin nhắn"><i class="fa-regular fa-paper-plane-top"></i></button>
                </div>
            </div>
        `;
        while (wrapper.firstElementChild) {
            document.body.appendChild(wrapper.firstElementChild);
        }
    }

    // ── DOM refs ───────────────────────────────────────────────────────────
    const fab = document.getElementById('chatbot-fab');
    const win = document.getElementById('chatbot-window');
    const msgContainer = document.getElementById('chatbot-messages');
    const inputEl = document.getElementById('chatbot-input');
    const sendBtn = document.getElementById('chatbot-send');

    let isOpen = false;
    let isSending = false;
    let catalogCache = null;
    let catalogPromise = null;

    // ── Toggle ─────────────────────────────────────────────────────────────
    fab.addEventListener('click', (e) => {
        e.stopPropagation();
        isOpen = !isOpen;
        fab.classList.toggle('active', isOpen);
        win.classList.toggle('open', isOpen);
        if (isOpen) {
            inputEl.focus();
            loadCatalogProducts();
            if (msgContainer.children.length === 0) {
                appendBotMessage('Xin chào! 👋 Tôi là trợ lý AI của Vy Food. Bạn muốn tìm món gì hôm nay?');
            }
        }
    });

    // ── Send ───────────────────────────────────────────────────────────────
    sendBtn.addEventListener('click', (e) => {
        e.stopPropagation();
        sendMessage();
    });

    inputEl.addEventListener('keydown', (e) => {
        if (e.key === 'Enter' && !e.shiftKey) {
            e.preventDefault();
            sendMessage();
        }
    });

    async function sendMessage() {
        const text = inputEl.value.trim();
        if (!text || isSending) return;

        appendUserMessage(text);
        inputEl.value = '';
        isSending = true;
        sendBtn.disabled = true;

        const typingEl = showTyping();

        try {
            const res = await fetch(API_URL, {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ message: text }),
            });

            if (!res.ok) throw new Error('Server error: ' + res.status);
            const data = await res.json();

            removeTyping(typingEl);
            await appendBotMessage(data.reply || '', data.suggested_products || []);
        } catch (err) {
            removeTyping(typingEl);
            await appendBotMessage('Xin lỗi, hiện tại trợ lý AI chưa phản hồi (hãy kiểm tra server RAG Chatbot tại cổng 8000). 😔');
            console.error('Chatbot error:', err);
        } finally {
            isSending = false;
            sendBtn.disabled = false;
            inputEl.focus();
        }
    }

    // ── Render Messages ────────────────────────────────────────────────────
    function appendUserMessage(text) {
        const div = document.createElement('div');
        div.className = 'chat-msg user';
        div.innerHTML = `
            <div class="chat-msg-avatar"><i class="fa-regular fa-user"></i></div>
            <div class="chat-msg-bubble">${escapeHtml(text)}</div>
        `;
        msgContainer.appendChild(div);
        scrollToBottom();
    }

    async function appendBotMessage(text, suggestedProducts) {
        const wrapper = document.createElement('div');
        wrapper.className = 'chat-msg bot';

        const bubbleContent = document.createElement('div');
        bubbleContent.style.display = 'flex';
        bubbleContent.style.flexDirection = 'column';
        bubbleContent.style.gap = '0';
        bubbleContent.style.maxWidth = '100%';

        const bubble = document.createElement('div');
        bubble.className = 'chat-msg-bubble';
        bubble.innerHTML = formatBotText(text);
        bubbleContent.appendChild(bubble);

        wrapper.innerHTML = `<div class="chat-msg-avatar"><i class="fa-regular fa-robot"></i></div>`;
        wrapper.appendChild(bubbleContent);
        msgContainer.appendChild(wrapper);
        scrollToBottom();

        if (suggestedProducts && suggestedProducts.length > 0) {
            const cards = await renderProductCards(suggestedProducts);
            if (cards) {
                bubbleContent.appendChild(cards);
                scrollToBottom();
            }
        }
    }

    // ── Product Catalog & Cards ────────────────────────────────────────────
    async function loadCatalogProducts() {
        if (catalogCache && catalogCache.length > 0) return catalogCache;
        if (catalogPromise) return catalogPromise;

        catalogPromise = (async () => {
            try {
                if (window.Vy && typeof window.Vy.request === 'function') {
                    const firstPage = await window.Vy.request('/products?page=1&page_size=100');
                    const items = Array.isArray(firstPage.items) ? [...firstPage.items] : [];
                    const totalPages = Math.ceil((firstPage.total || items.length) / (firstPage.page_size || 100));
                    for (let p = 2; p <= totalPages; p++) {
                        const next = await window.Vy.request(`/products?page=${p}&page_size=100`);
                        if (Array.isArray(next.items)) items.push(...next.items);
                    }
                    catalogCache = items;
                    return catalogCache;
                }
            } catch (err) {
                console.warn('Không tải được danh sách món từ API cho Chatbot:', err);
            }

            try {
                return JSON.parse(localStorage.getItem('products')) || [];
            } catch {
                return [];
            }
        })();

        const result = await catalogPromise;
        if (!result || result.length === 0) catalogPromise = null;
        return result;
    }

    async function renderProductCards(productNames) {
        const products = await loadCatalogProducts();
        if (!products || products.length === 0) return null;

        const matched = [];
        for (const name of productNames) {
            const nameLower = name.toLowerCase().trim();
            const found = products.find(p =>
                p.title && p.title.toLowerCase().trim() === nameLower
            );
            if (found && !matched.some(m => m.id === found.id)) {
                matched.push(found);
            }
        }

        if (matched.length === 0) {
            for (const name of productNames) {
                const nameLower = name.toLowerCase().trim();
                const found = products.find(p =>
                    p.title && (
                        p.title.toLowerCase().includes(nameLower) ||
                        nameLower.includes(p.title.toLowerCase())
                    )
                );
                if (found && !matched.some(m => m.id === found.id)) {
                    matched.push(found);
                }
            }
        }

        if (matched.length === 0) return null;

        const container = document.createElement('div');
        container.className = 'chat-products';

        matched.slice(0, 5).forEach(prod => {
            const imgUrl = (window.Vy && typeof window.Vy.image === 'function')
                ? window.Vy.image(prod.img)
                : escapeHtml(prod.img || '/assets/img/blank-image.png');
            const outOfStock = typeof prod.stock === 'number' && prod.stock < 1;

            const card = document.createElement('div');
            card.className = 'chat-product-card';
            card.innerHTML = `
                <button type="button" class="chat-product-main" data-detail="${prod.id}" title="Xem chi tiết ${escapeHtml(prod.title)}">
                    <img class="chat-product-img" src="${imgUrl}" alt="${escapeHtml(prod.title)}">
                    <div class="chat-product-info">
                        <div class="chat-product-name">${escapeHtml(prod.title)}</div>
                        <div class="chat-product-price">${formatPrice(prod.price)}</div>
                    </div>
                </button>
                <button type="button" class="chat-product-btn" data-add="${prod.id}" ${outOfStock ? 'disabled' : ''}>
                    <i class="fa-regular fa-cart-plus"></i> ${outOfStock ? 'Hết món' : 'Đặt hàng'}
                </button>
            `;

            // Hỗ trợ fallback nếu chạy ở môi trường cũ không có storefront.js
            if (!window.Vy && typeof window.detailProduct === 'function') {
                card.addEventListener('click', (e) => {
                    e.stopPropagation();
                    window.detailProduct(prod.id);
                });
            }

            container.appendChild(card);
        });

        return container;
    }

    // ── Typing Indicator ───────────────────────────────────────────────────
    function showTyping() {
        const div = document.createElement('div');
        div.className = 'chat-typing';
        div.innerHTML = `
            <div class="chat-msg-avatar"><i class="fa-regular fa-robot"></i></div>
            <div class="typing-dots">
                <span></span><span></span><span></span>
            </div>
        `;
        msgContainer.appendChild(div);
        scrollToBottom();
        return div;
    }

    function removeTyping(el) {
        if (el && el.parentNode) el.parentNode.removeChild(el);
    }

    // ── Helpers ────────────────────────────────────────────────────────────
    function scrollToBottom() {
        requestAnimationFrame(() => {
            msgContainer.scrollTop = msgContainer.scrollHeight;
        });
    }

    function escapeHtml(str) {
        const div = document.createElement('div');
        div.appendChild(document.createTextNode(String(str ?? '')));
        return div.innerHTML;
    }

    function formatBotText(text) {
        let html = escapeHtml(text);
        html = html.replace(/\*\*(.+?)\*\*/g, '<strong>$1</strong>');
        html = html.replace(/\n/g, '<br>');
        return html;
    }

    function formatPrice(price) {
        if (window.Vy && typeof window.Vy.money === 'function') {
            return window.Vy.money(price);
        }
        return new Intl.NumberFormat('vi-VN').format(Number(price || 0)) + 'đ';
    }
})();
