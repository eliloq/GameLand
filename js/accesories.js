// ========== MULTI-USER STORAGE ==========
const currentUser = JSON.parse(localStorage.getItem("currentUser")) || null;

function storageKey(key) {
    return currentUser ? `user_${currentUser.email}_${key}` : `guest_${key}`;
}

function loadData(key, fallback) {
    try {
        const raw = localStorage.getItem(storageKey(key));
        return raw ? JSON.parse(raw) : fallback;
    } catch (e) { return fallback; }
}

function saveData(key, value) {
    localStorage.setItem(storageKey(key), JSON.stringify(value));
}

// ========== STATE ==========
let cart = loadData("cart", []);
let wishlist = loadData("wishlist", []);
let currentCategory = "all";
let currentSort = "default";
let currentFilter = { search: "", minPrice: null, maxPrice: null };

// ========== TOOLS ==========
function formatPrice(price) {
    return price.toString().replace(/\B(?=(\d{3})+(?!\d))/g, ",");
}

function showToast(msg) {
    const toast = document.createElement("div");
    toast.className = "toast";
    toast.textContent = msg;
    document.body.appendChild(toast);
    setTimeout(() => toast.remove(), 2000);
}

// ========== CART ==========
function saveCart() {
    saveData("cart", cart);
    updateCartUI();
}

function updateCartUI() {
    let total = 0,
        count = 0;
    const container = document.getElementById("cart-items");
    if (!container) return;
    container.innerHTML = "";

    cart.forEach((item, idx) => {
        const finalPrice = item.discount ? item.price * (1 - item.discount / 100) : item.price;
        total += finalPrice * item.quantity;
        count += item.quantity;
        container.innerHTML += `
            <div class="cart-item">
                <img src="${item.img}">
                <div class="cart-item-details">
                    <h4>${item.name}</h4>
                    <div class="cart-item-price">${formatPrice(Math.round(finalPrice * item.quantity))} تومان</div>
                    <div class="quantity-controls">
                        <button class="cart-dec" data-idx="${idx}">-</button>
                        <span>${item.quantity}</span>
                        <button class="cart-inc" data-idx="${idx}">+</button>
                    </div>
                </div>
                <div class="cart-remove" data-idx="${idx}">✕</div>
            </div>`;
    });

    document.getElementById("cart-count").textContent = count;
    document.getElementById("cart-total").innerHTML = "مجموع: " + formatPrice(Math.round(total)) + " تومان";

    document.querySelectorAll(".cart-inc").forEach(btn => {
        btn.onclick = () => {
            cart[btn.dataset.idx].quantity++;
            saveCart();
        };
    });
    document.querySelectorAll(".cart-dec").forEach(btn => {
        btn.onclick = () => {
            if (--cart[btn.dataset.idx].quantity <= 0) cart.splice(btn.dataset.idx, 1);
            saveCart();
        };
    });
    document.querySelectorAll(".cart-remove").forEach(btn => {
        btn.onclick = () => {
            cart.splice(btn.dataset.idx, 1);
            saveCart();
        };
    });
}

// ========== WISHLIST ==========
function saveWishlist() {
    saveData("wishlist", wishlist);
    const favCount = document.getElementById("fav-count");
    if (favCount) favCount.textContent = wishlist.length;
}

