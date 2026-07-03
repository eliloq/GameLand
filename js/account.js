// ========== TOOLS ==========
function formatPrice(price) {
    return price.toString().replace(/\B(?=(\d{3})+(?!\d))/g, ",");
}

function escapeHtml(text) {
    const div = document.createElement("div");
    div.textContent = text;
    return div.innerHTML;
}

function showToast(message) {
    const toast = document.createElement("div");
    toast.className = "toast";
    toast.textContent = message;
    document.body.appendChild(toast);
    setTimeout(() => toast.remove(), 2500);
}

// ========== MULTI-USER STORAGE ==========
// هر داده با کلید  user_[email]_[key]  ذخیره میشه
// این باعث میشه هر کاربر فضای کاملاً مجزا داشته باشه

function userKey(key) {
    return `user_${currentUser.email}_${key}`;
}

function getUserData(key, fallback) {
    if (fallback === undefined) fallback = null;
    const raw = localStorage.getItem(userKey(key));
    if (raw === null) return fallback;
    try { return JSON.parse(raw); } catch (e) { return fallback; }
}

function setUserData(key, value) {
    localStorage.setItem(userKey(key), JSON.stringify(value));
}

function removeUserData(key) {
    localStorage.removeItem(userKey(key));
}

// ========== CURRENT USER ==========
let currentUser = JSON.parse(localStorage.getItem("currentUser")) || null;

if (!currentUser) {
    window.location.href = "login.html";
}

// ==================== HELPER: Parse Global Storage ====================
function parseStoredArray(key) {
    try {
        const raw = localStorage.getItem(key);
        const parsed = raw ? JSON.parse(raw) : [];
        return Array.isArray(parsed) ? parsed : [];
    } catch {
        return [];
    }
}

// بارگذاری داده‌های مخصوص این کاربر (کاملاً جدا از بقیه کاربرها)
cart = getUserData("cart", []);
wishlist = getUserData("wishlist", []);
let orders = getUserData("orders", []);
let addresses = getUserData("addresses", []);

// XP رو از امتیاز بازی بخون (sync با scoreManager)
const _gamePrefix = currentUser.email ? `gc_${currentUser.email}_` : 'gc_guest_';
const _gameXP = parseInt(localStorage.getItem(_gamePrefix + 'playerXP') || '0', 10);
const _accountXP = getUserData("xp", 0);
let userXP = Math.max(_gameXP, _accountXP); // بالاترین مقدار رو نگه دار

// ========== XP ==========
function addXP(amount) {
    userXP += amount;
    setUserData("xp", userXP);
    // sync با game score
    localStorage.setItem(_gamePrefix + 'playerXP', userXP.toString());
    localStorage.setItem(_gamePrefix + 'score', userXP.toString());
    localStorage.setItem(`user_${currentUser.email}_xp`, userXP.toString());
    updateLevelAndXP();
}

// ========== LEVEL ==========
// سطوح هماهنگ با scoreManager.js
const levelThresholds = [0, 500, 1000, 2000, 3500, 5000, 7000, 10000];
const levelNames = ["مبتدی", "برنز", "نقره", "طلا", "پلاتین", "الماس", "افسانه", "افسانه طلایی"];
const levelIcons = ["🎮", "🥉", "🥈", "🥇", "💎", "👑", "⚔️", "🌟"];
// کدهای تخفیف هماهنگ با Cart.js و checkout.js
const discountCodes = ["—", "BRONZE5", "SILVER10", "GOLD15", "GOLD15", "LEGEND25", "LEGEND25", "LEGEND25"];

function updateLevelAndXP() {
    let level = 0;
    for (let i = levelThresholds.length - 1; i >= 0; i--) {
        if (userXP >= levelThresholds[i]) { level = i; break; }
    }
    const currentThreshold = levelThresholds[level];
    const nextThreshold = levelThresholds[level + 1] || currentThreshold + 5000;
    const percentage = ((userXP - currentThreshold) / (nextThreshold - currentThreshold)) * 100;

    document.getElementById("userLevel").textContent = levelNames[level];
    document.getElementById("xpFill").style.width = Math.min(100, percentage) + "%";
    document.getElementById("xpText").textContent = `${formatPrice(userXP)} / ${formatPrice(nextThreshold)} امتیاز`;
    document.getElementById("levelIcon").textContent = levelIcons[level];
    const code = discountCodes[level];
    document.getElementById("discountCode").textContent = code !== "—" ? code : "بازی کن تا کد بگیری!";
}

