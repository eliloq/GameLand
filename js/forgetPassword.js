        // عناصر DOM
        const newPasswordInput = document.getElementById("newPassword");
        const confirmPasswordInput = document.getElementById("confirmPassword");
        const lengthReq = document.getElementById("lengthReq");
        const upperReq = document.getElementById("upperReq");
        const lowerReq = document.getElementById("lowerReq");
        const numberReq = document.getElementById("numberReq");

        // تابع بررسی قدرت رمز
        function validatePasswordStrength(password) {
            const hasLength = password.length >= 8;
            const hasUpper = /[A-Z]/.test(password);
            const hasLower = /[a-z]/.test(password);
            const hasNumber = /[0-9]/.test(password);

            // به‌روزرسانی رنگ و متن آیتم‌ها
            updateRequirement(lengthReq, hasLength);
            updateRequirement(upperReq, hasUpper);
            updateRequirement(lowerReq, hasLower);
            updateRequirement(numberReq, hasNumber);

            return hasLength && hasUpper && hasLower && hasNumber;
        }

        function updateRequirement(element, isValid) {
            if (isValid) {
                element.classList.add("valid");
                element.classList.remove("invalid");
                element.innerHTML = element.innerHTML.replace("✓", "✔️");
            } else {
                element.classList.add("invalid");
                element.classList.remove("valid");
                element.innerHTML = element.innerHTML.replace("✔️", "✓");
            }
        }

        // بررسی لحظه‌ای رمز هنگام تایپ
        newPasswordInput.addEventListener("input", function() {
            validatePasswordStrength(this.value);
        });

        // ارسال فرم
        document.getElementById("forgetForm").addEventListener("submit", function(e) {
            e.preventDefault();

            const email = document.getElementById("email").value.trim().toLowerCase();
            const newPassword = newPasswordInput.value;
            const confirmPassword = confirmPasswordInput.value;
            const messageDiv = document.getElementById("message");

            // بررسی فیلدهای خالی
            if (!email || !newPassword || !confirmPassword) {
                messageDiv.textContent = "لطفاً تمام فیلدها را پر کنید.";
                messageDiv.style.color = "red";
                return;
            }

            // بررسی قدرت رمز
            const isStrong = validatePasswordStrength(newPassword);
            if (!isStrong) {
                messageDiv.textContent = "رمز عبور باید حداقل ۸ کاراکتر و شامل حروف بزرگ، حروف کوچک و عدد باشد.";
                messageDiv.style.color = "red";
                return;
            }

            // بررسی مطابقت رمز و تکرار
            if (newPassword !== confirmPassword) {
                messageDiv.textContent = "رمز عبور و تکرار آن مطابقت ندارند.";
                messageDiv.style.color = "red";
                return;
            }

            // جستجوی کاربر در localStorage
            let users = JSON.parse(localStorage.getItem("users")) || [];
            const userIndex = users.findIndex(u => u.email === email);

            if (userIndex === -1) {
                messageDiv.textContent = "کاربری با این ایمیل یافت نشد.";
                messageDiv.style.color = "red";
                return;
            }

            // بروزرسانی رمز عبور در لیست کاربران
            users[userIndex].password = newPassword;
            localStorage.setItem("users", JSON.stringify(users));

            // اگر همین کاربر当前 وارد شده بود، currentUser رو هم آپدیت میکنیم
            let currentUser = JSON.parse(localStorage.getItem("currentUser"));
            if (currentUser && currentUser.email === email) {
                currentUser.password = newPassword;
                localStorage.setItem("currentUser", JSON.stringify(currentUser));
            }

            messageDiv.textContent = "رمز عبور با موفقیت تغییر کرد! در حال انتقال به صفحه ورود...";
            messageDiv.style.color = "green";

            setTimeout(() => {
                window.location.href = "login.html";
            }, 1500);
        });
