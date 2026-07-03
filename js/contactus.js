(function() {

    function getCurrentUser() {
        return JSON.parse(localStorage.getItem('currentUser')) || null;
    }

    // پیام رو زیر کلید ایمیل کاربر ذخیره میکنه
    function saveUserMessage(userEmail, name, email, message, timestamp) {
        const allMessages = JSON.parse(localStorage.getItem('contactMessages') || '{}');
        if (!allMessages[userEmail]) allMessages[userEmail] = [];
        allMessages[userEmail].push({
            id: Date.now(),
            name: name,
            email: email,
            message: message,
            timestamp: timestamp,
            date: new Date().toISOString()
        });
        localStorage.setItem('contactMessages', JSON.stringify(allMessages));
    }

    function setupContactForm() {
        const form = document.getElementById('contact-form');
        if (!form) return;

        const resetBtn = document.getElementById('resetForm');
        const nameInput = document.getElementById('contact-name');
        const emailInput = document.getElementById('contact-email');
        const messageInput = document.getElementById('contact-message');

        // پر کردن خودکار اطلاعات کاربر لاگین‌شده
        const currentUser = getCurrentUser();
        if (currentUser) {
            if (nameInput) nameInput.value = currentUser.name || '';
            if (emailInput) emailInput.value = currentUser.email || '';
        }

        form.addEventListener('submit', function(e) {
            e.preventDefault();

            const name = nameInput ? nameInput.value.trim() : '';
            const email = emailInput ? emailInput.value.trim() : '';
            const message = messageInput ? messageInput.value.trim() : '';

            if (!name || !email || !message) {
                alert('لطفاً تمام فیلدها را پر کنید.');
                return;
            }

            const emailPattern = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
            if (!emailPattern.test(email)) {
                alert('لطفاً یک ایمیل معتبر وارد کنید.');
                return;
            }

            const timestamp = new Date().toLocaleString('fa-IR');
            // کلید ذخیره‌سازی = ایمیل کاربر لاگین‌شده (اگر لاگین نیست، ایمیل فرم)
            const storageKey = currentUser ? currentUser.email : email;
            saveUserMessage(storageKey, name, email, message, timestamp);

            alert(
                currentUser ?
                'پیام شما با موفقیت ارسال شد و در حساب کاربری شما ذخیره گردید.' :
                'پیام شما با موفقیت ارسال شد. (برای مشاهده پیام‌های خود، وارد حساب کاربری خود شوید)'
            );

            form.reset();

            // بازگردانی اطلاعات کاربر بعد از reset
            const updatedUser = getCurrentUser();
            if (updatedUser) {
                if (nameInput) nameInput.value = updatedUser.name || '';
                if (emailInput) emailInput.value = updatedUser.email || '';
            }
        });

        if (resetBtn) {
            resetBtn.addEventListener('click', function() {
                form.reset();
                const loggedUser = getCurrentUser();
                if (loggedUser) {
                    if (nameInput) nameInput.value = loggedUser.name || '';
                    if (emailInput) emailInput.value = loggedUser.email || '';
                }
            });
        }
    }

    if (document.readyState === 'loading') {
        document.addEventListener('DOMContentLoaded', setupContactForm);
    } else {
        setupContactForm();
    }
})();