// ========== GAMING TAB ==========
function readGameData() {
    const p = _gamePrefix;
    const get = (k, def) => { const v = localStorage.getItem(p + k); return v !== null ? v : def; };
    return {
        totalScore: parseInt(get('playerXP', '0'), 10),
        level: parseInt(get('playerLevel', '1'), 10),
        gamesPlayed: parseInt(get('games_count', '0'), 10),
        bestScore: parseInt(get('best_score', '0'), 10),
        whacHigh: parseInt(get('whac_high', '0'), 10),
        minesHigh: parseInt(get('mines_high', '0'), 10),
        memoryHigh: parseInt(get('memory_high', '0'), 10),
        dailyWhac: parseInt(get('daily_whac', '0'), 10),
        dailyMines: parseInt(get('daily_mines', '0'), 10),
        dailyMemory: parseInt(get('daily_memory', '0'), 10),
        achievements: (() => { try { return JSON.parse(localStorage.getItem(p + 'achievements') || '{}'); } catch (e) { return {}; } })(),
        coupons: (() => { try { return JSON.parse(localStorage.getItem(p + 'coupons') || '{}'); } catch (e) { return {}; } })(),
    };
}

function displayGaming() {
    const d = readGameData();

    // سطوح هماهنگ با scoreManager
    const thresholds = [0, 500, 1000, 2000, 3500, 5000, 7000, 10000];
    const rankNames = ['سرباز نوآموز', 'برنز', 'نقره', 'طلا', 'پلاتین', 'الماس', 'افسانه', 'افسانه طلایی'];
    let lvl = 0;
    for (let i = thresholds.length - 1; i >= 0; i--) { if (d.totalScore >= thresholds[i]) { lvl = i; break; } }
    const curMin = thresholds[lvl];
    const curMax = thresholds[lvl + 1] || curMin + 5000;
    const pct = Math.min(100, ((d.totalScore - curMin) / (curMax - curMin)) * 100);

    // --- خلاصه ---
    const summary = document.getElementById('gaming-summary');
    if (summary) summary.innerHTML = [
        { icon: '⭐', label: 'امتیاز کل', val: d.totalScore.toLocaleString('fa-IR') },
        { icon: '🎮', label: 'بازی‌ها', val: d.gamesPlayed.toLocaleString('fa-IR') },
        { icon: '🏅', label: 'بهترین', val: d.bestScore.toLocaleString('fa-IR') },
    ].map(s => `
        <div style="background:rgba(139,92,246,0.1);border:1px solid rgba(139,92,246,0.25);border-radius:12px;padding:14px;text-align:center">
            <div style="font-size:22px">${s.icon}</div>
            <div style="font-size:18px;font-weight:700;color:#a78bfa;margin:4px 0">${s.val}</div>
            <div style="font-size:11px;opacity:.7">${s.label}</div>
        </div>`).join('');

    // --- پیشرفت رتبه ---
    const el = id => document.getElementById(id);
    if (el('gm-rank')) el('gm-rank').textContent = `${rankNames[lvl]} • Level ${lvl + 1}`;
    if (el('gm-xp-fill')) el('gm-xp-fill').style.width = pct + '%';
    if (el('gm-xp-text')) el('gm-xp-text').textContent = `${d.totalScore.toLocaleString('fa-IR')} XP`;
    if (el('gm-next-rank')) el('gm-next-rank').textContent = lvl < thresholds.length - 1 ?
        `تا سطح بعدی: ${(curMax - d.totalScore).toLocaleString('fa-IR')} XP` : '🏆 بالاترین سطح!';

    // --- دستاوردها ---
    const achDefs = [
        { key: 'firstVictory', icon: '🎮', name: 'اولین پیروزی', desc: 'اولین بازی' },
        { key: 'speedRunner', icon: '⚡', name: 'سرعت‌مرد', desc: 'امتیاز ≥۱۵۰' },
        { key: 'mineMaster', icon: '💣', name: 'استاد مین', desc: 'مین با امتیاز ≥۲۰۰' },
        { key: 'memoryKing', icon: '🧠', name: 'پادشاه حافظه', desc: 'حافظه با موفقیت' },
        { key: 'cyberHunter', icon: '🤖', name: 'شکارچی سایبری', desc: 'ویژه' },
        { key: 'comboMaster', icon: '🔥', name: 'استاد کومبو', desc: 'ویژه' },
    ];
    const achEl = el('gm-achievements');
    if (achEl) achEl.innerHTML = achDefs.map(a => {
        const unlocked = d.achievements[a.key];
        return `<div style="display:flex;align-items:center;gap:10px;padding:10px;border-radius:10px;background:${unlocked ? 'rgba(139,92,246,0.15);border:1px solid rgba(139,92,246,0.3)' : 'rgba(255,255,255,0.04);border:1px solid rgba(255,255,255,0.08)'};opacity:${unlocked ? '1' : '.45'}">
            <span style="font-size:20px">${a.icon}</span>
            <div>
                <div style="font-size:12px;font-weight:700">${a.name}</div>
                <div style="font-size:10px;opacity:.6">${a.desc}</div>
            </div>
            ${unlocked ? '<span style="margin-right:auto;color:#10b981;font-size:11px">✓</span>' : '<span style="margin-right:auto;font-size:11px">🔒</span>'}
        </div>`;
    }).join('');

    // --- چالش‌های روزانه ---
    const dailyEl = el('gm-daily');
    if (dailyEl) dailyEl.innerHTML = [
        { label: '🤖 ربات‌های Whac', val: d.dailyWhac, max: 30 },
        { label: '💰 سکه‌های Mine', val: d.dailyMines, max: 10 },
        { label: '🧩 دور حافظه', val: d.dailyMemory, max: 1 },
    ].map(c => {
        const cp = Math.min(100, (c.val / c.max) * 100);
        return `<div>
            <div style="display:flex;justify-content:space-between;font-size:12px;margin-bottom:5px">
                <span>${c.label}</span>
                <span style="color:#a78bfa">${c.val} / ${c.max}</span>
            </div>
            <div style="background:rgba(255,255,255,0.07);border-radius:6px;height:8px;overflow:hidden">
                <div style="width:${cp}%;height:100%;background:${cp>=100 ? '#10b981' : 'linear-gradient(90deg,#7c3aed,#a78bfa)'};border-radius:6px;transition:width .5s"></div>
            </div>
        </div>`;
    }).join('');

    // --- رکوردها ---
    const recEl = el('gm-records');
    if (recEl) recEl.innerHTML = [
        { icon: '🎯', name: 'Whac', val: d.whacHigh },
        { icon: '💣', name: 'Mine', val: d.minesHigh },
        { icon: '🧠', name: 'Memory', val: d.memoryHigh },
    ].map(r => `
        <div style="text-align:center;padding:12px;background:rgba(255,255,255,0.04);border-radius:10px;border:1px solid rgba(255,255,255,0.08)">
            <div style="font-size:20px">${r.icon}</div>
            <div style="font-weight:700;color:#a78bfa;margin:4px 0">${r.val.toLocaleString('fa-IR')}</div>
            <div style="font-size:11px;opacity:.6">${r.name}</div>
        </div>`).join('');

    // --- کوپون‌ها ---
    const cpDefs = [
        { key: 'BRONZE5', label: 'برنز', code: 'BRONZE5', discount: '۵٪', lvlReq: 2, color: '#cd7f32' },
        { key: 'SILVER10', label: 'نقره', code: 'SILVER10', discount: '۱۰٪', lvlReq: 4, color: '#9ca3af' },
        { key: 'GOLD15', label: 'طلا', code: 'GOLD15', discount: '۱۵٪', lvlReq: 6, color: '#f59e0b' },
        { key: 'LEGEND25', label: 'افسانه‌ای', code: 'LEGEND25', discount: '۲۵٪', lvlReq: 8, color: '#a78bfa' },
    ];
    const cpEl = el('gm-coupons');
    if (cpEl) cpEl.innerHTML = cpDefs.map(c => {
                // هماهنگ با بازی: کوپون باز است اگر level کافی داشته باشی یا قبلاً claim شده باشه
                const unlocked = (lvl + 1) >= c.lvlReq || !!d.coupons[c.key];
                return `<div style="padding:14px;border-radius:12px;border:1px solid ${unlocked ? c.color + '55' : 'rgba(255,255,255,0.08)'};background:${unlocked ? c.color + '15' : 'rgba(255,255,255,0.03)'};opacity:${unlocked ? '1' : '.4'}">
            <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:8px">
                <span style="font-size:12px;font-weight:700;color:${c.color}">${c.label}</span>
                <span style="font-size:18px;font-weight:900;color:${c.color}">${c.discount}</span>
            </div>
            ${unlocked
                ? `<div style="display:flex;align-items:center;gap:6px">
                    <code style="flex:1;text-align:center;padding:5px;background:rgba(0,0,0,0.3);border-radius:6px;font-size:13px;letter-spacing:1px;color:#fff">${c.code}</code>
                    <button onclick="navigator.clipboard.writeText('${c.code}');showToast('کد کپی شد!')" style="background:${c.color};border:none;border-radius:6px;padding:5px 8px;cursor:pointer;font-size:11px;color:#fff">کپی</button>
                   </div>`
                : `<div style="font-size:11px;opacity:.6;text-align:center">Level ${c.lvlReq} باز می‌شود 🔒</div>`
            }
        </div>`;
    }).join('');
}


