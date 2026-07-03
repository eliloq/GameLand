     // محصولات با عکس‌های واقعی (با پسوندهای مختلف)
     const products = [{
         id: 1,
         name: "هدفون بی‌سیم PULSE Elite™",
         price: 1019400,
         category: "headphone",
         categoryName: "هدفون و هدست",
         img: "./images/products/PULSE-Elite-headset-image-block-01-en-06sep23.webp",
         date: "2024-01-15",
         discount: 10,
		 stock: 8,
         description: "هدفون بی‌سیم حرفه‌ای با کیفیت صدای فوق‌العاده و باتری طولانی مدت. مناسب برای گیمینگ حرفه‌ای و تجربه صدای سه بعدی. دارای میکروفون نویزگیر و اتصال بلوتوث 5.2."
     }, {
         id: 2,
         name: "هدفون بی‌سیم PULSE Explore™",
         price: 1139400,
         category: "headphone",
         categoryName: "هدفون و هدست",
         img: "./images/products/PULSE-Explore-earbuds-hero-image-block-01-en-08sep23.webp",
         date: "2024-01-20",
         discount: 0,
		 stock: 5,
         description: "هدفون بی‌سیم با طراحی ارگونومیک و کیفیت صدای عالی. مناسب برای بازی و موسیقی."
     }, {
         id: 3,
         name: "هدفون Razer Hammerhead",
         price: 959400,
         category: "headphone",
         categoryName: "هدفون و هدست",
         img: "./images/products/PULSE-Elite-headset-image-block-01-en-06sep23.png",
         date: "2023-11-10",
         discount: 15,
		 stock: 12,
         description: "هدفون گیمینگ Razer با صدای فراگیر و میکروفون حرفه‌ای. طراحی خاص و کیفیت ساخت بالا."
     }, {
         id: 4,
         name: "هدفون PDP Airlite Pro",
         price: 779400,
         category: "headphone",
         categoryName: "هدفون و هدست",
         img: "./images/products/PULSE-Elite-headset-im-01-en-06sep23.png",
         date: "2023-10-05",
         discount: 0,
		 stock: 3,
         description: "هدفون سبک و راحت با کیفیت صدای مناسب برای بازی‌های روزمره."
     }, {
         id: 5,
         name: "کنترلر DualSense Edge™",
         price: 1199400,
         category: "controller",
         categoryName: "کنترلر",
         img: "./images/products/DualSense-Edge-image-block-01-en-12sep22.webp",
         date: "2024-02-01",
         discount: 5,
		 stock: 6,
         description: "کنترلر حرفه‌ای با قابلیت تنظیم دکمه‌ها و طراحی ارگونومیک. مناسب برای بازی‌های رقابتی."
     }, {
         id: 6,
         name: "PlayStation Portal Remote",
         price: 1559400,
         category: "other",
         categoryName: "سایر محصولات",
         img: "./images/products/ps-portal-remote-player-ui-product-strand-02-en-29aug23.webp",
         date: "2023-12-15",
         discount: 0,
		 stock: 4,
         description: "پخش‌کننده از راه دور برای بازی کردن در هر جای خانه با کیفیت Full HD."
     }, {
         id: 7,
         name: "استیشن شارژ DualSense",
         price: 659400,
         category: "other",
         categoryName: "سایر محصولات",
         img: "./images/products/DualSense-Edge-image-block-01-en-12sep22.png",
         date: "2023-09-20",
         discount: 20,
		 stock: 10,
         description: "استیشن شارژ همزمان دو کنترلر DualSense با سرعت بالا و طراحی زیبا."
     }, {
         id: 8,
         name: "کنترلر DUALSHOCK®4",
         price: 659400,
         category: "controller",
         categoryName: "کنترلر",
         img: "./images/products/dualshock-4-red-blue-white-image-block-01-en-11apr22.webp",
         date: "2023-08-10",
         discount: 0,
		 stock: 7,
         description: "کنترلر کلاسیک پلی استیشن ۴ با کیفیت بالا و طراحی ارگونومیک."
     }, {
         id: 9,
         name: "فرمان Thrustmaster T248",
         price: 2159400,
         category: "wheel",
         categoryName: "فرمان و رینگ",
         img: "./images/products/Thrustmaster-T248-image-block-01-en-09jan24.webp",
         date: "2024-01-05",
         discount: 8,
		 stock: 2,
         description: "فرمان حرفه‌ای با فیدبک نیرو و پدال‌های فلزی مناسب برای مسابقات رالی."
     }, {
         id: 10,
         name: "فرمان Thrustmaster T300",
         price: 839400,
         category: "wheel",
         categoryName: "فرمان و رینگ",
         img: "./images/products/Thrustmaster-T300RS-GT-image-block-01-en-09jan24.webp",
         date: "2023-11-25",
         discount: 0,
		 stock: 9,
         description: "فرمان گیمینگ با کیفیت و مناسب برای مسابقات رالی و تجربه رانندگی واقعی."
     }, {
         id: 11,
         name: "فرمان Hori Racing Apex",
         price: 899400,
         category: "wheel",
         categoryName: "فرمان و رینگ",
         img: "./images/products/Hori-Racing-Wheel-Apex-image-block-01-en-09jan24.webp",
         date: "2023-10-30",
         discount: 12,
		 stock: 5,
         description: "فرمان جمع‌وجور با طراحی زیبا و کیفیت مناسب برای بازی‌های مسابقه‌ای."
     }, {
         id: 12,
         name: "جوی استیک پرواز",
         price: 1199400,
         category: "controller",
         categoryName: "کنترلر",
         img: "./images/products/flight.png",
         date: "2023-12-01",
         discount: 0,
		 stock: 6,
         description: "جوی استیک حرفه‌ای برای بازی‌های شبیه‌ساز پرواز با دقت بالا."
     }];


     function formatPrice(price) {
         return price.toString().replace(/\B(?=(\d{3})+(?!\d))/g, ",");
     }

     // cart و wishlist از js/header&footer.js بارگذاری می‌شوند
     let currentProduct = null;
     let currentQuantity = 1;

     function showToast(msg) {
         const toast = document.createElement("div");
         toast.className = "toast";
         toast.textContent = msg;
         document.body.appendChild(toast);
         setTimeout(() => toast.remove(), 2000);
     }

     function saveCart() {
         if (window.gsSave) { window.gsSave('cart', cart); } else { localStorage.setItem('cart', JSON.stringify(cart)); }
         updateCartUI();
         if (window.refreshHeaderState) window.refreshHeaderState();
     }

     function saveWishlist() {
         if (window.gsSave) { window.gsSave('wishlist', wishlist); } else { localStorage.setItem('wishlist', JSON.stringify(wishlist)); }
         const favCountSpan = document.getElementById("fav-count");
         if (favCountSpan) favCountSpan.textContent = wishlist.length;
         if (window.refreshHeaderState) window.refreshHeaderState();
     }

