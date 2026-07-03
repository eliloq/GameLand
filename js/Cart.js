// ========== CART PAGE SYSTEM ==========

// --- helpers ---
function getCart() {
    return window.gsLoad ? window.gsLoad('cart', []) : (JSON.parse(localStorage.getItem('cart')) || []);
}
function saveCartData(cart) {
    if (window.gsSave) { window.gsSave('cart', cart); }
    else { localStorage.setItem('cart', JSON.stringify(cart)); }
    window.dispatchEvent(new Event('cartUpdated'));
}
function fmt(price) {
    return price.toLocaleString('fa-IR') + ' تومان';
}
function showToast(msg) {
    const t = document.getElementById('toast'), tx = document.getElementById('toast-text');
    if (!t) return;
    if (tx) tx.textContent = msg;
    t.classList.remove('hidden');
    setTimeout(() => t.classList.add('hidden'), 2500);
}

// --- render cart items ---
function renderCartItems() {
    const cart = getCart();
    const container = document.getElementById('cart-items');
    const emptyEl   = document.getElementById('empty-cart');
    if (!container) return;

    if (cart.length === 0) {
        container.innerHTML = '';
        if (emptyEl) emptyEl.classList.remove('hidden');
        return;
    }
    if (emptyEl) emptyEl.classList.add('hidden');

    container.innerHTML = cart.map((item, idx) => {
        const fp    = item.discount ? Math.round(item.price * (1 - item.discount / 100)) : item.price;
        const stock = window.getStock ? window.getStock(item.id) : (item.stock ?? 99);
        const total = fp * item.quantity;
        return `
        <div class="cart-card" style="display:flex;gap:20px;align-items:flex-start;padding:20px">
            <img src="${item.img || 'images/logo6.png'}" alt="${item.name}"
                 onerror="this.src='https://placehold.co/110x110/121419/8b5cf6?text=img'"
                 style="width:110px;height:110px;object-fit:cover;border-radius:16px;flex-shrink:0;border:1px solid rgba(139,92,246,0.2)">
            <div style="flex:1;display:flex;flex-direction:column;gap:10px;min-width:0">
                <div style="display:flex;justify-content:space-between;align-items:flex-start;gap:8px">
                    <h4 style="font-size:15px;font-weight:700;color:#fff;line-height:1.5;margin:0">${item.name}</h4>
                    <button onclick="window.removeItem(${idx})"
                        style="flex-shrink:0;width:32px;height:32px;border-radius:10px;border:1px solid rgba(239,68,68,0.3);background:rgba(239,68,68,0.1);color:#ef4444;cursor:pointer;font-size:15px;display:flex;align-items:center;justify-content:center">✕</button>
                </div>
                <div style="display:flex;align-items:center;gap:8px;flex-wrap:wrap">
                    <span style="color:#a78bfa;font-weight:700;font-size:16px">${fmt(fp)}</span>
                    ${item.discount ? `<span style="font-size:12px;text-decoration:line-through;color:#555">${fmt(item.price)}</span>
                    <span style="font-size:11px;background:#ef4444;color:#fff;padding:2px 8px;border-radius:20px">-${item.discount}%</span>` : ''}
                </div>
                <div style="display:flex;align-items:center;justify-content:space-between;flex-wrap:wrap;gap:8px">
                    <div style="display:flex;align-items:center;background:rgba(255,255,255,0.05);border:1px solid rgba(139,92,246,0.25);border-radius:14px;overflow:hidden">
                        <button onclick="window.changeQty(${idx},-1)"
                            style="width:38px;height:38px;background:transparent;border:none;color:#fff;font-size:20px;cursor:pointer;display:flex;align-items:center;justify-content:center">−</button>
                        <span style="color:#fff;font-weight:700;min-width:34px;text-align:center;font-size:15px">${item.quantity}</span>
                        <button onclick="window.changeQty(${idx},1)" ${item.quantity >= stock ? 'disabled style="opacity:.35;cursor:not-allowed"' : ''}
                            style="width:38px;height:38px;background:transparent;border:none;color:#fff;font-size:20px;cursor:pointer;display:flex;align-items:center;justify-content:center">+</button>
                    </div>
                    <span style="color:#9ca3af;font-size:13px">جمع: <strong style="color:#c4b5fd">${fmt(total)}</strong></span>
                </div>
            </div>
        </div>`;
    }).join('');
}