function displayUserInfo() {
    document.getElementById("avatarText").textContent = currentUser.name ? currentUser.name.charAt(0) : "U";
    document.getElementById("userName").textContent = currentUser.name || "کاربر";
    document.getElementById("userEmail").textContent = currentUser.email || "";
    const memberDate = currentUser.registerDate ? new Date(currentUser.registerDate) : new Date();
    document.getElementById("memberSince").textContent = `عضو از ${memberDate.toLocaleDateString('fa-IR')}`;
}

// ========== STATS ==========
function updateCartCount() {
    const count = cart.reduce((sum, item) => sum + (item.quantity || 1), 0);
    const el1 = document.getElementById("cart-count");
    const el2 = document.getElementById("cartItemCount");
    if (el1) el1.textContent = count;
    if (el2) el2.textContent = count;
}

function updateStats() {
    document.getElementById("orderCount").textContent = orders.length;
    document.getElementById("wishlistCount").textContent = wishlist.length;
    const total = orders.reduce((sum, order) => sum + order.total, 0);
    document.getElementById("totalSpent").textContent = formatPrice(total);
}

// ========== WISHLIST ==========
function displayWishlist() {
    const container = document.getElementById("wishlistList");
    if (!wishlist.length) {
        container.innerHTML = `<div class="empty-state">❤️ لیست علاقه‌مندی خالی است</div>`;
        return;
    }
    container.innerHTML = wishlist.map(item => {
        const finalPrice = item.discount ? item.price * (1 - item.discount / 100) : item.price;
        return `
            <div class="wishlist-item-card">
                <img src="${item.img}">
                <div class="wishlist-item-info">
                    <h4>${escapeHtml(item.name)}</h4>
                    <div class="wishlist-item-price">${formatPrice(Math.round(finalPrice))} تومان</div>
                    <button class="remove-wishlist" onclick="removeFromWishlist(${item.id})">حذف</button>
                </div>
            </div>`;
    }).join('');
}

