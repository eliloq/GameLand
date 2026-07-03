/* ============================================================
   GameShop - shared.js  (همه صفحات از این فایل استفاده می‌کنن)
   ============================================================ */

// ─── Multi-user storage helpers ───────────────────────────
function _currentUser() {
  try { return JSON.parse(localStorage.getItem('currentUser')) || null; } catch { return null; }
}
function _key(k) {
  const u = _currentUser();
  return u ? `user_${u.email}_${k}` : `guest_${k}`;
}
function loadData(key, fallback = []) {
  try { const r = localStorage.getItem(_key(key)); return r ? JSON.parse(r) : fallback; }
  catch { return fallback; }
}
function saveData(key, value) {
  localStorage.setItem(_key(key), JSON.stringify(value));
}

// ─── Format price (فارسی) ─────────────────────────────────
function formatPrice(n) {
  return Math.round(n).toLocaleString('fa-IR') + ' تومان';
}

// ─── Toast ────────────────────────────────────────────────
function showToast(msg, type = 'success') {
  let t = document.getElementById('_gs_toast');
  if (!t) {
    t = document.createElement('div');
    t.id = '_gs_toast';
    t.style.cssText = `position:fixed;bottom:24px;left:50%;transform:translateX(-50%);
      background:#1e1e2e;border:1px solid #7c3aed;color:#fff;padding:12px 24px;
      border-radius:12px;font-size:14px;z-index:9999;display:none;
      box-shadow:0 4px 24px rgba(124,58,237,.4);transition:.3s;font-family:Vazir,sans-serif;`;
    document.body.appendChild(t);
  }
  t.textContent = msg;
  t.style.display = 'block';
  t.style.borderColor = type === 'error' ? '#ef4444' : '#7c3aed';
  clearTimeout(t._timer);
  t._timer = setTimeout(() => { t.style.display = 'none'; }, 2600);
}

// ─── Header: cart + wishlist counts ──────────────────────
function _refreshHeaderCounts() {
  const cart = loadData('cart', []);
  const wish = loadData('wishlist', []);
  const cartCount = cart.reduce((s, i) => s + (i.quantity || 1), 0);
  document.querySelectorAll('#cart-count').forEach(el => el.textContent = cartCount);
  document.querySelectorAll('#fav-count').forEach(el => el.textContent = wish.length);
}

// ─── Add to cart (used by all product pages) ──────────────
window.addToCart = function(product) {
  if (window.gsRequireLogin && !window.gsRequireLogin({ message: 'برای افزودن به سبد خرید ابتدا وارد شوید' })) return false;
  // چک موجودی
  const stock = typeof window.getProductStock === 'function'
    ? window.getProductStock(product.id) : 999;
  if (stock <= 0) {
    showToast('❌ این محصول ناموجود است', 'error');
    return false;
  }

  let cart = loadData('cart', []);
  const idx = cart.findIndex(i => i.id == product.id);
  const inCartQty = idx > -1 ? (cart[idx].quantity || 1) : 0;

  // چک اینکه تعداد سبد از موجودی بیشتر نشه
  if (inCartQty >= stock) {
    showToast(`⚠️ حداکثر ${stock} عدد موجود است`, 'error');
    return false;
  }

  if (idx > -1) {
    cart[idx].quantity = inCartQty + 1;
  } else {
    cart.push({ ...product, quantity: 1 });
  }

  saveData('cart', cart);
  _refreshHeaderCounts();
  showToast('✓ به سبد خرید اضافه شد');
  return true;
};

// ─── Add to wishlist ──────────────────────────────────────
window.addToWishlist = function(product) {
  if (window.gsRequireLogin && !window.gsRequireLogin({ message: 'برای افزودن به علاقه‌مندی ابتدا وارد شوید' })) return;
  let wish = loadData('wishlist', []);
  if (wish.some(i => i.id == product.id)) { showToast('قبلاً به علاقه‌مندی اضافه شده', 'error'); return; }
  wish.push(product);
  saveData('wishlist', wish);
  _refreshHeaderCounts();
  showToast('❤️ به علاقه‌مندی اضافه شد');
};

// ─── Header search ────────────────────────────────────────
function _initSearch() {
  const btn = document.getElementById('search-btn');
  const form = document.querySelector('.search-form');
  const box = document.getElementById('search-box');
  if (!btn || !form) return;
  btn.onclick = () => { form.classList.toggle('active'); if (form.classList.contains('active')) box?.focus(); };
  form.addEventListener('submit', e => {
    e.preventDefault();
    const q = box?.value.trim();
    if (q) window.location.href = `accesories.html?q=${encodeURIComponent(q)}`;
  });
}

// ─── Header login box ─────────────────────────────────────
function _initLoginBox() {
  const btn = document.getElementById('login-btn');
  const box = document.getElementById('loginBox');
  if (!btn || !box) return;
  const u = _currentUser();
  if (u) {
    box.innerHTML = `<h3 style="color:#fff;font-size:13px;margin-bottom:8px">سلام، ${u.name}</h3>
      <a href="account.html" class="MyButton1">حساب کاربری</a>
      <button onclick="logoutUser()" class="MyButton1" style="background:#ef4444">خروج</button>`;
  }
  btn.onclick = () => box.classList.toggle('active');
  document.addEventListener('click', e => {
    if (!btn.contains(e.target) && !box.contains(e.target)) box.classList.remove('active');
  });
}

window.logoutUser = function() {
  localStorage.removeItem('currentUser');
  showToast('خارج شدید');
  setTimeout(() => location.reload(), 800);
};

