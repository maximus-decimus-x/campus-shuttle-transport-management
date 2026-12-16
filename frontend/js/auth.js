/* =====================================
   CAMPUS SHUTTLE
   AUTHENTICATION JAVASCRIPT
===================================== */

/* ---------- PASSWORD VISIBILITY ---------- */

document.querySelectorAll(".password-toggle").forEach(button => {
    button.addEventListener("click", function () {
        const targetId = this.getAttribute("data-target");
        const passwordInput = document.getElementById(targetId);

        if (!passwordInput) {
            console.error("Password input not found:", targetId);
            return;
        }

        if (passwordInput.type === "password") {
            passwordInput.type = "text";
            this.textContent = "Hide";
        } else {
            passwordInput.type = "password";
            this.textContent = "Show";
        }
    });
});

/* ---------- MESSAGE DISPLAY ---------- */

function showAuthMessage(message, type) {
    const messageBox = document.getElementById("auth-message");
    if (!messageBox) return;

    messageBox.textContent = message;
    messageBox.className = "auth-message show " + type;
}

function clearAuthMessage() {
    const messageBox = document.getElementById("auth-message");
    if (!messageBox) return;

    messageBox.textContent = "";
    messageBox.className = "auth-message";
}

/* ---------- REDIRECT IF ALREADY AUTHENTICATED ---------- */

document.addEventListener("DOMContentLoaded", async function () {
    const api = window.CampusShuttleAPI;

    if (!api) return;

    if (api.getAccessToken() || api.getRefreshToken()) {
        try {
            const user = await api.fetchMe();
            window.location.href = api.getDashboardUrl(user.role);
        } catch (_error) {
            api.clearSession();
        }
    }
});

/* ---------- LOGIN FORM ---------- */

const loginForm = document.getElementById("login-form");

if (loginForm) {
    loginForm.addEventListener("submit", async function (event) {
        event.preventDefault();
        clearAuthMessage();

        if (!loginForm.reportValidity()) return;

        const api = window.CampusShuttleAPI;

        if (!api) {
            showAuthMessage("API client failed to load.", "error");
            return;
        }

        const emailInput = document.getElementById("email");
        const passwordInput = document.getElementById("password");
        const rememberInput = loginForm.querySelector('input[name="remember"]');
        const submitButton = loginForm.querySelector('button[type="submit"]');

        const email = emailInput.value.trim();
        const password = passwordInput.value;
        const remember = rememberInput ? rememberInput.checked : false;

        const originalLabel = submitButton.textContent;
        submitButton.disabled = true;
        submitButton.textContent = "Signing in...";

        try {
            const user = await api.login(email, password, remember);
            showAuthMessage("Signed in successfully. Redirecting...", "success");
            window.location.href = api.getDashboardUrl(user.role);
        } catch (error) {
            showAuthMessage(
                error.message || "Unable to sign in. Please try again.",
                "error"
            );
            submitButton.disabled = false;
            submitButton.textContent = originalLabel;
        }
    });
}

/* ---------- REGISTRATION FORM ---------- */

const registerForm = document.getElementById("register-form");

if (registerForm) {
    const fullNameInput = document.getElementById("full-name");
    const emailInput = document.getElementById("email");
    const phoneInput = document.getElementById("phone");
    const passwordInput = document.getElementById("password");
    const confirmPasswordInput = document.getElementById("confirm-password");
    const termsCheckbox = document.getElementById("terms");
    const submitButton = registerForm.querySelector('button[type="submit"]');

    function checkPasswords() {
        confirmPasswordInput.setCustomValidity("");

        if (confirmPasswordInput.value === "") return;

        if (passwordInput.value !== confirmPasswordInput.value) {
            confirmPasswordInput.setCustomValidity("Passwords do not match.");
        }
    }

    passwordInput.addEventListener("input", function () {
        checkPasswords();
        clearAuthMessage();
    });

    confirmPasswordInput.addEventListener("input", function () {
        checkPasswords();
        clearAuthMessage();
    });

    registerForm.addEventListener("submit", async function (event) {
        event.preventDefault();
        clearAuthMessage();

        if (!registerForm.reportValidity()) return;

        if (passwordInput.value.length < 8) {
            showAuthMessage(
                "Password must contain at least 8 characters.",
                "error"
            );
            return;
        }

        if (passwordInput.value !== confirmPasswordInput.value) {
            confirmPasswordInput.setCustomValidity("Passwords do not match.");
            confirmPasswordInput.reportValidity();
            showAuthMessage(
                "Passwords do not match. Please enter them again.",
                "error"
            );
            return;
        }

        if (!termsCheckbox.checked) {
            showAuthMessage(
                "Please accept the terms and conditions.",
                "error"
            );
            return;
        }

        const nameParts = fullNameInput.value
            .trim()
            .split(/\s+/)
            .filter(Boolean);

        if (nameParts.length < 2) {
            showAuthMessage(
                "Please enter both your first and last name.",
                "error"
            );
            fullNameInput.focus();
            return;
        }

        const firstname = nameParts[0].slice(0, 50);
        const lastname = nameParts.slice(1).join(" ").slice(0, 50);

        const api = window.CampusShuttleAPI;

        if (!api) {
            showAuthMessage("API client failed to load.", "error");
            return;
        }

        const originalLabel = submitButton.textContent;
        submitButton.disabled = true;
        submitButton.textContent = "Creating account...";

        try {
            const studentIdInput = document.getElementById("student-id");
            const departmentInput = document.getElementById("department");
            const user = await api.register({
                firstname: firstname,
                lastname: lastname,
                phone: phoneInput.value.trim(),
                email: emailInput.value.trim(),
                password: passwordInput.value,
                batch: studentIdInput
                    ? studentIdInput.value.trim().slice(0, 20)
                    : undefined,
                department: departmentInput
                    ? departmentInput.value.trim().slice(0, 50)
                    : undefined
            });

            showAuthMessage(
                "Account created successfully. Redirecting...",
                "success"
            );
            window.location.href = api.getDashboardUrl(user.role);
        } catch (error) {
            showAuthMessage(
                error.message || "Unable to create account.",
                "error"
            );
            submitButton.disabled = false;
            submitButton.textContent = originalLabel;
        }
    });
}