// --- update totals ---
function updateCartPage() {
    const cart = getCart();
    let subtotal = 0, totalItems = 0;
    cart.forEach(item => {
        const p = item.discount ? item.price * (1 - item.discount / 100) : item.price;
        subtotal += p * item.quantity;
        totalItems += item.quantity;
    });
    const shipping = cart.length ? 50000 : 0;
    const couponDisc = activeDiscountPct ? Math.round(subtotal * activeDiscountPct / 100) : 0;
    const finalTotal = subtotal + shipping - couponDisc;

    const el = id => document.getElementById(id);
    if (el('dashboard-items'))  el('dashboard-items').textContent  = totalItems;
    if (el('cart-count-page'))  el('cart-count-page').textContent  = totalItems;
    if (el('subtotal'))         el('subtotal').textContent         = fmt(subtotal);
    if (el('shipping'))         el('shipping').textContent         = fmt(shipping);
    if (el('total'))            el('total').textContent            = fmt(finalTotal);
    if (el('dashboard-xp'))     el('dashboard-xp').textContent     = Math.round(subtotal / 1000);

    // نمایش ردیف تخفیف کد
    const discountRow = el('discount-row');
    const discountAmountEl = el('discount-amount');
    if (activeDiscountPct) {
        if (discountRow) discountRow.classList.remove('hidden');
        if (discountAmountEl) discountAmountEl.textContent = fmt(couponDisc);
    } else {
        if (discountRow) discountRow.classList.add('hidden');
    }

    if (el('dashboard-saving')) {
        const productSaving = cart.reduce((s, i) => s + (i.discount ? i.price * i.discount / 100 * i.quantity : 0), 0);
        el('dashboard-saving').textContent = fmt(Math.round(productSaving + couponDisc));
    }
    updateShippingBar(subtotal);
}

function updateShippingBar(subtotal) {
    const FREE_THRESHOLD = 5000000;
    const pct = Math.min(100, Math.round(subtotal / FREE_THRESHOLD * 100));
    const fill = document.getElementById('shipping-fill');
    const msg  = document.getElementById('shipping-message');
    const pctEl = document.getElementById('shipping-percent');
    if (fill)  fill.style.width = pct + '%';
    if (pctEl) pctEl.textContent = pct + '%';
    if (msg) {
        if (pct >= 100) msg.textContent = '🎉 ارسال رایگان شامل شما شد!';
        else msg.textContent = fmt(FREE_THRESHOLD - subtotal) + ' تا ارسال رایگان مانده';
    }
}

// --- qty / remove ---
window.changeQty = function(idx, delta) {
    const cart = getCart();
    if (!cart[idx]) return;
    const stock = window.getStock ? window.getStock(cart[idx].id) : (cart[idx].stock ?? 99);
    cart[idx].quantity += delta;
    if (cart[idx].quantity <= 0) cart.splice(idx, 1);
    else if (cart[idx].quantity > stock) cart[idx].quantity = stock;
    saveCartData(cart);
    renderCartItems();
    updateCartPage();
};

window.removeItem = function(idx) {
    const cart = getCart();
    cart.splice(idx, 1);
    saveCartData(cart);
    renderCartItems();
    updateCartPage();
};

// --- discount ---
const DISCOUNT_CODES = { 'BRONZE5': 5, 'SILVER10': 10, 'GOLD15': 15, 'LEGEND25': 25 };
let activeDiscountPct = 0; // درصد تخفیف کد فعال

window.applyDiscount = function() {
    const code = (document.getElementById('discount-code')?.value || '').trim().toUpperCase();
    const msgEl = document.getElementById('discount-message');
    const discountRow = document.getElementById('discount-row');
    if (!code) return;
    if (DISCOUNT_CODES[code]) {
        activeDiscountPct = DISCOUNT_CODES[code];
        localStorage.setItem('appliedDiscountCode', code); // ذخیره برای checkout
        if (msgEl) { msgEl.textContent = `کد ${activeDiscountPct}% اعمال شد ✓`; msgEl.style.color = '#10b981'; }
        if (discountRow) discountRow.classList.remove('hidden');
        updateCartPage();
    } else {
        activeDiscountPct = 0;
        localStorage.removeItem('appliedDiscountCode');
        if (msgEl) { msgEl.textContent = 'کد نامعتبر است'; msgEl.style.color = '#ef4444'; }
        if (discountRow) discountRow.classList.add('hidden');
        updateCartPage();
    }
};