// ==================== HELPER: Save to Both Global and User-Specific Storage ====================
function saveCartToStorages() {
    setUserData("cart", cart);
    updateCartCount();
    // بروزرسانی هدر
    if (window.updateHeaderCounts) {
        window.updateHeaderCounts();
    }
}

function saveWishlistToStorages() {
    setUserData("wishlist", wishlist);
    updateStats();
    // بروزرسانی هدر
    if (window.updateHeaderCounts) {
        window.updateHeaderCounts();
    }
}

window.removeFromWishlist = function(id) {
    wishlist = wishlist.filter(item => item.id !== id);
    saveWishlistToStorages();
    displayWishlist();
    showToast("حذف شد");
};

// ========== CART ==========
function displayCart() {
    const container = document.getElementById("cartItemsList");
    const summary = document.getElementById("cartSummary");
    if (!cart.length) {
        container.innerHTML = `<div class="empty-state">🛒 سبد خرید خالی است</div>`;
        summary.innerHTML = "";
        return;
    }
    let total = 0;
    container.innerHTML = cart.map((item, idx) => {
        const finalPrice = item.discount ? item.price * (1 - item.discount / 100) : item.price;
        total += finalPrice * (item.quantity || 1);
        return `
            <div class="cart-item-card">
                <img src="${item.img}">
                <div>
                    <h4>${escapeHtml(item.name)}</h4>
                    <div class="cart-item-price">${formatPrice(Math.round(finalPrice))} تومان</div>
                    <div>تعداد: ${item.quantity || 1}</div>
                    <button class="remove-cart-item" onclick="removeFromCart(${idx})">حذف از سبد</button>
                </div>
            </div>`;
    }).join('');
    summary.innerHTML = `<div class="cart-total">مجموع: ${formatPrice(Math.round(total))} تومان</div>`;
}