// ========== PRODUCTS ==========
const products = [
    { id: 1, name: "هدفون بی‌سیم PULSE Elite™", price: 1019400, category: "headphone", img: "images/products/PULSE-Elite-headset-image-block-01-en-06sep23.webp", date: "2024-01-15", discount: 10 },
    { id: 2, name: "هدفون بی‌سیم PULSE Explore™", price: 1139400, category: "headphone", img: "images/products/PULSE-Explore-earbuds-hero-image-block-01-en-08sep23.webp", date: "2024-01-20", discount: 0 },
    { id: 3, name: "هدفون Razer Hammerhead", price: 959400, category: "headphone", img: "images/products/PULSE-Elite-headset-image-block-01-en-06sep23.png", date: "2023-11-10", discount: 15 },
    { id: 4, name: "هدفون PDP Airlite Pro", price: 779400, category: "headphone", img: "images/products/PULSE-Elite-headset-im-01-en-06sep23.png", date: "2023-10-05", discount: 0 },
    { id: 5, name: "کنترلر DualSense Edge™", price: 1199400, category: "controller", img: "images/products/DualSense-Edge-image-block-01-en-12sep22.webp", date: "2024-02-01", discount: 5 },
    { id: 6, name: "PlayStation Portal Remote", price: 1559400, category: "other", img: "images/products/ps-portal-remote-player-ui-product-strand-02-en-29aug23.webp", date: "2023-12-15", discount: 0 },
    { id: 7, name: "استیشن شارژ DualSense", price: 659400, category: "other", img: "images/products/DualSense-Edge-image-block-01-en-12sep22.png", date: "2023-09-20", discount: 20 },
    { id: 8, name: "کنترلر DUALSHOCK®4", price: 659400, category: "controller", img: "images/products/dualshock-4-red-blue-white-image-block-01-en-11apr22.webp", date: "2023-08-10", discount: 0 },
    { id: 9, name: "فرمان Thrustmaster T248", price: 2159400, category: "wheel", img: "images/products/Thrustmaster-T248-image-block-01-en-09jan24.webp", date: "2024-01-05", discount: 8 },
    { id: 10, name: "فرمان Thrustmaster T300", price: 839400, category: "wheel", img: "images/products/Thrustmaster-T300RS-GT-image-block-01-en-09jan24.webp", date: "2023-11-25", discount: 0 },
    { id: 11, name: "فرمان Hori Racing Apex", price: 899400, category: "wheel", img: "images/products/Hori-Racing-Wheel-Apex-image-block-01-en-09jan24.webp", date: "2023-10-30", discount: 12 },
    { id: 12, name: "جوی استیک پرواز", price: 1199400, category: "controller", img: "images/products/flight.png", date: "2023-12-01", discount: 0 }
];

function sortProducts(arr) {
    const sorted = [...arr];
    switch (currentSort) {
        case 'price-asc':
            return sorted.sort((a, b) => a.price - b.price);
        case 'price-desc':
            return sorted.sort((a, b) => b.price - a.price);
        case 'newest':
            return sorted.sort((a, b) => new Date(b.date) - new Date(a.date));
        default:
            return sorted;
    }
}

function goToDetail(productId) {
    localStorage.setItem("selectedProductId", productId);
    window.location.href = "product-detail.html";
}
window.goToDetail = goToDetail;

function updateActiveTags() {
    document.querySelectorAll('.category-tag, .chip').forEach(tag => {
        tag.classList.toggle('active', tag.dataset.cat === currentCategory);
    });
}