// --- checkout ---
window.checkout = function() {
    const cart = getCart();
    if (!cart.length) { showToast('سبد خرید خالی است!'); return; }
    if (window.gsRequireLogin && !window.gsRequireLogin({ message: 'برای پرداخت ابتدا وارد شوید' })) return;
    window.location.href = 'checkout.html';
};

// --- invoice ---
window.showInvoice = function() {
    const cart = getCart();
    const modal = document.getElementById('invoice-modal');
    const body  = document.getElementById('invoice-body');
    if (!modal || !body) return;
    if (!cart.length) { showToast('سبد خرید خالی است'); return; }
    let subtotal = 0;
    const rows = cart.map(item => {
        const p = item.discount ? Math.round(item.price*(1-item.discount/100)) : item.price;
        subtotal += p * item.quantity;
        return `<div style="display:flex;justify-content:space-between;padding:10px 0;border-bottom:1px solid #222">
            <span>${item.name} × ${item.quantity}</span>
            <span style="color:#a78bfa">${fmt(p*item.quantity)}</span></div>`;
    }).join('');
    body.innerHTML = rows + `<div style="display:flex;justify-content:space-between;padding:14px 0;font-weight:700;font-size:16px;color:#fff;margin-top:6px">
        <span>قابل پرداخت</span><span style="color:#a78bfa">${fmt(subtotal+50000)}</span></div>`;
    modal.classList.remove('hidden');
};
window.closeInvoice   = function() { document.getElementById('invoice-modal')?.classList.add('hidden'); };
window.downloadInvoice = function() { showToast('فاکتور در حال دانلود...'); window.closeInvoice(); };

// ========== SUGGESTIONS ==========
const allProducts = [
    { id:1,  name:"هدفون بی‌سیم PULSE Elite™",    price:1019400, category:"headphone", img:"images/products/PULSE-Elite-headset-image-block-01-en-06sep23.webp",           discount:10 },
    { id:2,  name:"هدفون بی‌سیم PULSE Explore™",  price:1139400, category:"headphone", img:"images/products/PULSE-Explore-earbuds-hero-image-block-01-en-08sep23.webp",     discount:0  },
    { id:3,  name:"هدفون Razer Hammerhead",        price:959400,  category:"headphone", img:"images/products/PULSE-Elite-headset-image-block-01-en-06sep23.png",             discount:15 },
    { id:4,  name:"هدفون PDP Airlite Pro",         price:779400,  category:"headphone", img:"images/products/PULSE-Elite-headset-im-01-en-06sep23.png",                      discount:0  },
    { id:5,  name:"کنترلر DualSense Edge™",        price:1199400, category:"controller",img:"images/products/DualSense-Edge-image-block-01-en-12sep22.webp",                 discount:5  },
    { id:6,  name:"PlayStation Portal Remote",     price:1559400, category:"other",     img:"images/products/ps-portal-remote-player-ui-product-strand-02-en-29aug23.webp",  discount:0  },
    { id:7,  name:"استیشن شارژ DualSense",        price:659400,  category:"other",     img:"images/products/DualSense-Edge-image-block-01-en-12sep22.png",                  discount:20 },
    { id:8,  name:"کنترلر DUALSHOCK®4",           price:659400,  category:"controller",img:"images/products/dualshock-4-red-blue-white-image-block-01-en-11apr22.webp",     discount:0  },
    { id:9,  name:"فرمان Thrustmaster T248",       price:2159400, category:"wheel",     img:"images/products/Thrustmaster-T248-image-block-01-en-09jan24.webp",              discount:8  },
    { id:10, name:"فرمان Thrustmaster T300",       price:839400,  category:"wheel",     img:"images/products/Thrustmaster-T300RS-GT-image-block-01-en-09jan24.webp",         discount:0  },
    { id:11, name:"فرمان Hori Racing Apex",        price:899400,  category:"wheel",     img:"images/products/Hori-Racing-Wheel-Apex-image-block-01-en-09jan24.webp",         discount:12 },
    { id:12, name:"جوی استیک پرواز",              price:1199400, category:"controller",img:"images/products/flight.png",                                                    discount:0  },
];
const CAT = { headphone:'🎧 هدفون', controller:'🎮 کنترلر', wheel:'🏎️ فرمان', other:'📦 سایر' };