window.removeFromCart = function(idx) {
    cart.splice(idx, 1);
    saveCartToStorages();
    displayCart();
    showToast("محصول از سبد حذف شد");
};

// ========== ORDERS ==========
function displayOrders() {
    const container = document.getElementById("ordersList");
    if (!orders.length) {
        container.innerHTML = `<div class="empty-state">📦 سفارشی وجود ندارد</div>`;
        return;
    }
    container.innerHTML = orders.map(order => `
        <div class="order-item-card">
            <div class="order-header">
                <span>#${order.id}</span>
                <span>${new Date(order.date).toLocaleDateString('fa-IR')}</span>
            </div>
            <div class="order-products">
                ${order.items.map(item => `<span class="order-product-tag">${escapeHtml(item.name)} x${item.quantity}</span>`).join('')}
            </div>
            <div class="order-total">${formatPrice(order.total)} تومان</div>
        </div>`
    ).join('');
}
// ========== MONTHLY CHART ==========
function updateMonthlyChart() {
    const monthLabels = ["آبان", "آذر", "دی", "بهمن", "اسفند", "فروردین"];
    // ماه‌های شمسی متناظر (۸ تا ۱۳ = آبان تا فروردین)
    const monthMap = { 8: 0, 9: 1, 10: 2, 11: 3, 12: 4, 1: 5 };

    const totals = [0, 0, 0, 0, 0, 0];

    orders.forEach(order => {
        try {
            const d = new Date(order.date);
            // تبدیل به تاریخ شمسی
            const persian = d.toLocaleDateString('fa-IR', { month: 'numeric' });
            const month = parseInt(persian.replace(/[۰-۹]/g, c => '۰۱۲۳۴۵۶۷۸۹'.indexOf(c)));
            if (monthMap[month] !== undefined) {
                totals[monthMap[month]] += order.total || 0;
            }
        } catch(e) {}
    });

    const max = Math.max(...totals, 1);

    totals.forEach((val, i) => {
        const bar = document.getElementById(`bar${i}`);
        const barVal = document.getElementById(`barVal${i}`);
        if (bar) bar.style.height = Math.round((val / max) * 100) + '%';
        if (barVal) barVal.textContent = val > 0 ? formatPrice(Math.round(val / 1000)) + 'K' : '0';
    });
}
// ========== SETTINGS ==========
function loadSettings() {
    document.getElementById("editName").value  = currentUser.name  || "";
    document.getElementById("editEmail").value = currentUser.email || "";
}

document.getElementById("saveSettingsBtn").onclick = () => {
    const newName  = document.getElementById("editName").value.trim();
    const newEmail = document.getElementById("editEmail").value.trim().toLowerCase();
    const password = document.getElementById("editPassword").value;
    const confirm  = document.getElementById("editConfirmPassword").value;

    if (!newName || !newEmail) { showToast("نام و ایمیل الزامی است"); return; }
    if (password !== confirm)  { showToast("رمز عبور یکسان نیست"); return; }

    // اگر ایمیل تغییر کرد، داده‌ها رو به کلید جدید منتقل کن
    if (newEmail !== currentUser.email) {
        ["cart", "wishlist", "orders", "addresses", "xp"].forEach(k => {
            const val = getUserData(k, null);
            if (val !== null) {
                localStorage.setItem(`user_${newEmail}_${k}`, JSON.stringify(val));
                removeUserData(k);
            }
        });
        // پیام‌های تماس با ما
        const allMessages = JSON.parse(localStorage.getItem('contactMessages') || '{}');
        if (allMessages[currentUser.email]) {
            allMessages[newEmail] = allMessages[currentUser.email];
            delete allMessages[currentUser.email];
            localStorage.setItem('contactMessages', JSON.stringify(allMessages));
        }
    }

    currentUser.name  = newName;
    currentUser.email = newEmail;
    if (password.trim() !== "") currentUser.password = password;

    // آپدیت در لیست users
    let users = JSON.parse(localStorage.getItem("users") || "[]");
    const idx = users.findIndex(u => u.id === currentUser.id);
    if (idx !== -1) users[idx] = currentUser;
    localStorage.setItem("users", JSON.stringify(users));

    localStorage.setItem("currentUser", JSON.stringify(currentUser));
    displayUserInfo();
    showToast("اطلاعات ذخیره شد");
};

