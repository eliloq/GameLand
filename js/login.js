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

            let users = JSON.parse(localStorage.getItem("users")) || [];
            const user = users.find(u => u.email === email && u.password === password);

            if (user) {
                localStorage.setItem("currentUser", JSON.stringify(user));
                messageDiv.textContent = "ورود موفقیت آمیز! در حال انتقال...";
                messageDiv.style.color = "green";
                
                setTimeout(() => {
                    window.location.href = "account.html";
                }, 1000);
            } else {
                messageDiv.textContent = "ایمیل یا رمز عبور اشتباه است.";
                messageDiv.style.color = "red";
            }
        });
