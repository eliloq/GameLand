/* ============================================================
   GameShop - inventory.js
   سیستم مدیریت موجودی انبار
   ============================================================ */

// ─── موجودی پیش‌فرض محصولات (id → تعداد) ────────────────────
const DEFAULT_STOCK = {
    1: 8, // هدفون PULSE Elite
    2: 5, // هدفون PULSE Explore
    3: 12, // هدفون Razer Hammerhead
    4: 3, // هدفون PDP Airlite Pro
    5: 7, // کنترلر DualSense Edge
    6: 4, // PlayStation Portal
    7: 15, // استیشن شارژ DualSense
    8: 10, // کنترلر DUALSHOCK 4
    9: 6, // فرمان Thrustmaster T248
    10: 9, // فرمان Thrustmaster T300
    11: 2, // فرمان Hori Racing Apex
    12: 11, // جوی استیک پرواز
};

const STOCK_KEY = 'gameshop_stock';

// ─── خواندن موجودی از localStorage ────────────────────────────
function getStock() {
    try {
        const raw = localStorage.getItem(STOCK_KEY);
        if (raw) return JSON.parse(raw);
        // اولین بار: مقداردهی اولیه
        localStorage.setItem(STOCK_KEY, JSON.stringify(DEFAULT_STOCK));
        return {...DEFAULT_STOCK };
    } catch {
        return {...DEFAULT_STOCK };
    }
}

// ─── ذخیره موجودی ─────────────────────────────────────────────
function setStock(stock) {
    localStorage.setItem(STOCK_KEY, JSON.stringify(stock));
}

// ─── دریافت موجودی یک محصول ───────────────────────────────────
window.getProductStock = function(productId) {
    const stock = getStock();
    const s = stock[productId];
    return (s === undefined) ? 999 : Math.max(0, s);
};

// ─── کم کردن موجودی هنگام افزودن به سبد ─────────────────────
// delta: مثبت = کم کردن از انبار | منفی = برگشت دادن به انبار
window.adjustStock = function(productId, delta) {
    const stock = getStock();
    if (stock[productId] === undefined) return; // محصول بدون موجودی محدود
    stock[productId] = Math.max(0, (stock[productId] || 0) - delta);
    setStock(stock);
};

// ─── همگام‌سازی موجودی با سبد خرید ──────────────────────────
// وقتی صفحه لود میشه، موجودی رو با تعداد توی سبد تطبیق بده
window.syncStockWithCart = function(cart) {
    const baseStock = {...DEFAULT_STOCK };
    cart.forEach(item => {
        if (baseStock[item.id] !== undefined) {
            baseStock[item.id] = Math.max(0, baseStock[item.id] - (item.quantity || 1));
        }
    });
    setStock(baseStock);
};

// ─── ریست موجودی (برای تست) ───────────────────────────────────
window.resetStock = function() {
    localStorage.setItem(STOCK_KEY, JSON.stringify({...DEFAULT_STOCK }));
};

// ─── متن نمایش موجودی ─────────────────────────────────────────
window.getStockLabel = function(productId) {
    const qty = window.getProductStock(productId);
    if (qty === 0) return { text: 'ناموجود', color: '#ef4444', icon: '✗' };
    if (qty <= 3) return { text: `فقط ${qty} عدد باقی مانده`, color: '#f59e0b', icon: '⚠️' };
    return { text: `${qty} عدد در انبار`, color: '#10b981', icon: '✓' };
};