// ─── Hamburger menu ───────────────────────────────────────
function _initHamburger() {
  const hbtn = document.getElementById('hamburger-btn');
  const side = document.getElementById('side-menu');
  const overlay = document.getElementById('menu-overlay');
  const close = document.getElementById('close-menu-btn');
  if (!hbtn || !side) return;
  const open = () => { side.classList.add('open'); overlay?.classList.add('active'); document.body.style.overflow = 'hidden'; };
  const closeM = () => { side.classList.remove('open'); overlay?.classList.remove('active'); document.body.style.overflow = ''; };
  hbtn.addEventListener('click', open);
  close?.addEventListener('click', closeM);
  overlay?.addEventListener('click', closeM);
}

// ─── Cart sidebar ─────────────────────────────────────────
function _initCartSidebar() {
  const btn = document.getElementById('cart-btn');
  const panel = document.getElementById('cart-panel');
  const closeBtn = document.getElementById('close-cart');
  const itemsEl = document.getElementById('cart-items');
  const totalEl = document.getElementById('cart-total');
  const viewBtn = document.getElementById('view-cart');
  const chkBtn = document.getElementById('checkout-btn');
  if (!btn || !panel) return;

  function renderSidebar() {
    const cart = loadData('cart', []);
    if (!itemsEl) return;
    itemsEl.innerHTML = '';
    let total = 0;
    if (cart.length === 0) {
      itemsEl.innerHTML = '<p style="text-align:center;color:#888;padding:20px">سبد خرید خالی است</p>';
    } else {
      cart.forEach((item, i) => {
        total += (item.price || 0) * (item.quantity || 1);
        const d = document.createElement('div');
        d.className = 'cart-item';
        d.innerHTML = `<img src="${item.img || item.image || ''}" style="width:50px;height:50px;object-fit:cover;border-radius:8px">
          <div class="cart-item-details" style="flex:1;padding:0 8px">
            <h4 style="font-size:12px;color:#fff">${item.name}</h4>
            <div style="color:#a855f7;font-size:12px">${formatPrice(item.price)}</div>
            <div style="display:flex;align-items:center;gap:8px;margin-top:4px">
              <button onclick="sidebarChange(${i},-1)" style="background:#333;border:none;color:#fff;width:22px;height:22px;border-radius:6px;cursor:pointer">-</button>
              <span style="color:#fff;font-size:12px">${item.quantity}</span>
              <button onclick="sidebarChange(${i},1)" style="background:#333;border:none;color:#fff;width:22px;height:22px;border-radius:6px;cursor:pointer">+</button>
            </div>
          </div>
          <button onclick="sidebarRemove(${i})" style="background:none;border:none;color:#ef4444;cursor:pointer;font-size:16px">×</button>`;
        itemsEl.appendChild(d);
      });
    }
    if (totalEl) totalEl.textContent = 'جمع: ' + formatPrice(total);
  }

  window.sidebarChange = (i, d) => {
    let cart = loadData('cart', []);
    cart[i].quantity = Math.max(1, (cart[i].quantity || 1) + d);
    saveData('cart', cart); _refreshHeaderCounts(); renderSidebar();
  };
  window.sidebarRemove = (i) => {
    let cart = loadData('cart', []);
    cart.splice(i, 1); saveData('cart', cart); _refreshHeaderCounts(); renderSidebar();
  };

  btn.addEventListener('click', () => { panel.classList.add('open'); renderSidebar(); });
  closeBtn?.addEventListener('click', () => panel.classList.remove('open'));
  viewBtn?.addEventListener('click', () => { panel.classList.remove('open'); window.location.href = 'Cart.html'; });
  chkBtn?.addEventListener('click', () => { panel.classList.remove('open'); window.location.href = 'checkout.html'; });
  renderSidebar();
}

// ─── Wishlist button in header ───────────────────────────
function _initFavBtn() {
  const favBtn = document.getElementById('fav-btn');
  if (favBtn) favBtn.addEventListener('click', () => window.location.href = 'wishlist.html');
}

// ─── Game page floating button ────────────────────────────
// صفحات بازی (Fortnite, NBA, ...) دکمه شناور کنار صفحه دارن
function addGameFloatingBtn(productId, productName, productPrice, productImg) {
  const btn = document.createElement('div');
  btn.id = 'game-float-btn';
  btn.innerHTML = `<span style="writing-mode:vertical-rl;text-orientation:mixed;font-size:13px">🛒 خرید بازی</span>`;
  btn.style.cssText = `position:fixed;left:0;top:50%;transform:translateY(-50%);
    background:linear-gradient(135deg,#7c3aed,#a855f7);color:#fff;padding:14px 10px;
    border-radius:0 12px 12px 0;cursor:pointer;z-index:800;writing-mode:vertical-rl;
    font-family:Vazir,sans-serif;font-size:13px;letter-spacing:1px;
    box-shadow:4px 0 20px rgba(124,58,237,.5);transition:.3s;`;
  btn.onmouseenter = () => btn.style.paddingLeft = '18px';
  btn.onmouseleave = () => btn.style.paddingLeft = '10px';
  btn.onclick = () => addToCart({ id: productId, name: productName, price: productPrice, img: productImg });
  document.body.appendChild(btn);
}

// ─── Init everything on DOMContentLoaded ─────────────────
document.addEventListener('DOMContentLoaded', () => {
  _initSearch();
  _initLoginBox();
  _initHamburger();
  _initCartSidebar();
  _initFavBtn();
  _refreshHeaderCounts();
});