function renderProducts() {
    let filtered = products.filter(p => {
        if (currentCategory !== "all" && p.category !== currentCategory) return false;
        const matchSearch = p.name.toLowerCase().includes(currentFilter.search.toLowerCase());
        const matchMin = !currentFilter.minPrice || p.price >= currentFilter.minPrice;
        const matchMax = !currentFilter.maxPrice || p.price <= currentFilter.maxPrice;
        return matchSearch && matchMin && matchMax;
    });

    filtered = sortProducts(filtered);
    const container = document.getElementById("productsContainer");
    container.innerHTML = "";
    document.getElementById("productsCount").textContent = filtered.length + " محصول";

    if (!filtered.length) {
        container.innerHTML = `<div style="text-align:center;color:#777;padding:50px;">محصولی یافت نشد</div>`;
        return;
    }

    filtered.forEach(p => {
                const isInWishlist = wishlist.some(item => item.id === p.id);
                const finalPrice = p.discount > 0 ? p.price * (1 - p.discount / 100) : p.price;

                container.innerHTML += `
            <div class="p-box" data-id="${p.id}">
                <div class="p-image">
                    <button class="detail-btn" onclick="event.stopPropagation(); goToDetail(${p.id})">👁️</button>
                    <img src="${p.img}" alt="${p.name}">
                </div>
                <div class="p-content"><h3>${p.name}</h3></div>
                <div class="p-price">
                    <span class="current-price">${formatPrice(Math.round(finalPrice))} تومان</span>
                    ${p.discount > 0 ? `<span class="old-price">${formatPrice(p.price)}</span>` : ''}
                    ${p.discount > 0 ? `<span class="discount">-${p.discount}%</span>` : ''}
                </div>
                <div class="p-icons">
                    <button class="cartt">🛒 افزودن به سبد</button>
                    <button class="heart-btn ${isInWishlist ? 'active' : ''}" data-id="${p.id}">
                        <svg width="16" height="16" viewBox="0 0 24 24" fill="none">
                            <path d="M12 21.35L10.55 20.03C5.4 15.36 2 12.27 2 8.5 2 5.41 4.42 3 7.5 3c1.74 0 3.41.81 4.5 2.08C13.09 3.81 14.76 3 16.5 3 19.58 3 22 5.41 22 8.5c0 3.77-3.4 6.86-8.55 11.54L12 21.35z"
                                fill="${isInWishlist ? '#ff4757' : 'none'}"
                                stroke="${isInWishlist ? '#ff4757' : '#fff'}"
                                stroke-width="1.5"/>
                        </svg>
                    </button>
                </div>
            </div>`;
    });

    // افزودن به سبد
    document.querySelectorAll(".cartt").forEach(btn => {
        btn.onclick = (e) => {
            e.stopPropagation();
            if (!currentUser) {
                showToast("برای خرید وارد حساب کاربری شوید");
                setTimeout(() => window.location.href = "login.html", 1500);
                return;
            }
            const id      = parseInt(btn.closest(".p-box").dataset.id);
            const product = products.find(p => p.id === id);
            const existing = cart.find(item => item.id === id);
            if (existing) existing.quantity++;
            else cart.push({ ...product, quantity: 1 });
            saveCart();
            showToast("به سبد خرید اضافه شد ✓");
        };
    });

    // علاقه‌مندی
    document.querySelectorAll(".heart-btn").forEach(btn => {
        btn.onclick = (e) => {
            e.stopPropagation();
            if (!currentUser) {
                showToast("برای افزودن به علاقه‌مندی وارد شوید");
                setTimeout(() => window.location.href = "login.html", 1500);
                return;
            }
            const id      = parseInt(btn.dataset.id);
            const product = products.find(p => p.id === id);
            const index   = wishlist.findIndex(item => item.id === id);
            const path    = btn.querySelector("path");
            if (index === -1) {
                wishlist.push(product);
                btn.classList.add("active");
                if (path) { path.setAttribute("fill", "#ff4757"); path.setAttribute("stroke", "#ff4757"); }
                showToast("به علاقه‌مندی‌ها اضافه شد ♥");
            } else {
                wishlist.splice(index, 1);
                btn.classList.remove("active");
                if (path) { path.setAttribute("fill", "none"); path.setAttribute("stroke", "#fff"); }
                showToast("از علاقه‌مندی‌ها حذف شد ♡");
            }
            saveWishlist();
        };
    });
}

// ========== FILTER SIDEBAR ==========
function closeFilter() {
    document.getElementById('filterSidebar')?.classList.remove('open');
    document.getElementById('filterOverlay')?.classList.remove('show');
    document.body.style.overflow = '';
}

document.getElementById('openFilterBtn')?.addEventListener('click', () => {
    document.getElementById('filterSidebar').classList.add('open');
    document.getElementById('filterOverlay').classList.add('show');
    document.body.style.overflow = 'hidden';
});
document.getElementById('closeFilterBtn')?.addEventListener('click', closeFilter);
document.getElementById('filterOverlay')?.addEventListener('click', closeFilter);

// ========== SORT & CATEGORY ==========
document.querySelectorAll('.category-tag, .chip').forEach(tag => {
    tag.onclick = () => {
        currentCategory = tag.dataset.cat;
        updateActiveTags();
        renderProducts();
        if (window.innerWidth <= 768) closeFilter();
    };
});

document.querySelectorAll(".sort-btn").forEach(btn => {
    btn.onclick = () => {
        document.querySelectorAll(".sort-btn").forEach(b => b.classList.remove("active"));
        btn.classList.add("active");
        currentSort = btn.dataset.sort;
        renderProducts();
    };
});
document.querySelector(".sort-btn[data-sort='default']")?.classList.add("active");

