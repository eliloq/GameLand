// ==========================================
// لایت/دارک مود کامل برای سایت GameShop
// ==========================================

(function() {
    // === تنظیمات اولیه ===
    const THEME_KEY = "gameshop_theme";
    let currentTheme = localStorage.getItem(THEME_KEY) || "dark";

    // === استایل‌های لایت مود ===
    const lightModeStyles = `
        /* ========== لایت مود اصلی ========== */
        body.light-mode {
            background: #f5f7fa !important;
            color: #1a1a2e !important;
        }
        
        /* هدر در لایت مود */
        body.light-mode .header {
            background: rgba(255, 255, 255, 0.98) !important;
            box-shadow: 0 2px 20px rgba(0, 0, 0, 0.08) !important;
        }
        
        body.light-mode .navbar a {
            color: #333 !important;
        }
        
        body.light-mode .navbar a:hover {
            color: #674BD2 !important;
        }
        
        /* فوتر در لایت مود */
        body.light-mode footer {
            background: #ffffff !important;
            box-shadow: 3px -8px 15px 4px rgba(0, 0, 0, 0.05) !important;
        }
        
        body.light-mode footer .col h3 {
            color: #674BD2 !important;
        }
        
        body.light-mode footer ul li a {
            color: #555 !important;
        }
        
        body.light-mode footer ul li a:hover {
            color: #674BD2 !important;
        }
        
        /* محصولات و کارت‌ها */
        body.light-mode .p-box,
        body.light-mode .product-info,
        body.light-mode .description-section,
        body.light-mode .related-card,
        body.light-mode .card,
        body.light-mode .intro-card,
        body.light-mode .feature-card,
        body.light-mode .read-more-section,
        body.light-mode .filter-sidebar,
        body.light-mode .summary-card,
        body.light-mode .cart-card,
        body.light-mode .order-summary,
        body.light-mode .payment-form,
        body.light-mode .profile-header,
        body.light-mode .stat-card,
        body.light-mode .chart-container,
        body.light-mode .settings-card,
        body.light-mode .wishlist-card,
        body.light-mode .addresses-card {
            background: #ffffff !important;
            border-color: #e0e0e0 !important;
            color: #1a1a2e !important;
        }
        
        /* متن‌ها */
        body.light-mode .p-content h3,
        body.light-mode .product-info h1,
        body.light-mode .description-section p,
        body.light-mode .content-text,
        body.light-mode .intro-card p,
        body.light-mode .feature-card p {
            color: #444 !important;
        }
        
        body.light-mode .current-price,
        body.light-mode .related-current-price {
            color: #674BD2 !important;
        }
        
        body.light-mode .old-price {
            color: #999 !important;
        }
        
        body.light-mode .product-category,
        body.light-mode .meta-info-item .label {
            color: #888 !important;
        }
        
        body.light-mode .meta-info-item .value {
            color: #333 !important;
        }
        
        /* سبد خرید کشویی */
        body.light-mode #cart-panel {
            background: #ffffff !important;
            border-right-color: #674BD2 !important;
        }
        
        body.light-mode .cart-item {
            background: #f8f9fa !important;
            border-color: #e0e0e0 !important;
        }
        
        body.light-mode .cart-item-details h4 {
            color: #333 !important;
        }
        
        /* منوی کناری */
        body.light-mode .side-menu {
            background: #ffffff !important;
        }
        
        body.light-mode .side-menu a {
            color: #333 !important;
            border-bottom-color: #eee !important;
        }
        
        body.light-mode .side-menu a:hover {
            background: rgba(103, 75, 210, 0.1) !important;
            color: #674BD2 !important;
        }
        
        /* جستجو و لاگین */
        body.light-mode .search-form {
            background: #ffffff !important;
            border: 1px solid #ddd !important;
        }
        
        body.light-mode .search-form input {
            color: #333 !important;
        }
        
        body.light-mode .login-form {
            background: #ffffff !important;
            box-shadow: 0 4px 20px rgba(0, 0, 0, 0.1) !important;
        }
        
        body.light-mode .login-form h3 {
            color: #333 !important;
        }
        
        /* فیلترها */
        body.light-mode .filter-group input {
            background: #f5f7fa !important;
            border-color: #ddd !important;
            color: #333 !important;
        }
        
        body.light-mode .filter-group label,
        body.light-mode .category-title {
            color: #555 !important;
        }
        
        body.light-mode .category-list li a {
            color: #666 !important;
        }
        
        body.light-mode .category-list li a:hover {
            background: rgba(103, 75, 210, 0.1) !important;
            color: #674BD2 !important;
        }
        
        /* دکمه‌ها */
        body.light-mode .sort-btn {
            background: #f0f2f5 !important;
            border-color: #ddd !important;
            color: #555 !important;
        }
        
        body.light-mode .sort-btn.active {
            background: linear-gradient(135deg, #674BD2, #8e44ad) !important;
            color: #fff !important;
        }
        
        /* صفحه اکانت */
        body.light-mode .profile-details h2 {
            color: #1a1a2e !important;
        }
        
        body.light-mode .profile-details p {
            color: #666 !important;
        }
        
        body.light-mode .form-group input,
        body.light-mode .form-group textarea,
        body.light-mode .modal-content input,
        body.light-mode .modal-content textarea {
            background: #f5f7fa !important;
            border-color: #ddd !important;
            color: #333 !important;
        }
        
        body.light-mode .address-card {
            background: #f8f9fa !important;
            border-color: #e0e0e0 !important;
        }
        
        body.light-mode .address-card strong {
            color: #333 !important;
        }
        
        /* toast */
        body.light-mode .toast {
            background: linear-gradient(135deg, #674BD2, #8e44ad) !important;
            color: #fff !important;
        }
        
        /* اسکرول بار در لایت مود */
        body.light-mode ::-webkit-scrollbar-track {
            background: #f0f2f5 !important;
        }
        
        body.light-mode ::-webkit-scrollbar-thumb {
            background: #ccc !important;
        }
        
        body.light-mode ::-webkit-scrollbar-thumb:hover {
            background: #aaa !important;
        }
        
        /* تب‌ها */
        body.light-mode .tab-btn {
            background: #f0f2f5 !important;
            border-color: #ddd !important;
            color: #555 !important;
        }
        
        body.light-mode .tab-btn.active {
            background: linear-gradient(135deg, #674BD2, #8e44ad) !important;
            color: #fff !important;
        }
        
        /* وضعیت موجودی */
        body.light-mode .in-stock {
            color: #2ecc71 !important;
        }
        
        /* بخش آمار */
        body.light-mode .stat-number {
            color: #674BD2 !important;
        }
        
        /* سطح کاربری */
        body.light-mode .level-section {
            background: rgba(0, 0, 0, 0.03) !important;
        }
        
        body.light-mode .discount-code {
            background: rgba(103, 75, 210, 0.1) !important;
        }
    `;

    // === اضافه کردن استایل به صفحه ===
    const styleTag = document.createElement("style");
    styleTag.textContent = lightModeStyles;
    document.head.appendChild(styleTag);

    // === تابع اعمال تم ===
    function applyTheme(theme) {
        if (theme === "light") {
            document.body.classList.add("light-mode");
        } else {
            document.body.classList.remove("light-mode");
        }

        // به‌روزرسانی آیکون دکمه
        const themeBtn = document.getElementById("theme-toggle-btn");
        if (themeBtn) {
            themeBtn.innerHTML = theme === "light" ? "🌙" : "☀️";
            themeBtn.setAttribute("aria-label", theme === "light" ? "حالت تاریک" : "حالت روشن");
        }

        localStorage.setItem(THEME_KEY, theme);
        currentTheme = theme;
    }

    // === تابع تغییر تم ===
    function toggleTheme() {
        const newTheme = currentTheme === "dark" ? "light" : "dark";
        applyTheme(newTheme);

        // نمایش پیام
        showToastMessage(newTheme === "light" ? "✨ حالت روشن فعال شد" : "🌙 حالت تاریک فعال شد");
    }

    // === تابع نمایش پیام موقت ===
    function showToastMessage(message) {
        let toast = document.getElementById("theme-toast");
        if (!toast) {
            toast = document.createElement("div");
            toast.id = "theme-toast";
            toast.style.cssText = `
                position: fixed;
                bottom: 30px;
                left: 50%;
                transform: translateX(-50%);
                background: linear-gradient(135deg, #674BD2, #8e44ad);
                color: white;
                padding: 12px 24px;
                border-radius: 50px;
                z-index: 10000;
                font-size: 14px;
                font-weight: bold;
                box-shadow: 0 4px 15px rgba(0,0,0,0.2);
                opacity: 0;
                transition: opacity 0.3s ease;
                pointer-events: none;
                white-space: nowrap;
                font-family: 'Vazir', sans-serif;
            `;
            document.body.appendChild(toast);
        }

        toast.textContent = message;
        toast.style.opacity = "1";

        setTimeout(() => {
            toast.style.opacity = "0";
        }, 2000);
    }

    // === ایجاد دکمه تغییر تم در هدر ===
    function addThemeButton() {
        // بررسی وجود دکمه
        if (document.getElementById("theme-toggle-btn")) return;

        // پیدا کردن مکان مناسب در هدر
        const headerIcons = document.querySelector(".header .iicon");
        if (!headerIcons) return;

        // ایجاد دکمه
        const themeBtn = document.createElement("button");
        themeBtn.id = "theme-toggle-btn";
        themeBtn.className = "icon-btn";
        themeBtn.setAttribute("aria-label", "تغییر تم");
        themeBtn.style.cssText = `
            background: linear-gradient(135deg, #674BD2, #8e44ad);
            border: none;
            width: 42px;
            height: 42px;
            border-radius: 50%;
            cursor: pointer;
            display: flex;
            align-items: center;
            justify-content: center;
            transition: all 0.3s ease;
        `;
        themeBtn.innerHTML = currentTheme === "light" ? "🌙" : "☀️";
        themeBtn.onclick = toggleTheme;

        // اضافه کردن به هدر (جلوی آیکون قلب)
        const favWrap = document.querySelector(".header .fav-wrap");
        if (favWrap) {
            headerIcons.insertBefore(themeBtn, favWrap);
        } else {
            headerIcons.appendChild(themeBtn);
        }
    }

    // === ذخیره تم در localStorage برای همه صفحات ===
    // این تابع باعث می‌شود تم در تمام صفحات هماهنگ باشد

    // === اجرای اولیه ===
    function initTheme() {
        applyTheme(currentTheme);
        addThemeButton();
    }

    // صبر برای بارگذاری کامل DOM
    if (document.readyState === "loading") {
        document.addEventListener("DOMContentLoaded", initTheme);
    } else {
        initTheme();
    }

    // همچنین برای صفحاتی که محتوای داینامیک دارند (مثل محصولات)
    // یک MutationObserver برای اعمال تم به المان‌های جدید
    const observer = new MutationObserver(function(mutations) {
        // اگر دکمه وجود نداشت، دوباره ایجاد کن
        if (!document.getElementById("theme-toggle-btn")) {
            addThemeButton();
        }
    });

    observer.observe(document.body, {
        childList: true,
        subtree: true
    });

})();