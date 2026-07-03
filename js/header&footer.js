// ========== مدیریت موجودی با localStorage ==========

// موجودی پایه محصولات (اگر هنوز در localStorage نیست، از این استفاده می‌شود)
const BASE_STOCK = {
  1: 8, 2: 5, 3: 12, 4: 3, 5: 6,
  6: 4, 7: 10, 8: 7, 9: 2, 10: 9,
  11: 5, 12: 6
};

function getStock(productId) {
  const stored = localStorage.getItem('stock_' + productId);
  if (stored !== null) return parseInt(stored);
  return BASE_STOCK[productId] ?? 0;
}

function setStock(productId, amount) {
  localStorage.setItem('stock_' + productId, Math.max(0, amount));
}

function reduceStockAfterOrder(cartItems) {
  cartItems.forEach(item => {
    const current = getStock(item.id);
    setStock(item.id, current - (item.quantity || 1));
  });
}

// این تابع را global می‌کنیم تا از صفحه checkout قابل دسترس باشد
window.getStock = getStock;
window.setStock = setStock;
window.reduceStockAfterOrder = reduceStockAfterOrder;
// ========== سبد خرید ==========
  let cart = [];
  let wishlist = [];

  function parseStoredArray(key) {
      // داده‌ها حالا per-user ذخیره می‌شن (با کمک js/userStorage.js)
      const parsed = window.gsLoad ? window.gsLoad(key, []) : [];
      return Array.isArray(parsed) ? parsed : [];
  }

  function updateHeaderCounts() {
      const cartCountSpan = document.getElementById('cart-count');
      const favCountSpan = document.getElementById('fav-count');
      const count = cart.reduce((sum, item) => sum + (item.quantity || 1), 0);

      if (cartCountSpan) cartCountSpan.textContent = count;
      if (favCountSpan) favCountSpan.textContent = wishlist.length;
  }

  function loadHeaderState() {
      cart = parseStoredArray('cart');
      wishlist = parseStoredArray('wishlist');
      updateHeaderCounts();
  }

  // فرمت قیمت
  function formatPrice(price) {
      return price.toString().replace(/\B(?=(\d{3})+(?!\d))/g, ",");
  }

  // نمایش پیام
  function showToast(message) {
      const existingToast = document.querySelector('.cart-toast');
      if (existingToast) existingToast.remove();

      const toast = document.createElement('div');
      toast.className = 'cart-toast';
      toast.textContent = message;
      document.body.appendChild(toast);
      setTimeout(() => toast.remove(), 2000);
  }

  // آپدیت سبد خرید