document.getElementById("applyFilterBtn")?.addEventListener('click', () => {
    currentFilter.search   = document.getElementById("searchInput").value;
    currentFilter.minPrice = parseFloat(document.getElementById("minPrice").value) || null;
    currentFilter.maxPrice = parseFloat(document.getElementById("maxPrice").value) || null;
    renderProducts();
    showToast("فیلتر اعمال شد");
    closeFilter();
});

document.getElementById("resetFilterBtn")?.addEventListener('click', () => {
    document.getElementById("searchInput").value = "";
    document.getElementById("minPrice").value    = "";
    document.getElementById("maxPrice").value    = "";
    currentFilter = { search: "", minPrice: null, maxPrice: null };
    renderProducts();
    showToast("فیلترها حذف شدند");
    closeFilter();
});

// ========== HEADER EVENTS ==========
document.addEventListener('DOMContentLoaded', function () {
    // منوی همبرگری
    const hamburgerBtn = document.getElementById('hamburger-btn');
    const sideMenu     = document.getElementById('side-menu');
    const menuOverlay  = document.getElementById('menu-overlay');
    const closeMenuBtn = document.getElementById('close-menu-btn');

    hamburgerBtn?.addEventListener('click', () => {
        sideMenu.classList.add('open');
        menuOverlay.classList.add('active');
        document.body.style.overflow = 'hidden';
    });
    closeMenuBtn?.addEventListener('click', () => {
        sideMenu.classList.remove('open');
        menuOverlay.classList.remove('active');
        document.body.style.overflow = '';
    });
    menuOverlay?.addEventListener('click', () => {
        sideMenu.classList.remove('open');
        menuOverlay.classList.remove('active');
        document.body.style.overflow = '';
    });

    // سبد خرید کشویی
    const cartBtn   = document.getElementById('cart-btn');
    const cartPanel = document.getElementById('cart-panel');
    const closeCart = document.getElementById('close-cart');
    const viewCartBtn = document.getElementById('view-cart');

    viewCartBtn?.addEventListener('click', () => {
        window.location.href = "cart.html";
    });
    cartBtn?.addEventListener('click', () => {
        cartPanel.classList.remove('closing');
        cartPanel.classList.add('open');
        document.body.style.overflow = 'hidden';
    });
    closeCart?.addEventListener('click', () => {
        cartPanel.classList.add('closing');
        setTimeout(() => { cartPanel.classList.remove('open', 'closing'); document.body.style.overflow = ''; }, 300);
    });
    document.addEventListener('click', function (e) {
        if (cartPanel?.classList.contains('open') && !cartPanel.contains(e.target) && !cartBtn.contains(e.target)) {
            cartPanel.classList.add('closing');
            setTimeout(() => { cartPanel.classList.remove('open', 'closing'); document.body.style.overflow = ''; }, 300);
        }
    });

    // جستجو و لاگین
    const searchBtn  = document.getElementById('search-btn');
    const searchForm = document.querySelector('.search-form');
    const loginBtn   = document.getElementById('login-btn');
    const loginForm  = document.getElementById('loginBox');
    searchBtn?.addEventListener('click', () => searchForm?.classList.toggle('active'));
    loginBtn?.addEventListener('click',  () => loginForm?.classList.toggle('active'));

    // آیکون قلب هدر → صفحه اکانت تب ویش‌لیست
    document.getElementById('fav-btn')?.addEventListener('click', () => {
        window.location.href = "account.html#wishlist";
    });

    window.addEventListener('storage', (event) => {
        if (event.key === 'cart' || event.key === 'wishlist') {
            cart = loadData('cart', []);
            wishlist = loadData('wishlist', []);
            saveWishlist();
            renderProducts();
            updateCartUI();
        }
    });

    // مقداردهی اولیه
    saveWishlist(); // آپدیت شمارنده fav-count

    // ========== خوندن query string از URL (سرچ هدر) ==========
    const urlParams = new URLSearchParams(window.location.search);
    const searchQuery = urlParams.get('search');
    if (searchQuery) {
        const searchInput = document.getElementById('searchInput');
        if (searchInput) {
            searchInput.value = searchQuery;
            currentFilter.search = searchQuery;
        }
    }

    renderProducts();
    updateCartUI();
});