function updateCartUI() {
    let total = 0,
        count = 0;
    const container = document.getElementById("cart-items");
    if (container) {
        container.innerHTML = "";
        cart.forEach((item, idx) => {
            total += item.price * item.quantity;
            count += item.quantity;

            const stock = window.getStock ? window.getStock(item.id) : (item.stock ?? 999);
            const isMaxed = item.quantity >= stock;

            container.innerHTML += `
               <div class="cart-item">
                   <img src="${item.img}" onerror="this.src='https://placehold.co/400x400/1a1a2e/674BD2?text=Product'">
                   <div class="cart-item-details">
                       <h4>${item.name}</h4>
                       <div class="cart-item-price">${formatPrice(item.price * item.quantity)} تومان</div>
                       <div class="cart-quantity-controls">
                           <button class="cart-dec" data-idx="${idx}">-</button>
                           <span>${item.quantity}</span>
                           <button class="cart-inc" data-idx="${idx}" ${isMaxed ? 'disabled' : ''}
                               style="${isMaxed ? 'opacity:0.4; cursor:not-allowed;' : ''}">+</button>
                       </div>
                   </div>
                   <div class="cart-remove" data-idx="${idx}">✕</div>
               </div>
           `;
        });
        document.getElementById("cart-total").innerHTML = "مجموع: " + formatPrice(total) + " تومان";
    }
    const cartCountSpan = document.getElementById("cart-count");
    if (cartCountSpan) cartCountSpan.textContent = count;
    const favCountSpan = document.getElementById("fav-count");
    if (favCountSpan) favCountSpan.textContent = wishlist.length;

    document.querySelectorAll(".cart-inc").forEach(btn => {
        btn.onclick = () => {
            const idx = parseInt(btn.dataset.idx);
            const item = cart[idx];
            const stock = window.getStock ? window.getStock(item.id) : (item.stock ?? 999);
            if (item.quantity >= stock) {
                showToast(`موجودی "${item.name}" فقط ${stock} عدد است`);
                return;
            }
            cart[idx].quantity++;
            saveCart();
        };
    });
    document.querySelectorAll(".cart-dec").forEach(btn => {
        btn.onclick = () => {
            const idx = parseInt(btn.dataset.idx);
            if (--cart[idx].quantity <= 0) cart.splice(idx, 1);
            saveCart();
        };
    });
    document.querySelectorAll(".cart-remove").forEach(btn => {
        btn.onclick = () => {
            const idx = parseInt(btn.dataset.idx);
            cart.splice(idx, 1);
            saveCart();
        };
    });
}

     function loadProductDetail() {
         const productId = parseInt(localStorage.getItem("selectedProductId"));
         if (!productId || isNaN(productId)) {
             window.location.href = "products.html";
             return;
         }

         currentProduct = products.find(p => p.id === productId);
         if (!currentProduct) {
             window.location.href = "products.html";
             return;
         }

         document.title = currentProduct.name + " | گیمینگ زون";
         document.getElementById("productName").textContent = currentProduct.name;
         document.getElementById("productCategory").textContent = currentProduct.categoryName;
         document.getElementById("productDescription").textContent = currentProduct.description;
         document.getElementById("productCode").textContent = "GZ-" + String(currentProduct.id).padStart(4, '0');

         const finalPrice = currentProduct.discount > 0 ? currentProduct.price * (1 - currentProduct.discount / 100) : currentProduct.price;
         document.getElementById("priceSection").innerHTML = `
            <span class="current-price">${formatPrice(Math.round(finalPrice))} تومان</span>
            ${currentProduct.discount > 0 ? `<span class="old-price">${formatPrice(currentProduct.price)} تومان</span>` : ''}
            ${currentProduct.discount > 0 ? `<span class="discount-badge">٪${currentProduct.discount} تخفیف</span>` : ''}
        `;

        // گالری
        let gallery = [...(currentProduct.imgGallery || [currentProduct.img])];
        if (gallery.length < 3) {
            const original = gallery[0];
            while (gallery.length < 3) gallery.push(original);
        }
        
        document.getElementById("currentImage").src = gallery[0];
        document.getElementById("currentImage").onerror = function() {
            this.src = "https://placehold.co/600x400/1a1a2e/674BD2?text=" + encodeURIComponent(currentProduct.name);
        };
        
        let thumbnailHtml = "";
        gallery.forEach((img, idx) => {
            thumbnailHtml += `
                <div class="thumbnail ${idx === 0 ? 'active' : ''}" onclick="changeImage('${img}', this)">
                    <img src="${img}" onerror="this.src='https://placehold.co/80x80/1a1a2e/674BD2?text=Image'">
                </div>
            `;
        });
        document.getElementById("thumbnailList").innerHTML = thumbnailHtml;

        // محصولات مرتبط
        const related = products.filter(p => p.category === currentProduct.category && p.id !== currentProduct.id).slice(0, 4);
        const relatedHtml = related.map(p => {
            const price = p.discount > 0 ? p.price * (1 - p.discount / 100) : p.price;
            return `
                <div class="related-card" onclick="goToProduct(${p.id})">
                    <div class="related-image">
                        <img src="${p.img}" onerror="this.src='https://placehold.co/400x400/1a1a2e/674BD2?text=Product'">
                    </div>
                    <h4>${p.name}</h4>
                    <div class="related-price">
                        <span class="related-current-price">${formatPrice(Math.round(price))} تومان</span>
                        ${p.discount > 0 ? `<span class="related-old-price">${formatPrice(p.price)}</span>` : ''}
                    </div>
                </div>
            `;
        }).join("");
        document.getElementById("relatedProducts").innerHTML = relatedHtml || "<div style='color:#777; text-align:center; padding:40px;'>محصولی یافت نشد</div>";

        // وضعیت علاقه‌مندی
        const isInWishlist = wishlist.some(item => item.id === currentProduct.id);
        const wishlistBtn = document.getElementById("wishlistBtn");
        if (isInWishlist) {
            wishlistBtn.style.background = "rgba(255,71,87,0.3)";
            wishlistBtn.style.borderColor = "#ff4757";
        } else {
            wishlistBtn.style.background = "rgba(255,71,87,0.15)";
            wishlistBtn.style.borderColor = "rgba(255,71,87,0.3)";
        }
		 
		 // ========== نمایش موجودی ==========
const currentStock = window.getStock 
  ? window.getStock(currentProduct.id) 
  : (currentProduct.stock ?? 0);

const stockEl = document.getElementById("stockStatus");
if (currentStock <= 0) {
  stockEl.textContent = "ناموجود";
  stockEl.className = "value out-of-stock";
  document.getElementById("addToCartBtn").disabled = true;
  document.getElementById("addToCartBtn").style.opacity = "0.5";
  document.getElementById("addToCartBtn").style.cursor = "not-allowed";
} else if (currentStock <= 3) {
  stockEl.textContent = "فقط " + currentStock + " عدد باقی‌مانده";
  stockEl.className = "value low-stock";
} else {
  stockEl.textContent = "موجود در انبار (" + currentStock + " عدد)";
  stockEl.className = "value in-stock";
}
    }

    window.changeImage = (src, element) => {
        const imgElement = document.getElementById("currentImage");
        imgElement.style.animation = "none";
        imgElement.offsetHeight;
        imgElement.style.animation = "imageTransition 0.3s ease";
        imgElement.src = src;
        
        document.querySelectorAll(".thumbnail").forEach(th => th.classList.remove("active"));
        element.classList.add("active");
    };

    window.goToProduct = (id) => {
        localStorage.setItem("selectedProductId", id);
        window.location.reload();
    };

    // این بخش را پیدا کنید و جایگزین کنید:
document.getElementById("incQuantity").onclick = () => {
  const stock = window.getStock 
    ? window.getStock(currentProduct.id) 
    : (currentProduct.stock ?? 0);
  
  // بررسی موجودی
  if (currentQuantity >= stock) {
    showToast("تعداد انتخابی از موجودی انبار بیشتر است!");
    return;
  }
  currentQuantity++;
  document.getElementById("quantity").textContent = currentQuantity;
};

document.getElementById("decQuantity").onclick = () => {
  if (currentQuantity > 1) {
    currentQuantity--;
    document.getElementById("quantity").textContent = currentQuantity;
  }
};
    document.getElementById("decQuantity").onclick = () => {
        if (currentQuantity > 1) {
            currentQuantity--;
            document.getElementById("quantity").textContent = currentQuantity;
        }
    };

    document.getElementById("addToCartBtn").onclick = () => {
  if (window.gsRequireLogin && !window.gsRequireLogin({ message: "برای افزودن به سبد خرید ابتدا وارد شوید" })) return;
  const stock = window.getStock 
    ? window.getStock(currentProduct.id) 
    : (currentProduct.stock ?? 0);

  // چک موجودی کلی (سبد + درخواست جدید)
  const existing = cart.find(item => item.id === currentProduct.id);
  const alreadyInCart = existing ? existing.quantity : 0;
  
  if (alreadyInCart + currentQuantity > stock) {
    const remaining = stock - alreadyInCart;
    if (remaining <= 0) {
      showToast("این محصول به حداکثر موجودی رسیده است!");
    } else {
      showToast("فقط " + remaining + " عدد دیگر می‌توانید اضافه کنید!");
    }
    return;
  }

  if (existing) {
    existing.quantity += currentQuantity;
  } else {
    cart.push({ ...currentProduct, quantity: currentQuantity });
  }
  saveCart();
  showToast("به سبد خرید اضافه شد");
  currentQuantity = 1;
  document.getElementById("quantity").textContent = currentQuantity;
};

    document.getElementById("wishlistBtn").onclick = () => {
        if (window.gsRequireLogin && !window.gsRequireLogin({ message: "برای افزودن به علاقه‌مندی ابتدا وارد شوید" })) return;
        const index = wishlist.findIndex(item => item.id === currentProduct.id);
        const btn = document.getElementById("wishlistBtn");
        if (index === -1) {
            wishlist.push(currentProduct);
            btn.style.background = "rgba(255,71,87,0.3)";
            btn.style.borderColor = "#ff4757";
            showToast("به علاقه‌مندی اضافه شد");
        } else {
            wishlist.splice(index, 1);
            btn.style.background = "rgba(255,71,87,0.15)";
            btn.style.borderColor = "rgba(255,71,87,0.3)";
            showToast("از علاقه‌مندی حذف شد");
        }
        saveWishlist();
    };

    document.getElementById("view-cart").onclick = () => showToast("در حال انتقال به سبد خرید...");
    document.getElementById("checkout-btn").onclick = () => showToast("در حال انتقال به درگاه پرداخت...");

    window.addEventListener('storage', (event) => {
        if (event.key === 'cart' || event.key === 'wishlist' || event.key === 'currentUser') {
            cart = window.gsLoad ? window.gsLoad('cart', []) : (JSON.parse(localStorage.getItem('cart')) || []);
            wishlist = window.gsLoad ? window.gsLoad('wishlist', []) : (JSON.parse(localStorage.getItem('wishlist')) || []);
            updateCartUI();
        }
    });

    document.addEventListener('DOMContentLoaded', () => {
        loadProductDetail();
        updateCartUI();
    });