// ========== ADDRESSES ==========
function displayAddresses() {
    const container = document.getElementById("addressesList");
    if (!addresses.length) {
        container.innerHTML = `<div class="empty-state">📍 آدرسی ثبت نشده است</div>`;
        return;
    }
    container.innerHTML = addresses.map((addr, idx) => `
        <div class="address-card">
            <div>
                <strong>${escapeHtml(addr.title)}</strong>
                ${addr.isDefault ? '<span class="default-badge">پیش‌فرض</span>' : ''}
                <br><small>${escapeHtml(addr.full)}</small>
                <br><small style="color:#888">کد پستی: ${addr.postal || '-'} | تلفن: ${addr.phone || '-'}</small>
            </div>
            <div>
                ${!addr.isDefault ? `<button class="delete-address" onclick="setDefaultAddress(${idx})">پیش‌فرض</button>` : ''}
                <button class="delete-address" onclick="deleteAddress(${idx})" style="margin-right:8px;">🗑️</button>
            </div>
        </div>`
    ).join('');
}

window.setDefaultAddress = (idx) => {
    addresses.forEach((a, i) => a.isDefault = (i === idx));
    setUserData("addresses", addresses);
    displayAddresses();
    showToast("آدرس پیش‌فرض تغییر کرد");
};

window.deleteAddress = (idx) => {
    addresses.splice(idx, 1);
    setUserData("addresses", addresses);
    displayAddresses();
    showToast("آدرس حذف شد");
};

document.getElementById("showAddAddressBtn").onclick = () => {
    const modal = document.createElement('div');
    modal.className = 'modal';
    modal.innerHTML = `
        <div class="modal-content">
            <h3>➕ آدرس جدید</h3>
            <div class="form-group">
                <label>عنوان (خانه، محل کار) <span style="color:#e74c3c">*</span></label>
                <input id="modalAddressTitle" placeholder="مثال: خانه">
            </div>
            <div class="form-group">
                <label>آدرس کامل <span style="color:#e74c3c">*</span></label>
                <textarea id="modalAddressFull" rows="3" placeholder="استان، شهر، خیابان، کوچه، پلاک..."></textarea>
            </div>
            <div class="form-group">
                <label>کد پستی <span style="color:#e74c3c">*</span></label>
                <input id="modalAddressPostal" placeholder="کد پستی ۱۰ رقمی" inputmode="numeric" maxlength="10"
                    oninput="this.value=this.value.replace(/[^0-9]/g,'')">
            </div>
            <div class="form-group">
                <label>شماره تماس <span style="color:#e74c3c">*</span></label>
                <input id="modalAddressPhone" placeholder="مثال: 09123456789" inputmode="numeric" maxlength="11"
                    oninput="this.value=this.value.replace(/[^0-9]/g,'')">
            </div>
            <div class="modal-buttons">
                <button class="modal-btn confirm" id="confirmAddress">ذخیره</button>
                <button class="modal-btn cancel" id="cancelAddress">انصراف</button>
            </div>
        </div>`;
    document.body.appendChild(modal);

    document.getElementById("confirmAddress").onclick = () => {
        const title  = document.getElementById("modalAddressTitle").value.trim();
        const full   = document.getElementById("modalAddressFull").value.trim();
        const postal = document.getElementById("modalAddressPostal").value.trim();
        const phone  = document.getElementById("modalAddressPhone").value.trim();

        if (!title || title.length < 2) { showToast("عنوان آدرس را وارد کنید (حداقل ۲ کاراکتر)"); return; }
        if (!full || full.length < 10)  { showToast("آدرس کامل را وارد کنید (حداقل ۱۰ کاراکتر)"); return; }
if (!/[\u0600-\u06FF a-zA-Z]/.test(full)) { showToast("آدرس کامل باید شامل حروف باشد (فقط عدد قابل قبول نیست)"); return; }
        if (!postal)                    { showToast("کد پستی را وارد کنید"); return; }
        if (!/^\d{10}$/.test(postal))   { showToast("کد پستی باید دقیقاً ۱۰ رقم باشد"); return; }
        if (!phone)                     { showToast("شماره تماس را وارد کنید"); return; }
        if (!/^\d{11}$/.test(phone))    { showToast("شماره تماس باید ۱۱ رقم باشد"); return; }
        if (!phone.startsWith('09'))    { showToast("شماره تماس باید با ۰۹ شروع شود"); return; }

        addresses.push({ title, full, postal, phone, isDefault: addresses.length === 0 });
        setUserData("addresses", addresses);
        displayAddresses();
        modal.remove();
        showToast("آدرس اضافه شد ✓");
        addXP(20);
    };

    document.getElementById("cancelAddress").onclick = () => modal.remove();
    modal.addEventListener('click', (e) => { if (e.target === modal) modal.remove(); });
};

