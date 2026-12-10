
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


/* ---------- CLEAR MESSAGE ---------- */

function clearAuthMessage() {

    const messageBox = document.getElementById("auth-message");

    if (!messageBox) return;

    messageBox.textContent = "";
    messageBox.className = "auth-message";

}


/* ---------- LOGIN FORM ---------- */

const loginForm = document.getElementById("login-form");

if (loginForm) {

    loginForm.addEventListener("submit", function (event) {

        event.preventDefault();

        clearAuthMessage();

        if (!loginForm.reportValidity()) return;

        showAuthMessage(
            "Form validated. Backend authentication is not connected yet.",
            "success"
        );

    });

}


/* ---------- REGISTRATION FORM ---------- */

const registerForm = document.getElementById("register-form");

if (registerForm) {

    const passwordInput = document.getElementById("password");

    const confirmPasswordInput =
        document.getElementById("confirm-password");

    const termsCheckbox = document.getElementById("terms");


    // Check passwords whenever the user types

    function checkPasswords() {

        confirmPasswordInput.setCustomValidity("");

        if (confirmPasswordInput.value === "") return;

        if (passwordInput.value !== confirmPasswordInput.value) {

            confirmPasswordInput.setCustomValidity(
                "Passwords do not match."
            );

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


    // Registration submission

    registerForm.addEventListener("submit", function (event) {

        event.preventDefault();

        clearAuthMessage();

        // Check required fields

        if (!registerForm.reportValidity()) return;


        // Check password length

        if (passwordInput.value.length < 8) {

            showAuthMessage(
                "Password must contain at least 8 characters.",
                "error"
            );

            return;

        }


        // Compare passwords

        if (passwordInput.value !== confirmPasswordInput.value) {

            confirmPasswordInput.setCustomValidity(
                "Passwords do not match."
            );

            confirmPasswordInput.reportValidity();

            showAuthMessage(
                "Passwords do not match. Please enter them again.",
                "error"
            );

            return;

        }


        // Check terms and conditions

        if (!termsCheckbox.checked) {

            showAuthMessage(
                "Please accept the terms and conditions.",
                "error"
            );

            return;

        }


        // Frontend validation successful

        showAuthMessage(
            "All fields are valid. Backend integration is required to create your account.",
            "success"
        );

    });

}
