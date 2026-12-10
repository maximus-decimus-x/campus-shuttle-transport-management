
/* =====================================
   CAMPUS SHUTTLE
   AUTHENTICATION
===================================== */


/* ---------- PASSWORD VISIBILITY ---------- */

document.querySelectorAll(".password-toggle").forEach(button => {

    button.addEventListener("click", () => {

        const input = document.getElementById(
            button.dataset.target
        );

        if (!input) return;

        const visible = input.type === "password";

        input.type = visible ? "text" : "password";

        button.textContent = visible ? "Hide" : "Show";

    });

});


/* ---------- MESSAGE DISPLAY ---------- */

function showAuthMessage(message, type) {

    const messageBox = document.getElementById("auth-message");

    if (!messageBox) return;

    messageBox.textContent = message;
    messageBox.className = `auth-message show ${type}`;

}


/* ---------- LOGIN ---------- */

const loginForm = document.getElementById("login-form");

if (loginForm) {

    loginForm.addEventListener("submit", event => {

        event.preventDefault();

        if (!loginForm.reportValidity()) return;

        showAuthMessage(
            "Your form is valid. Account authentication will be available after backend integration.",
            "success"
        );

    });

}


/* ---------- REGISTRATION ---------- */

const registerForm = document.getElementById("register-form");

if (registerForm) {

    registerForm.addEventListener("submit", event => {

        event.preventDefault();

        if (!registerForm.reportValidity()) return;

        const password = document.getElementById("password").value;

        const confirmPassword =
            document.getElementById("confirm-password").value;

        if (password.length < 8) {

            showAuthMessage(
                "Password must contain at least 8 characters.",
                "error"
            );

            return;

        }

        if (password !== confirmPassword) {

            showAuthMessage(
                "The passwords do not match.",
                "error"
            );

            return;

        }

        if (!document.getElementById("terms").checked) {

            showAuthMessage(
                "Please accept the terms and conditions.",
                "error"
            );

            return;

        }

        showAuthMessage(
            "Your information is valid. Account creation requires backend integration.",
            "success"
        );

    });

}
