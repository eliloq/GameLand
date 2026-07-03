/* ============================================================
   GameShop - userStorage.js
   هسته مشترک ذخیره‌سازی per-user. این فایل باید قبل از همه‌ی
   اسکریپت‌های دیگه (header&footer.js, Cart.js, checkout.js,
   account.js, product-detail.js, ...) در هر صفحه لود بشه.
   هدف: سبد خرید/علاقه‌مندی/سفارش هر کاربر کاملاً جدا از بقیه باشه.
   ============================================================ */
(function (global) {
  function currentUser() {
    try { return JSON.parse(localStorage.getItem('currentUser')) || null; }
    catch { return null; }
  }

  function gsKey(key) {
    const u = currentUser();
    return u && u.email ? `user_${u.email}_${key}` : `guest_${key}`;
  }

  function gsLoad(key, fallback) {
    try {
      const raw = localStorage.getItem(gsKey(key));
      return raw ? JSON.parse(raw) : fallback;
    } catch { return fallback; }
  }

  function gsSave(key, value) {
    localStorage.setItem(gsKey(key), JSON.stringify(value));
    // برای اطلاع دادن به تب‌ها/صفحات دیگه
    window.dispatchEvent(new CustomEvent('gsDataChanged', { detail: { key } }));
  }

  function gsToast(msg) {
    let t = document.getElementById('_gs_login_toast');
    if (!t) {
      t = document.createElement('div');
      t.id = '_gs_login_toast';
      t.style.cssText = `position:fixed;bottom:24px;left:50%;transform:translateX(-50%);
        background:#1e1e2e;border:1px solid #ef4444;color:#fff;padding:12px 24px;
        border-radius:12px;font-size:14px;z-index:99999;display:none;
        box-shadow:0 4px 24px rgba(239,68,68,.4);transition:.3s;font-family:Vazir,sans-serif;`;
      document.body.appendChild(t);
    }
    t.textContent = msg;
    t.style.display = 'block';
    clearTimeout(t._timer);
    t._timer = setTimeout(() => { t.style.display = 'none'; }, 2600);
  }

  // قبل از اضافه کردن به سبد/علاقه‌مندی یا هر عملیات نیازمند حساب کاربری صدا زده میشه
  // اگه کاربر لاگین نکرده باشه، پیام میده و کاربر رو (در صورت تمایل) به صفحه ورود می‌بره
  function gsRequireLogin(opts) {
    opts = opts || {};
    if (currentUser()) return true;
    gsToast(opts.message || 'برای این کار ابتدا باید وارد حساب کاربری خود شوید');
    if (opts.redirect !== false) {
      setTimeout(() => { window.location.href = 'login.html'; }, 1200);
    }
    return false;
  }

  global.gsToast = gsToast;
  global.gsRequireLogin = gsRequireLogin;

  global.gsCurrentUser = currentUser;
  global.gsKey = gsKey;
  global.gsLoad = gsLoad;
  global.gsSave = gsSave;
})(window);