// ========== CONTACT / MESSAGES ==========
function getUserMessages() {
    const allMessages = JSON.parse(localStorage.getItem('contactMessages') || '{}');
    return allMessages[currentUser.email] || [];
}

function displayMessages() {
    const container = document.getElementById("messagesList");
    const messages  = getUserMessages();
    if (!messages.length) {
        container.innerHTML = `<div class="empty-state">📭 پیامی وجود ندارد</div>`;
        return;
    }
    container.innerHTML = [...messages].reverse().map(msg => `
        <div class="order-item-card">
            <div class="order-header">
                <strong>${escapeHtml(msg.name)}</strong>
                <span>${escapeHtml(msg.timestamp || "")}</span>
            </div>
            <div style="margin-top:15px">${escapeHtml(msg.message)}</div>
        </div>`
    ).join('');
}

// ========== TABS ==========
document.querySelectorAll(".tab-btn").forEach(btn => {
    btn.onclick = () => {
        const tabName = btn.dataset.tab;
        document.querySelectorAll(".tab-btn").forEach(b => b.classList.remove("active"));
        document.querySelectorAll(".tab-content").forEach(c => c.classList.remove("active"));
        btn.classList.add("active");
        const targetTab = document.getElementById(`${tabName}Tab`);
        if (targetTab) targetTab.classList.add("active");
        switch (tabName) {
            case "wishlist":  displayWishlist();  break;
            case "cart":      displayCart();      break;
            case "orders":    displayOrders();    break;
            case "contact":   displayMessages();  break;
            case "addresses": displayAddresses(); break;
            case "settings":  loadSettings();     break;
            case "gaming":    displayGaming();    break;
        }
    };
});

// ========== THEME ==========
let isDark = true;
const savedTheme = localStorage.getItem("theme");
if (savedTheme === "light") {
    isDark = false;
    document.body.classList.add("light");
    document.getElementById("themeToggle").textContent = "☀️";
}
document.getElementById("themeToggle").onclick = () => {
    isDark = !isDark;
    document.body.classList.toggle("light", !isDark);
    document.getElementById("themeToggle").textContent = isDark ? "🌙" : "☀️";
    localStorage.setItem("theme", isDark ? "dark" : "light");
};

// ========== LOGOUT ==========
document.getElementById("logoutBtn").onclick = () => {
    localStorage.removeItem("currentUser");
    window.location.href = "login.html";
};

// ==================== Storage Event Listener ====================
// برای همگام‌سازی با صفحات دیگر
window.addEventListener('storage', (event) => {
    if (event.key === userKey('cart')) {
        cart = getUserData('cart', []);
        displayCart();
        updateCartCount();
    }
    if (event.key === userKey('wishlist')) {
        wishlist = getUserData('wishlist', []);
        displayWishlist();
        updateStats();
    }
    // sync زنده با بازی - هر بار امتیاز تغییر کرد
    if (event.key && event.key.startsWith(_gamePrefix)) {
        // آپدیت XP در بخش اصلی
        const newXP = parseInt(localStorage.getItem(_gamePrefix + 'playerXP') || '0', 10);
        if (newXP > userXP) {
            userXP = newXP;
            setUserData('xp', userXP);
            updateLevelAndXP();
        }
        // اگه تب بازی باز بود، live آپدیت کن
        const gamingTab = document.getElementById('gamingTab');
        if (gamingTab && gamingTab.classList.contains('active')) {
            displayGaming();
        }
    }
});

// ========== INIT ==========
displayUserInfo();
displayWishlist();
displayCart();
displayOrders();
displayMessages();
displayAddresses();
updateCartCount();
updateStats();
updateLevelAndXP();
updateMonthlyChart();