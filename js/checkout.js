(function () {
  "use strict";

  // --- Constants ---
  const FREE_SHIP_THRESHOLD = 52000000;
  const SHIPPING_COST_VALUE = 50000;
  const DEFAULT_ORDER_ITEMS = [];

  const DEFAULT_ADDRESS_SEED = [
  
  ];

  // --- Reactive Application States ---
  let cart = [...DEFAULT_ORDER_ITEMS];
  let addresses = [];
  let selectedAddressIndex = 0;
  let paymentMethod = "ipg"; // 'ipg' / 'cod' / 'wallet'
  let xpPoints = 540;
  let editingAddressIndex = null;
  let activeDiscountPct = 0; // درصد کد تخفیف اعمال‌شده

  const DISCOUNT_CODES = { 'BRONZE5': 5, 'SILVER10': 10, 'GOLD15': 15, 'LEGEND25': 25 };

  // Gateway states
  let otpSent = false;
  let otpTimer = 120;
  let otpInterval = null;

  // Current Gamer profile
  let currentUser = {
    name: "نام کاربری",
    email: "usergmailaddress@gmail.com",
  };

  // --- Helper Functions ---
  function toPersianDigits(num) {
    if (num === undefined || num === null) return "";
    const id = ["۰", "۱", "۲", "۳", "۴", "۵", "۶", "۷", "۸", "۹"];
    return num.toString().replace(/[0-9]/g, (w) => id[+w]);
  }

  function formatCurrency(n) {
    const formatted = Math.round(n).toLocaleString("en-US");
    return toPersianDigits(formatted) + " تومان";
  }

  function setTextSafe(id, val) {
    const el = document.getElementById(id);
    if (el) el.innerText = val;
  }

  function setHtmlSafe(id, html) {
    const el = document.getElementById(id);
    if (el) el.innerHTML = html;
  }

  // Keyed persistence logic
  function getStorageKey(key) {
    return window.gsKey ? window.gsKey(key) : `user_${currentUser.email}_${key}`;
  }

  function loadLocal(key, backup) {
    try {
      const item = localStorage.getItem(getStorageKey(key));
      return item ? JSON.parse(item) : backup;
    } catch {
      return backup;
    }
  }

  function saveLocal(key, val) {
    try {
      localStorage.setItem(getStorageKey(key), JSON.stringify(val));
    } catch (e) {
      console.error(e);
    }
  }

  // Smartly extract user and address information from other applications or localStorage keys
  function extractUserData() {
    const profileKeys = [
      "currentUser",
      "user",
      "profile",
      "userData",
      "account",
      "userInfo",
      "auth_user",
      "authUser",
      "session",
      "activeUser",
      "member",
      "registration",
    ];

    let detectedName = "";
    let detectedEmail = "";
    let detectedAddress = "";
    let detectedPhone = "";
    let detectedPostal = "";

    // 1. Try to extract from window globals
    try {
      const globals = [
        window.currentUser,
        window.user,
        window.profile,
        window.userData,
        window.userInfo,
      ];
      for (const glob of globals) {
        if (glob && typeof glob === "object") {
          detectedName =
            glob.name ||
            glob.username ||
            glob.fullName ||
            glob.fullname ||
            glob.displayName ||
            glob.display_name ||
            glob.first_name ||
            detectedName;
          detectedEmail =
            glob.email ||
            glob.mail ||
            glob.userEmail ||
            glob.user_email ||
            detectedEmail;
          detectedAddress =
            glob.address ||
            glob.addr ||
            glob.userAddress ||
            glob.location ||
            glob.postalAddress ||
            detectedAddress;
          detectedPhone =
            glob.phone ||
            glob.mobile ||
            glob.phone_number ||
            glob.phoneNumber ||
            glob.tel ||
            detectedPhone;
          detectedPostal =
            glob.postal ||
            glob.postalCode ||
            glob.postal_code ||
            glob.zip ||
            glob.zipcode ||
            glob.zip_code ||
            detectedPostal;
        } else if (glob && typeof glob === "string") {
          detectedName = glob;
        }
      }
    } catch (e) {}

    // 2. Try to extract from localStorage profile keys
    for (const key of profileKeys) {
      try {
        const val = localStorage.getItem(key);
        if (val) {
          try {
            const parsed = JSON.parse(val);
            if (parsed && typeof parsed === "object") {
              detectedName =
                parsed.name ||
                parsed.username ||
                parsed.fullName ||
                parsed.fullname ||
                parsed.displayName ||
                parsed.display_name ||
                parsed.firstName ||
                parsed.first_name ||
                detectedName;
              detectedEmail =
                parsed.email ||
                parsed.mail ||
                parsed.userEmail ||
                parsed.user_email ||
                detectedEmail;
              detectedAddress =
                parsed.address ||
                parsed.addr ||
                parsed.userAddress ||
                parsed.location ||
                parsed.postalAddress ||
                detectedAddress;
              detectedPhone =
                parsed.phone ||
                parsed.mobile ||
                parsed.phone_number ||
                parsed.phoneNumber ||
                parsed.tel ||
                detectedPhone;
              detectedPostal =
                parsed.postal ||
                parsed.postalCode ||
                parsed.postal_code ||
                parsed.zip ||
                parsed.zipcode ||
                parsed.zip_code ||
                detectedPostal;
            } else if (typeof parsed === "string") {
              detectedName = parsed;
            }
          } catch {
            if (val.trim() && !val.startsWith("{") && !val.startsWith("[")) {
              detectedName = val.trim();
            }
          }
        }
      } catch (e) {}
    }

    // 3. Look for flat keys in localStorage
    try {
      detectedName =
        localStorage.getItem("name") ||
        localStorage.getItem("username") ||
        localStorage.getItem("username_display") ||
        detectedName;
      detectedEmail =
        localStorage.getItem("email") ||
        localStorage.getItem("userEmail") ||
        localStorage.getItem("user_email") ||
        detectedEmail;
      detectedAddress =
        localStorage.getItem("address") ||
        localStorage.getItem("userAddress") ||
        localStorage.getItem("user_address") ||
        localStorage.getItem("address_info") ||
        detectedAddress;
      detectedPhone =
        localStorage.getItem("phone") ||
        localStorage.getItem("mobile") ||
        localStorage.getItem("phone_number") ||
        localStorage.getItem("phoneNumber") ||
        localStorage.getItem("tel") ||
        detectedPhone;
      detectedPostal =
        localStorage.getItem("postal") ||
        localStorage.getItem("postalCode") ||
        localStorage.getItem("postal_code") ||
        localStorage.getItem("zip") ||
        localStorage.getItem("zip_code") ||
        detectedPostal;

      const prov =
        localStorage.getItem("province") || localStorage.getItem("state") || "";
      const city = localStorage.getItem("city") || "";
      if (prov || city) {
        let region = [prov, city].filter(Boolean).join("، ");
        if (
          detectedAddress &&
          !detectedAddress.includes(prov) &&
          !detectedAddress.includes(city)
        ) {
          detectedAddress = region + "، " + detectedAddress;
        } else if (!detectedAddress) {
          detectedAddress = region;
        }
      }
    } catch (e) {}

    return {
      name: detectedName ? detectedName.trim() : null,
      email: detectedEmail ? detectedEmail.trim() : null,
      address: detectedAddress ? detectedAddress.trim() : null,
      phone: detectedPhone ? detectedPhone.trim() : null,
      postal: detectedPostal ? detectedPostal.trim() : null,
    };
  }

  // --- Setup App Actions ---
  window.addEventListener("DOMContentLoaded", () => {
    // 1. Get the real logged-in user (همون چیزی که login.html ذخیره می‌کنه)
    const loggedInUser = window.gsCurrentUser ? window.gsCurrentUser() : JSON.parse(localStorage.getItem("currentUser") || "null");
    if (!loggedInUser) {
      window.location.href = "login.html";
      return;
    }
    currentUser.name = loggedInUser.name || currentUser.name;
    currentUser.email = loggedInUser.email || currentUser.email;

    // Load xp points
    xpPoints = loadLocal("xp", 540);

    // Load local addresses with multiple reliable fallbacks
    addresses = loadLocal("addresses", null);
    if (!addresses || !addresses.length) {
      try {
        const flatAddresses = localStorage.getItem("addresses");
        if (flatAddresses) {
          addresses = JSON.parse(flatAddresses);
        }
      } catch (e) {}
    }
    if (!addresses || !addresses.length) {
      addresses = [...DEFAULT_ADDRESS_SEED];
    }

    // 2. Load and normalize external user addresses from account
    let externalAddress = null;
    const extractedAddr = extractUserData();
    if (extractedAddr && extractedAddr.address) {
      externalAddress = {
        title: "آدرس حساب کاربری",
        recipient: currentUser.name || "کاربر نکسوس لند",
        full: extractedAddr.address,
        postal: extractedAddr.postal || "1234567890",
        phone: extractedAddr.phone || "09123456789",
        isDefault: true,
      };
    }

    if (!externalAddress) {
      try {
        let possibleAddressVal = null;
        if (window.USER_ADDRESS) {
          possibleAddressVal = window.USER_ADDRESS;
        } else if (window.BACKEND_ADDRESS) {
          possibleAddressVal = window.BACKEND_ADDRESS;
        } else {
          const possibleAddressKeys = [
            "userAddress",
            "profileAddress",
            "currentUserAddress",
            "accountAddress",
            "address",
            "user_address",
            "saved_address",
            "userAddressInfo",
          ];
          for (const key of possibleAddressKeys) {
            const val = localStorage.getItem(key);
            if (val) {
              try {
                possibleAddressVal = JSON.parse(val);
              } catch {
                possibleAddressVal = val;
              }
              break;
            }
          }
        }

        if (possibleAddressVal) {
          if (typeof possibleAddressVal === "string") {
            externalAddress = {
              title: "آدرس حساب کاربری",
              recipient: currentUser.name || "کاربر نکسوس لند",
              full: possibleAddressVal,
              postal: "1234567890",
              phone: "09123456789",
              isDefault: true,
            };
          } else if (typeof possibleAddressVal === "object") {
            externalAddress = {
              title: possibleAddressVal.title || "آدرس پیش‌فرض حساب",
              recipient:
                possibleAddressVal.recipient ||
                possibleAddressVal.name ||
                currentUser.name ||
                "تحویل‌گیرنده",
              full:
                possibleAddressVal.full ||
                possibleAddressVal.address ||
                "آدرس ثبت شده",
              unit: possibleAddressVal.unit || "",
              postal:
                possibleAddressVal.postal ||
                possibleAddressVal.postalCode ||
                "1234567890",
              phone:
                possibleAddressVal.phone ||
                possibleAddressVal.mobile ||
                "09123456789",
              isDefault: true,
            };
          }
        }
      } catch (e) {
        console.log("Could not load external user address:", e);
      }
    }

    // 3. Integrate user account's address as default
    if (externalAddress && externalAddress.full) {
      const existingIdx = addresses.findIndex(
        (a) => a.full === externalAddress.full,
      );
      if (existingIdx !== -1) {
        // Move it to index 0 and make it default
        addresses = addresses.map((a) => ({ ...a, isDefault: false }));
        addresses[existingIdx].isDefault = true;
        const [moved] = addresses.splice(existingIdx, 1);
        addresses.unshift(moved);
      } else {
        // Clear other defaults and insert this at index 0
        addresses = addresses.map((a) => ({ ...a, isDefault: false }));
        addresses.unshift(externalAddress);
      }
      saveLocal("addresses", addresses);
    }

    // Dynamically ensure recipients match the loaded user name
    addresses = addresses.map((addr) => {
      if (addr.recipient === "نام کاربری" || addr.recipient === "") {
        return { ...addr, recipient: currentUser.name };
      }
      return addr;
    });

    // Load cart selection
    try {
      const parsed = window.gsLoad
        ? window.gsLoad("cart", null)
        : JSON.parse(localStorage.getItem("cart") || "null");
    
      if (parsed && parsed.length > 0) {
        cart = parsed;
      } else {
        cart = [];
        if (window.gsSave) {
          window.gsSave("cart", []);
        } else {
          localStorage.setItem("cart", JSON.stringify([]));
        }
      }
    } catch {
      cart = [];
    }
    // بازیابی خودکار کد تخفیف از صفحه کارت
    const savedCode = localStorage.getItem('appliedDiscountCode');
    if (savedCode && DISCOUNT_CODES[savedCode]) {
      activeDiscountPct = DISCOUNT_CODES[savedCode];
      const codeInput = document.getElementById('checkout-discount-code');
      const msgEl = document.getElementById('checkout-discount-message');
      const discountRow = document.getElementById('checkout-discount-row');
      if (codeInput) codeInput.value = savedCode;
      if (msgEl) { msgEl.textContent = `کد ${activeDiscountPct}% اعمال شد ✓`; msgEl.style.color = '#10b981'; }
      if (discountRow) discountRow.classList.remove('hidden');
    }

    selectedAddressIndex = Math.max(
      0,
      addresses.findIndex((a) => a.isDefault),
    );

    syncView();
    lucide.createIcons();
  });

  // Show temporary Toast alerts
  function triggerToast(message, isError = false) {
    const container = document.getElementById("toast-container");
    if (!container) return;
    const toast = document.createElement("div");
    toast.className = `flex items-center gap-3 px-5 py-3.5 rounded-xl border shadow-2xl backdrop-blur-md transition-all duration-350 scale-up ${
      isError
        ? "bg-[#1c0f16] text-rose-400 border-rose-950/60"
        : "bg-[#0f172a]/95 text-cyan-400 border-cyan-950/60"
    }`;

    toast.innerHTML = `
      <div class="shrink-0 text-right">
        ${
          isError
            ? '<span style="color:#f43f5e">⚠️</span>'
            : '<span class="text-yellow-400 animate-pulse">✨</span>'
        }
      </div>
      <span class="text-xs font-semibold leading-relaxed text-right flex-1">${message}</span>
    `;

    container.appendChild(toast);
    setTimeout(() => {
      toast.classList.add("opacity-0");
      setTimeout(() => toast.remove(), 400);
    }, 3200);
  }

  // Sync and calculate all totals
  function calculateInvoice() {
    let subtotal = 0;
    cart.forEach((item) => {
      const finalItemPrice = item.discount
        ? item.price * (1 - item.discount / 100)
        : item.price;
      subtotal += finalItemPrice * (item.quantity || 1);
    });

    const isFreeShipping = subtotal >= FREE_SHIP_THRESHOLD;
    const shippingCost = isFreeShipping ? 0 : SHIPPING_COST_VALUE;
    const couponDiscount = activeDiscountPct ? Math.round(subtotal * activeDiscountPct / 100) : 0;
    const grandTotal = subtotal + shippingCost - couponDiscount;

    return {
      subtotal,
      shippingCost,
      couponDiscount,
      grandTotal,
      isFreeShipping,
    };
  }

  // --- Redraw View engine ---
  function syncView() {
    setTextSafe("username-display", currentUser.name);
    setTextSafe("useremail-display", currentUser.email);
    setTextSafe("user-avatar-badge", currentUser.name[0]);
    setTextSafe("avatar-circle", currentUser.name[0]);
    setTextSafe("badge-username", currentUser.name);
    setTextSafe("badge-email", currentUser.email);
    setTextSafe("gamer-xp-display", `+${toPersianDigits(xpPoints)} XP`);

    const invoice = calculateInvoice();

    // Update items lists
    setTextSafe(
      "items-count-badge",
      `${toPersianDigits(cart.length)} قلم کالا`,
    );

    const staticListElement = document.getElementById("static-items-list");
    if (staticListElement) {
      staticListElement.innerHTML = "";
      if (cart.length === 0) {
        staticListElement.innerHTML = `
          <div class="text-center py-6 text-slate-500 text-xs font-sans">
            سبد کالا خالی است. لطفاً ریست کنید.
          </div>
        `;
      } else {
        cart.forEach((item) => {
          const actualSingle = item.discount
            ? item.price * (1 - item.discount / 100)
            : item.price;
          staticListElement.innerHTML += `
            <div class="flex items-center gap-3 bg-[#151733]/50 p-2.5 rounded-xl border border-indigo-950/40">
              <img src="${item.img || "https://images.unsplash.com/photo-1595225476474-87563907a212?auto=format&fit=crop&q=80&w=200"}" alt="${item.name}" class="w-11 h-11 rounded-lg object-cover border border-indigo-950/60" />
              <div class="flex-1 min-w-0 text-right">
                <h4 class="text-[11px] font-bold text-slate-200 truncate leading-relaxed font-sans">${item.name}</h4>
                <div class="flex items-center justify-between mt-1">
                  <span class="text-[10px] text-purple-400 font-mono">${toPersianDigits(item.quantity)} عدد</span>
                  <div class="flex items-center gap-1.5">
                    ${item.discount ? `<span class="bg-rose-500/10 text-rose-400 text-[9px] px-1 rounded font-black font-sans">%${toPersianDigits(item.discount)}</span>` : ""}
                    <span class="text-[11px] font-mono font-medium text-cyan-400">${formatCurrency(actualSingle)}</span>
                  </div>
                </div>
              </div>
            </div>
          `;
        });
      }
    }

    // Shipping Progress Update
    const percentageValue = Math.min(
      (invoice.subtotal / FREE_SHIP_THRESHOLD) * 100,
      100,
    );

    const progressBar = document.getElementById("free-ship-progress-bar");
    if (progressBar) progressBar.style.width = `${percentageValue}%`;

    const freeShipStatus = document.getElementById("free-ship-status");
    if (freeShipStatus) {
      if (invoice.isFreeShipping) {
        freeShipStatus.innerText = "سقف ارسال رایگان فعال شد 🎉";
        freeShipStatus.className =
          "text-emerald-400 font-bold text-xs font-sans";
      } else {
        freeShipStatus.innerText = `${toPersianDigits(Math.round(100 - percentageValue))}% مانده تا ارسال رایگان`;
        freeShipStatus.className =
          "text-purple-300 font-bold text-xs font-sans";
      }
    }

    // Prices block
    setTextSafe("price-subtotal", formatCurrency(invoice.subtotal));
    setTextSafe(
      "price-shipping",
      invoice.isFreeShipping ? "رایگان" : formatCurrency(invoice.shippingCost),
    );

    // نمایش ردیف تخفیف کد
    const discountRow = document.getElementById("checkout-discount-row");
    if (discountRow) {
      if (invoice.couponDiscount > 0) {
        discountRow.classList.remove("hidden");
        setTextSafe("price-discount", formatCurrency(invoice.couponDiscount) + "−");
      } else {
        discountRow.classList.add("hidden");
      }
    }

    setTextSafe("price-grand-total", formatCurrency(invoice.grandTotal));

    // Address list populating
    const addressGrid = document.getElementById("address-grid");
    if (addressGrid) {
      addressGrid.innerHTML = "";
      if (addresses.length === 0) {
        addressGrid.innerHTML = `
          <div class="col-span-full text-center py-10 bg-[#16182e]/40 rounded-xl border border-indigo-950 border-dashed">
            <p class="text-xs text-slate-400 font-sans">دفترچه نشانی شما خالی است. لطفاً نسبت به افزودن آدرس جدید اقدام کنید.</p>
          </div>
        `;
      } else {
        addresses.forEach((addr, i) => {
          const isSelected = i === selectedAddressIndex;
          addressGrid.innerHTML += `
            <div
              onclick="selectAddressIndexValue(${i})"
              class="relative p-4 rounded-xl border cursor-pointer transition-all flex flex-col justify-between h-40 ${
                isSelected
                  ? "bg-[#181a38] border-purple-500/80 shadow-lg shadow-purple-950/20 ring-1 ring-purple-900/40"
                  : "bg-[#121429] border-slate-900 hover:border-indigo-950/50 hover:bg-[#151730]"
              }"
            >
              <div>
                <div class="flex items-center justify-between mb-2 text-right">
                  <h4 class="font-bold text-xs text-slate-200 flex items-center gap-2 font-sans">
                    <span class="w-3 h-3 rounded-full flex items-center justify-center border ${isSelected ? "border-purple-400 bg-purple-500" : "border-slate-700"}">
                      ${isSelected ? '<span class="w-1.5 h-1.5 bg-white rounded-full"></span>' : ""}
                    </span>
                    ${addr.title}
                  </h4>
                  ${addr.isDefault ? '<span class="text-[9px] bg-indigo-950 text-indigo-300 px-1.5 py-0.5 rounded border border-indigo-900/30 font-extrabold font-sans">پیشفرض</span>' : ""}
                </div>
                
                <p class="text-[11px] text-slate-400 line-clamp-2 leading-relaxed text-right font-sans">
                  ${addr.full} ${addr.unit ? `(واحد ${toPersianDigits(addr.unit)})` : ""}
                </p>
              </div>

              <div class="border-t border-indigo-950/60 pt-2 flex items-center justify-between mt-auto text-[10px]" onclick="event.stopPropagation()">
                <span class="text-slate-400 font-medium font-sans">گیرنده: ${addr.recipient}</span>
                <div class="flex items-center gap-2">
                  <button onclick="openEditAddressModal(${i})" class="text-cyan-400 hover:text-cyan-300 cursor-pointer font-bold font-sans">ویرایش</button>
                  <span class="text-slate-800">|</span>
                  <button onclick="deleteAddressValue(${i})" class="text-rose-400 hover:text-rose-300 cursor-pointer font-bold font-sans">حذف</button>
                </div>
              </div>
            </div>
          `;
        });
      }
    }

    // Re-align payment layouts visually
    ["ipg", "cod", "wallet"].forEach((type) => {
      const el = document.getElementById(`pay-${type}`);
      if (el) {
        if (type === paymentMethod) {
          el.className =
            "p-4 rounded-xl border border-cyan-500/80 bg-[#141d33] cursor-pointer transition-all flex items-start gap-3.5 relative overflow-hidden shadow-lg shadow-cyan-950/20";
        } else {
          el.className =
            "p-4 rounded-xl border border-slate-900 bg-[#121429] cursor-pointer transition-all flex items-start gap-3.5 relative overflow-hidden hover:border-indigo-950/50 hover:bg-[#151730]";
        }
      }
    });
  }

  // --- Interaction handlers ---
  window.selectAddressIndexValue = function (idx) {
    selectedAddressIndex = idx;
    syncView();
  };

  window.selectPaymentMethod = function (method) {
    paymentMethod = method;
    syncView();
    triggerToast(
      `روش پرداخت به ${method === "ipg" ? "درگاه رسمی شتاب" : method === "cod" ? "کارتخوان در محل" : "موجودی اعتباری"} تغییر یافت.`,
    );
  };

  // --- Address Modal functions ---
  window.openAddAddressModal = function () {
    editingAddressIndex = null;
    document.getElementById("address-modal-title").innerText =
      "افزودن آدرس جدید و تحویل‌گیرنده";
    document.getElementById("addr-title").value = "";
    document.getElementById("addr-recipient").value = currentUser.name;
    document.getElementById("addr-full").value = "";
    document.getElementById("addr-unit").value = "";
    document.getElementById("addr-postal").value = "";
    document.getElementById("addr-phone").value = "09123456789";
    document.getElementById("addr-is-default").checked = false;

    document.getElementById("address-modal").classList.remove("hidden");
  };

  window.openEditAddressModal = function (idx) {
    editingAddressIndex = idx;
    const addr = addresses[idx];
    document.getElementById("address-modal-title").innerText =
      "ویرایش مشخصات آدرس ارسال";
    document.getElementById("addr-title").value = addr.title;
    document.getElementById("addr-recipient").value = addr.recipient;
    document.getElementById("addr-full").value = addr.full;
    document.getElementById("addr-unit").value = addr.unit || "";
    document.getElementById("addr-postal").value = addr.postal;
    document.getElementById("addr-phone").value = addr.phone;
    document.getElementById("addr-is-default").checked = addr.isDefault;

    document.getElementById("address-modal").classList.remove("hidden");
  };

  window.closeAddressModal = function () {
    document.getElementById("address-modal").classList.add("hidden");
  };

  window.deleteAddressValue = function (idx) {
    if (confirm("آیا مایل به حذف این نشانی از بستر سیستم بورد گیم هستید؟")) {
      addresses.splice(idx, 1);
      saveLocal("addresses", addresses);
      if (selectedAddressIndex >= addresses.length) {
        selectedAddressIndex = Math.max(0, addresses.length - 1);
      }
      syncView();
      triggerToast("آدرس پستی انتخاب شده با موفقیت حذف گردید.");
    }
  };

  // Convert Persian/Arabic digits to English digits and clean any non-digit chars
  function cleanToEnglishDigits(str) {
    if (!str) return "";
    const persianDigits = ["۰", "۱", "۲", "۳", "۴", "۵", "۶", "۷", "۸", "۹"];
    const arabicDigits = ["٠", "١", "٢", "٣", "٤", "٥", "٦", "٧", "٨", "٩"];
    let val = str.toString();
    for (let i = 0; i < 10; i++) {
      val = val.replaceAll(persianDigits[i], i.toString());
      val = val.replaceAll(arabicDigits[i], i.toString());
    }
    return val.replace(/\D/g, ""); // leave only standard digits (0-9)
  }

  window.saveAddress = function () {
    try {
      const title = document.getElementById("addr-title").value.trim();
      const recipient = document.getElementById("addr-recipient").value.trim();
      const full = document.getElementById("addr-full").value.trim();
      const unit = document.getElementById("addr-unit").value.trim();
      const postal = document.getElementById("addr-postal").value.trim();
      const phone = document.getElementById("addr-phone").value.trim();
      const isDefault = document.getElementById("addr-is-default").checked;

      // Validation rules
      if (!title || title.length < 2) {
        triggerToast(
          "لطفاً عنوان آدرس معتبری را وارد کنید (مانند: تهران یا ویلا)",
          true,
        );
        return;
      }
      if (!recipient || recipient.length < 3) {
        triggerToast(
          "نام تحویل‌گیرنده نباید خالی یا کمتر از ۳ کاراکتر باشد",
          true,
        );
        return;
      }
      if (!full || full.length < 10) {
        triggerToast(
          "آدرس پستی پلاک و جهت ارسال باید شامل حداقل ۱۰ کاراکتر باشد",
          true,
        );
        return;
      }

      // Clean numeric postal (optional) and phone using our bulletproof translator
      const plainPostal = cleanToEnglishDigits(postal);
      if (postal && plainPostal.length !== 10) {
        triggerToast(
          "کد پستی وارد شده باید دقیقا ۱۰ رقم بدون حروف و فاصله باشد",
          true,
        );
        return;
      }

      const plainPhone = cleanToEnglishDigits(phone);
      if (
        !plainPhone ||
        plainPhone.length !== 11 ||
        !plainPhone.startsWith("09")
      ) {
        triggerToast(
          "شماره تماس گیرنده باید با پیش‌شماره 09 شروع شده و ۱۱ رقم باشد",
          true,
        );
        return;
      }

      if (!Array.isArray(addresses)) {
        addresses = [];
      }

      const newAddr = {
        title,
        recipient,
        full,
        unit,
        postal: plainPostal || "1234567890", // fallback default if left blank
        phone: plainPhone,
        isDefault: isDefault || addresses.length === 0,
      };

      if (newAddr.isDefault) {
        addresses = addresses.map((a) => ({ ...a, isDefault: false }));
      }

      if (
        editingAddressIndex !== null &&
        editingAddressIndex >= 0 &&
        editingAddressIndex < addresses.length
      ) {
        addresses[editingAddressIndex] = newAddr;
        triggerToast("تغییرات با موفقیت در آدرس پستی ذخیره گردید ✓");
      } else {
        addresses.push(newAddr);
        triggerToast("نشانی جدید پستی با موفقیت اضافه شد ✓");
        selectedAddressIndex = addresses.length - 1;
      }

      // Boost points
      xpPoints += 25;
      saveLocal("xp", xpPoints);
      saveLocal("addresses", addresses);

      closeAddressModal();
      syncView();
    } catch (err) {
      console.error("Error inside saveAddress:", err);
      triggerToast("خطایی در ثبت مشخصات آدرس رخ داد: " + err.message, true);
    }
  };

  // --- Profile Modal functions ---
  window.openProfileModal = function () {
    document.getElementById("profile-name-input").value = currentUser.name;
    document.getElementById("profile-email-input").value = currentUser.email;
    document.getElementById("profile-modal").classList.remove("hidden");
  };

  window.closeProfileModal = function () {
    document.getElementById("profile-modal").classList.add("hidden");
  };

  window.saveGamerProfile = function (e) {
    e.preventDefault();
    const newName = document.getElementById("profile-name-input").value.trim();
    const newEmail = document
      .getElementById("profile-email-input")
      .value.trim();

    if (!newName || !newEmail) {
      triggerToast("نام و ایمیل نمی‌توانند خالی بمانند", true);
      return;
    }

    const oldEmail = currentUser.email;
    const oldName = currentUser.name;

    currentUser = { name: newName, email: newEmail };
    localStorage.setItem("currentUser", JSON.stringify(currentUser));

    // If email changed, load the addresses and XP of the new email
    // or copy them over if they do not exist
    if (oldEmail !== newEmail) {
      const oldAddresses = [...addresses];
      const oldXp = xpPoints;

      // Try loading addresses of new email
      const storedNewAddresses = localStorage.getItem(
        getStorageKey("addresses"),
      );
      if (storedNewAddresses) {
        addresses = JSON.parse(storedNewAddresses);
      } else {
        // Copy and save the in-flight addresses to the new email
        addresses = oldAddresses;
        saveLocal("addresses", addresses);
      }

      const storedNewXp = localStorage.getItem(getStorageKey("xp"));
      if (storedNewXp) {
        xpPoints = JSON.parse(storedNewXp);
      } else {
        xpPoints = oldXp;
        saveLocal("xp", xpPoints);
      }
    }

    addresses = addresses.map((addr) => {
      if (
        addr.recipient === "نام کاربری" ||
        addr.recipient === oldName ||
        addr.recipient === ""
      ) {
        return { ...addr, recipient: newName };
      }
      return addr;
    });

    // Save updated list
    saveLocal("addresses", addresses);

    closeProfileModal();
    syncView();
    triggerToast("نمایه کاربری شما بروزرسانی شد.");
  };

  // --- Secure Bank Gateway Simulation ---
  window.executeMainCheckoutSubmission = function () {
    if (!cart.length) {
      triggerToast("سبد کالای نهایی خالی است!", true);
      return;
    }
    if (!addresses.length) {
      triggerToast(
        "لطفاً ابتدا حداقل یک آدرس معتبر برای ارسال مرسوله خود ثبت کنید.",
        true,
      );
      return;
    }

    const invoice = calculateInvoice();

    if (paymentMethod === "ipg") {
      // Open Bank Modal View
      document.getElementById("gateway-total-amount").innerText =
        formatCurrency(invoice.grandTotal);
      document.getElementById("gate-card-number").value = "";
      document.getElementById("gate-cvv2").value = "";
      document.getElementById("gate-month").value = "";
      document.getElementById("gate-year").value = "";
      document.getElementById("gate-otp").value = "";
      document.getElementById("gate-otp-btn").innerText = "دریافت رمز پویا";
      document.getElementById("gate-otp-btn").disabled = false;
      otpSent = false;
      clearInterval(otpInterval);

      document.getElementById("bank-gateway").classList.remove("hidden");
    } else {
      // Direct COD or Wallet payment execution
      finalizeOrderSubmission();
    }
  };

  window.formatBankCardInput = function (input) {
    let val = input.value.replace(/\D/g, "").slice(0, 16);
    let formatted = val.match(/.{1,4}/g)?.join(" ") || val;
    input.value = formatted;
  };

  window.cleanNumericField = function (input) {
    input.value = input.value.replace(/\D/g, "");
  };

  window.requestGateOTP = function () {
    const cardVal = document
      .getElementById("gate-card-number")
      .value.replace(/\s/g, "");
    if (cardVal.length < 16) {
      triggerToast(
        "لطفاً ابتدا شماره ۱۶ رقمی کارت شتاب را به درستی وارد کنید.",
        true,
      );
      return;
    }

    const btn = document.getElementById("gate-otp-btn");
    btn.disabled = true;
    btn.innerText = "ارسال پیامک...";

    setTimeout(() => {
      otpSent = true;
      otpTimer = 120;
      document.getElementById("gate-otp").value = "85412"; // Default simulation helper for the tester

      triggerToast(
        "رمز پویا آزمایشی با موفقیت پیامک شد. (عدد نمونه وارد شده: ۸۵۴۱۲)",
      );

      otpInterval = setInterval(() => {
        otpTimer--;
        if (otpTimer <= 0) {
          clearInterval(otpInterval);
          btn.innerText = "دریافت مجدد رمز پویا";
          btn.disabled = false;
          otpSent = false;
        } else {
          btn.innerText = `${toPersianDigits(otpTimer)} ثانیه`;
        }
      }, 1000);
    }, 800);
  };

  window.submitGatewayForm = function (e) {
    e.preventDefault();

    const cardVal = document
      .getElementById("gate-card-number")
      .value.replace(/\s/g, "");
    const cvv2 = document.getElementById("gate-cvv2").value;
    const month = document.getElementById("gate-month").value;
    const year = document.getElementById("gate-year").value;
    const otp = document.getElementById("gate-otp").value;

    if (cardVal.length < 16) {
      triggerToast("شماره کارت بانکی ۱۶ رقمی شتاب نامعتبر است", true);
      return;
    }
    if (cvv2.length < 3) {
      triggerToast("رمز CVV2 کارت باید حداقل ۳ یا ۴ رقم باشد", true);
      return;
    }
    if (!month || !year) {
      triggerToast("تاریخ انقضای کارت بانکی معتبر وارد نشده است", true);
      return;
    }
    if (!otp) {
      triggerToast("لطفاً فیلد رمز دوم پویا را خالی نگذارید.", true);
      return;
    }

    const submitBtn = document.getElementById("gate-submit-btn");
    submitBtn.disabled = true;
    submitBtn.innerHTML = `
      <div class="w-5 h-5 border-2 border-slate-330 border-t-white rounded-full animate-spin shrink-0"></div>
      در حال بررسی صحت پین تراکنش شاپرک...
    `;

    setTimeout(() => {
      submitBtn.disabled = false;
      submitBtn.innerHTML = `
        <i data-lucide="shield-check" class="w-4.5 h-4.5"></i>
        پرداخت نهایی به نکسوس لند
      `;
      document.getElementById("bank-gateway").classList.add("hidden");
      triggerToast("صورت حساب شما تایید شد. بازگشت به سایت نکسوس لند...");
      finalizeOrderSubmission();
    }, 1600);
  };

  window.cancelGatewayPayment = function () {
    document.getElementById("bank-gateway").classList.add("hidden");
    triggerToast("پرداخت الکترونیک توسط کاربر لغو شد.", true);
  };

  // --- Discount Code ---
  window.applyCheckoutDiscount = function() {
    const code = (document.getElementById('checkout-discount-code')?.value || '').trim().toUpperCase();
    const msgEl = document.getElementById('checkout-discount-message');
    if (!code) return;
    if (DISCOUNT_CODES[code]) {
      activeDiscountPct = DISCOUNT_CODES[code];
      if (msgEl) { msgEl.textContent = `کد ${activeDiscountPct}% اعمال شد ✓`; msgEl.style.color = '#10b981'; }
      triggerToast(`کد تخفیف ${activeDiscountPct}٪ با موفقیت اعمال شد ✓`);
    } else {
      activeDiscountPct = 0;
      if (msgEl) { msgEl.textContent = 'کد نامعتبر است'; msgEl.style.color = '#ef4444'; }
      triggerToast('کد تخفیف نامعتبر است', true);
    }
    syncView();
  };

// --- Order Concluding Actions ---
  function finalizeOrderSubmission() {
    const invoice = calculateInvoice();
    const randRefId = "NX-" + Math.floor(Math.random() * 899999 + 100000);
    const earnedXp = Math.max(30, Math.floor(invoice.grandTotal / 120000));

    // 1) ?? ???? ?????? ??????? ??????????? (????? ??? ?? ??? ???? ????? cart)
    if (window.reduceStockAfterOrder) {
      window.reduceStockAfterOrder(cart);
    } else if (window.getStock && window.setStock) {
      cart.forEach((item) => {
        const current = window.getStock(item.id);
        window.setStock(item.id, current - (item.quantity || 1));
      });
    }

    // Save progress details & historic orders
    xpPoints += earnedXp;
    saveLocal("xp", xpPoints);

    // Populate success fields
    document.getElementById("success-invoice-id").innerText = randRefId;
    document.getElementById("success-invoice-date").innerText = toPersianDigits(
      new Date().toLocaleDateString("fa-IR"),
    );
    document.getElementById("success-invoice-recipient").innerText =
      `${currentUser.name} (${addresses[selectedAddressIndex]?.recipient || "??????"})`;
    document.getElementById("success-invoice-payment").innerText =
      paymentMethod === "ipg"
        ? "????? ???? ?????? ???? ????? (????)"
        : paymentMethod === "cod"
          ? "?????? ????? ?? ???????? ??? ????"
          : "?????? ??????? ????? ????";

    document.getElementById("success-invoice-address").innerText =
      addresses[selectedAddressIndex]?.full || "???? ?????????";
    document.getElementById("success-invoice-total").innerText = formatCurrency(
      invoice.grandTotal,
    );
    document.getElementById("success-gained-xp").innerText =
      `+${toPersianDigits(earnedXp)} XP ??? ??`;

    // Switch container view modes
    document.getElementById("checkout-container").classList.add("hidden");
    document.getElementById("success-screen").classList.remove("hidden");

    // 2) ???? ???? ???? ??? ???? (per-user? ?? ?? ??? ????? ????? ????)
    if (window.gsSave) { window.gsSave("cart", []); } else { localStorage.setItem("cart", JSON.stringify([])); }
    localStorage.removeItem("appliedDiscountCode");
    activeDiscountPct = 0;
    cart = [];

    // 3) ????? ???? ??????? ??? ???? ?? ??? ???? ???? + ????? ?? ???? ???????
    if (window.refreshHeaderState) window.refreshHeaderState();
    window.dispatchEvent(new Event('cartUpdated'));

    triggerConfettiRain();
    syncView();
  }

  window.restartSimulatorCycle = function () {
    // Re-seed items
    cart = [...DEFAULT_ORDER_ITEMS];
    if (window.gsSave) { window.gsSave("cart", DEFAULT_ORDER_ITEMS); } else { localStorage.setItem("cart", JSON.stringify(DEFAULT_ORDER_ITEMS)); }

    // Back to main checkout page
    document.getElementById("checkout-container").classList.remove("hidden");
    document.getElementById("success-screen").classList.add("hidden");

    syncView();
  };

  window.resetAllSimulatorData = function () {
    localStorage.clear();
    currentUser = {
      name: "نام کاربری",
      email: "usergmailaddress@gmail.com",
    };
    cart = [...DEFAULT_ORDER_ITEMS];
    addresses = [...DEFAULT_ADDRESS_SEED];
    selectedAddressIndex = 0;
    paymentMethod = "ipg";
    xpPoints = 540;

    syncView();
    triggerToast(
      "تمام داده‌ها و آدرس‌های آزمایشی صورت حساب با موفقیت ریست شدند.",
    );
  };

  // Confetti fallout graphics generator
  function triggerConfettiRain() {
    const palette = [
      "#8b5cf6",
      "#a855f7",
      "#ec4899",
      "#06b6d4",
      "#10b981",
      "#fbbf24",
    ];
    for (let i = 0; i < 80; i++) {
      setTimeout(() => {
        const piece = document.createElement("div");
        piece.className = "confetti-piece";
        piece.style.cssText = `
          left: ${Math.random() * 100}vw;
          background: ${palette[Math.floor(Math.random() * palette.length)]};
          width: ${6 + Math.random() * 7}px;
          height: ${6 + Math.random() * 7}px;
          animation-duration: ${1.5 + Math.random() * 2}s;
          animation-delay: ${Math.random() * 0.2}s;
          border-radius: ${Math.random() > 0.5 ? "50%" : "1px"};
        `;
        document.body.appendChild(piece);
        setTimeout(() => piece.remove(), 4000);
      }, i * 25);
    }
  }
})();