function updateCartUI() {
    const container = document.getElementById('cart-items');
    const totalEl = document.getElementById('cart-total');
    const cartCountSpan = document.getElementById('cart-count');

    if (!container) return;

    let total = 0;
    let count = 0;
    container.innerHTML = '';

    if (cart.length === 0) {
        container.innerHTML = '<div style="text-align: center; color: #888; padding: 40px;">سبد خرید خالی است</div>';
    } else {
        cart.forEach((item, idx) => {
            const itemTotal = item.price * item.quantity;
            total += itemTotal;
            count += item.quantity;

            const stock = window.getStock ? window.getStock(item.id) : (item.stock ?? 999);
            const isMaxed = item.quantity >= stock;

            const cartItem = document.createElement('div');
            cartItem.className = 'cart-item';
            cartItem.innerHTML = `
                <img src="${item.img || 'images/logo6.png'}" alt="${item.name}">
                <div class="cart-item-details">
                    <h4>${item.name}</h4>
                    <div class="cart-item-price">${formatPrice(item.price)} تومان</div>
                    <div class="quantity-controls">
                        <button class="cart-dec" data-idx="${idx}">-</button>
                        <span>${item.quantity}</span>
                        <button class="cart-inc" data-idx="${idx}" ${isMaxed ? 'disabled' : ''}
                            style="${isMaxed ? 'opacity:0.4; cursor:not-allowed;' : ''}">+</button>
                    </div>
                </div>
                <div class="cart-remove" data-idx="${idx}">✕</div>
            `;
            container.appendChild(cartItem);
        });
    }

    if (totalEl) totalEl.innerHTML = 'مجموع: ' + formatPrice(total) + ' تومان';
    if (cartCountSpan) cartCountSpan.textContent = count;
    const favCountSpan = document.getElementById('fav-count');
    if (favCountSpan) favCountSpan.textContent = wishlist.length;

    document.querySelectorAll('.cart-inc').forEach(btn => {
        btn.onclick = (e) => {
            e.stopPropagation();
            const idx = parseInt(btn.dataset.idx);
            const item = cart[idx];
            const stock = window.getStock ? window.getStock(item.id) : (item.stock ?? 999);

            if (item.quantity >= stock) {
                showToast(`موجودی "${item.name}" فقط ${stock} عدد است و بیشتر نمیشه اضافه کرد`);
                return;
            }

            cart[idx].quantity++;
            updateCartUI();
            saveCartToLocal();
            if (window.refreshCartPage) {
                window.refreshCartPage();
            }
        };
    });

    document.querySelectorAll('.cart-dec').forEach(btn => {
        btn.onclick = (e) => {
            e.stopPropagation();
            const idx = parseInt(btn.dataset.idx);
            if (cart[idx].quantity > 1) {
                cart[idx].quantity--;
            } else {
                cart.splice(idx, 1);
            }
            updateCartUI();
            saveCartToLocal();
        };
    });

    document.querySelectorAll('.cart-remove').forEach(btn => {
        btn.onclick = (e) => {
            e.stopPropagation();
            const idx = parseInt(btn.dataset.idx);
            cart.splice(idx, 1);
            updateCartUI();
            saveCartToLocal();
            showToast('محصول از سبد خرید حذف شد');
        };
    });
}

  function saveCartToLocal() {

      if (window.gsSave) { window.gsSave('cart', cart); } else { localStorage.setItem('cart', JSON.stringify(cart)); }

      updateHeaderCounts();

      updateCartUI();

      window.dispatchEvent(new Event('cartUpdated'));
  }

  function loadCartFromLocal() {
      cart = parseStoredArray('cart');
      updateCartUI();
  }

  // ========== رویدادهای هدر ==========
  // باز کردن سبد خرید
  const cartBtn = document.getElementById('cart-btn');
  const cartPanel = document.getElementById('cart-panel');
  const closeCart = document.getElementById('close-cart');

  if (cartBtn && cartPanel) {
      cartBtn.addEventListener('click', (e) => {
          e.stopPropagation();
          cartPanel.classList.add('open');
      });
  }

  if (closeCart && cartPanel) {
      closeCart.addEventListener('click', () => {
          cartPanel.classList.remove('open');
      });
  }

  // بستن با کلیک بیرون
  document.addEventListener('click', (e) => {
      if (cartPanel && cartPanel.classList.contains('open') &&
          !cartPanel.contains(e.target) &&
          cartBtn && !cartBtn.contains(e.target)) {
          cartPanel.classList.remove('open');
      }
  });

  // دکمه‌های سبد
  const viewCartBtn = document.getElementById('view-cart');
  const checkoutBtn = document.getElementById('checkout-btn');

  if (viewCartBtn) {
      viewCartBtn.addEventListener('click', () => {
          window.location.href = 'cart.html';
      });
  }

  if (checkoutBtn) {
      checkoutBtn.addEventListener('click', () => {
          if (cart.length === 0) {
              showToast('سبد خرید شما خالی است');
          } else {
              window.location.href = 'checkout.html';
          }
      });
  }

  // ========== منوی همبرگر ==========
  const hamburgerBtn = document.getElementById('hamburger-btn');
  const sideMenu = document.getElementById('side-menu');
  const menuOverlay = document.getElementById('menu-overlay');
  const closeMenuBtn = document.getElementById('close-menu-btn');

  if (hamburgerBtn && sideMenu && menuOverlay) {
      hamburgerBtn.addEventListener('click', () => {
          sideMenu.classList.add('open');
          menuOverlay.classList.add('active');
          document.body.style.overflow = 'hidden';
      });

      if (closeMenuBtn) {
          closeMenuBtn.addEventListener('click', () => {
              sideMenu.classList.remove('open');
              menuOverlay.classList.remove('active');
              document.body.style.overflow = '';
          });
      }

      menuOverlay.addEventListener('click', () => {
          sideMenu.classList.remove('open');
          menuOverlay.classList.remove('active');
          document.body.style.overflow = '';
      });
  }

  // ========== جستجو و لاگین ==========
  const searchBtn = document.getElementById('search-btn');
  const searchForm = document.getElementById('searchForm');
  const loginBtn = document.getElementById('login-btn');
  const loginBox = document.getElementById('loginBox');

  function getCurrentUser() {
      try {
          return JSON.parse(localStorage.getItem('currentUser'));
      } catch {
          return null;
      }
  }

  function escapeHtml(text) {
      const div = document.createElement('div');
      div.textContent = text;
      return div.innerHTML;
  }

  function renderLoginBox() {
      if (!loginBox) return;

      const user = getCurrentUser();

      if (user) {
          const displayName = user.name || user.username || user.email || 'کاربر';
          loginBox.innerHTML = `
              <h3>سلام، ${escapeHtml(displayName)}</h3>
              <a href="./account.html" class="login-btn-link">حساب کاربری</a>
              <button type="button" class="login-btn-link" id="header-logout-btn">خروج</button>
          `;

          const logoutBtn = document.getElementById('header-logout-btn');
          if (logoutBtn) {
              logoutBtn.addEventListener('click', (e) => {
                  e.stopPropagation();
                  localStorage.removeItem('currentUser');
                  loginBox.classList.remove('active');
                  renderLoginBox();
              });
          }
      } else {
          loginBox.innerHTML = `
              <h3>ورود یا ثبت نام</h3>
              <a href="./login.html" class="login-btn-link">ورود</a>
              <a href="./register.html" class="login-btn-link">ثبت نام</a>
          `;
      }
  }

  renderLoginBox();

  if (searchBtn && searchForm) {
      searchBtn.addEventListener('click', (e) => {
          e.stopPropagation();
          searchForm.classList.toggle('active');
          if (loginBox) loginBox.classList.remove('active');
      });
  }

  if (loginBtn && loginBox) {
      loginBtn.addEventListener('click', (e) => {
          e.stopPropagation();
          renderLoginBox();
          loginBox.classList.toggle('active');
          if (searchForm) searchForm.classList.remove('active');
      });
  }

  document.addEventListener('click', () => {
      if (searchForm) searchForm.classList.remove('active');
      if (loginBox) loginBox.classList.remove('active');
  });

  if (searchForm) searchForm.addEventListener('click', e => e.stopPropagation());

  // ========== سرچ: ریدایرکت به صفحه محصولات با query ==========
  if (searchForm) {
      searchForm.addEventListener('submit', (e) => {
          e.preventDefault();
          const input = searchForm.querySelector('input[type="search"]');
          const query = input ? input.value.trim() : '';
          if (query) {
              window.location.href = 'accesories.html?search=' + encodeURIComponent(query);
          }
      });
  }
  if (loginBox) loginBox.addEventListener('click', e => e.stopPropagation());

  // ========== تم ==========
  function applyTheme() {
      const saved = localStorage.getItem('theme') || 'dark-mode';
      document.body.classList.remove('dark-mode', 'light-mode');
      document.body.classList.add(saved);
  }

  function toggleTheme() {
      const isDark = document.body.classList.contains('dark-mode');
      const next = isDark ? 'light-mode' : 'dark-mode';
      document.body.classList.remove('dark-mode', 'light-mode');
      document.body.classList.add(next);
      localStorage.setItem('theme', next);
  }

  applyTheme();

  const themeToggle = document.getElementById('themeToggle');
  const themeToggleMobile = document.getElementById('themeToggleMobile');
  if (themeToggle) themeToggle.addEventListener('click', toggleTheme);
  if (themeToggleMobile) themeToggleMobile.addEventListener('click', toggleTheme);

  // بارگذاری سبد خرید و وضعیت علاقه‌مندی
  loadHeaderState();
  loadCartFromLocal();

  window.refreshHeaderState = () => {
      loadHeaderState();
      updateCartUI();
  };

  window.addEventListener('storage', (e) => {
      if (['cart', 'wishlist', 'currentUser'].includes(e.key)) {
          window.refreshHeaderState();
      }
  });
  window.addEventListener('gsDataChanged', (e) => {
      if (['cart', 'wishlist'].includes(e.detail && e.detail.key)) {
          window.refreshHeaderState();
      }
  });

  // علاقه‌مندی‌ها
  const favBtn = document.getElementById('fav-btn');
  if (favBtn) {
      favBtn.addEventListener('click', () => {
          window.location.href = 'account.html#wishlist';
      });
  }