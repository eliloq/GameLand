// ========== REGISTER ==========
// این کد رو در صفحه register.html استفاده کن

if (document.getElementById("register")) {
    document.getElementById("register").addEventListener("click", function() {
        const username = document.getElementById("username").value.trim();
        const email = document.getElementById("email").value.trim().toLowerCase();
        const password = document.getElementById("password").value;

        if (!username || !email || !password) {
            alert("لطفاً تمام فیلدها را پر کنید.");
            return;
        }

        const emailPattern = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
        if (!emailPattern.test(email)) {
            alert("لطفاً یک ایمیل معتبر وارد کنید.");
            return;
        }

        const passwordPattern = /^(?=.*[a-z])(?=.*[A-Z])(?=.*\d).{8,}$/;
        if (!passwordPattern.test(password)) {
            alert("رمز عبور باید حداقل ۸ کاراکتر و شامل حداقل یک حرف بزرگ، یک حرف کوچک و یک عدد باشد.");
            return;
        }

        let users = JSON.parse(localStorage.getItem("users") || "[]");

        if (users.some(u => u.email === email)) {
            alert("این ایمیل قبلاً ثبت‌نام کرده است.");
            return;
        }

        const newUser = {
            id: Date.now(),
            name: username,
            email: email,
            password: password,
            registerDate: new Date().toISOString(),
            avatar: null
        };

        users.push(newUser);
        localStorage.setItem("users", JSON.stringify(users));

        // داده‌های اولیه کاربر جدید (خالی)
        // با کلید  user_[email]_[key]  ذخیره میشه
        localStorage.setItem(`user_${email}_cart`, JSON.stringify([]));
        localStorage.setItem(`user_${email}_wishlist`, JSON.stringify([]));
        localStorage.setItem(`user_${email}_orders`, JSON.stringify([]));
        localStorage.setItem(`user_${email}_addresses`, JSON.stringify([]));
        localStorage.setItem(`user_${email}_xp`, JSON.stringify(0));

        alert("ثبت‌نام با موفقیت انجام شد!");
        window.location.href = "login.html";
    });
}

// ========== LOGIN ==========
// این کد رو در صفحه login.html استفاده کن

if (document.getElementById("loginForm")) {
    document.getElementById("loginForm").addEventListener("submit", function(e) {
        e.preventDefault();

        const email = document.getElementById("email").value.trim().toLowerCase();
        const password = document.getElementById("password").value;
        const messageDiv = document.getElementById("login-message");

        if (!email || !password) {
            messageDiv.textContent = "لطفاً ایمیل و رمز عبور را وارد کنید.";
            messageDiv.style.color = "red";
            return;
        }

        let users = JSON.parse(localStorage.getItem("users") || "[]");
        const user = users.find(u => u.email === email && u.password === password);

        if (user) {
            localStorage.setItem("currentUser", JSON.stringify(user));
            messageDiv.textContent = "ورود موفقیت‌آمیز! در حال انتقال...";
            messageDiv.style.color = "green";
            setTimeout(() => window.location.href = "account.html", 1000);
        } else {
            messageDiv.textContent = "ایمیل یا رمز عبور اشتباه است.";
            messageDiv.style.color = "red";
        }
    });
}