function renderSuggestions() {
    const container = document.getElementById('smart-suggestions');
    if (!container) return;
    const cart = getCart();
    const cartIds  = cart.map(i => i.id);
    const cartCats = [...new Set(cart.map(i => i.category))];
    const avail    = allProducts.filter(p => !cartIds.includes(p.id));
    const related  = avail.filter(p =>  cartCats.includes(p.category));
    const others   = avail.filter(p => !cartCats.includes(p.category)).sort(() => Math.random() - .5);
    const toShow   = cartCats.length ? [...related, ...others].slice(0, 12) : avail.sort(() => Math.random() - .5).slice(0, 12);

    const subtitle = container.closest('section')?.querySelector('.section-head span');
    if (subtitle && cartCats.length) subtitle.textContent = 'بر اساس دسته‌بندی: ' + cartCats.map(c => CAT[c]||c).join('، ');

    container.innerHTML = toShow.map(p => {
        const fp = p.discount ? Math.round(p.price*(1-p.discount/100)) : p.price;
        const badge = cartCats.includes(p.category)
            ? '<span style="position:absolute;top:10px;right:10px;background:#8b5cf6;color:#fff;font-size:10px;padding:3px 9px;border-radius:20px;font-weight:700;z-index:1">⭐ پیشنهادی</span>' : '';
        return `
        <div class="suggestion-card" style="cursor:pointer;position:relative"
             onclick="localStorage.setItem('selectedProductId',${p.id});window.location.href='product-detail.html'">
            ${badge}
            <img src="${p.img}" class="suggestion-image" alt="${p.name}"
                 onerror="this.src='https://placehold.co/300x200/121419/8b5cf6?text=img'">
            <div class="p-5">
                <span style="font-size:11px;color:#a78bfa;display:block;margin-bottom:4px">${CAT[p.category]||p.category}</span>
                <h4 style="font-size:14px;font-weight:700;line-height:1.4;color:#fff;margin:0 0 8px">${p.name}</h4>
                <div style="display:flex;align-items:center;gap:6px;flex-wrap:wrap;margin-bottom:12px">
                    <span style="color:#a78bfa;font-weight:700;font-size:14px">${fmt(fp)}</span>
                    ${p.discount ? `<span style="font-size:11px;text-decoration:line-through;color:#555">${fmt(p.price)}</span>
                    <span style="font-size:11px;background:#ef4444;color:#fff;padding:2px 7px;border-radius:10px">-${p.discount}%</span>` : ''}
                </div>
                <button onclick="event.stopPropagation();window.addRelated(${p.id})" class="suggestion-btn">🛒 افزودن به سبد</button>
            </div>
        </div>`;
    }).join('');
}

window.addRelated = function(id) {
    if (window.gsRequireLogin && !window.gsRequireLogin({ message: 'برای افزودن ابتدا وارد شوید' })) return;
    const product = allProducts.find(p => p.id === id);
    if (!product) return;
    const cart = getCart();
    const existing = cart.find(i => i.id === id);
    if (existing) existing.quantity++;
    else cart.push({ ...product, quantity: 1 });
    saveCartData(cart);
    renderCartItems();
    updateCartPage();
    renderSuggestions();
    showToast('به سبد خرید اضافه شد ✓');
};

// ========== INIT ==========
function initCart() {
    // بازیابی کد تخفیف قبلی
    const savedCode = localStorage.getItem('appliedDiscountCode');
    if (savedCode && DISCOUNT_CODES[savedCode]) {
        activeDiscountPct = DISCOUNT_CODES[savedCode];
        const codeInput = document.getElementById('discount-code');
        const msgEl = document.getElementById('discount-message');
        const discountRow = document.getElementById('discount-row');
        if (codeInput) codeInput.value = savedCode;
        if (msgEl) { msgEl.textContent = `کد ${activeDiscountPct}% اعمال شد ✓`; msgEl.style.color = '#10b981'; }
        if (discountRow) discountRow.classList.remove('hidden');
    }
    renderCartItems();
    updateCartPage();
    renderSuggestions();
}

document.addEventListener('DOMContentLoaded', initCart);
window.addEventListener('cartUpdated', () => { renderCartItems(); updateCartPage(); renderSuggestions(); });