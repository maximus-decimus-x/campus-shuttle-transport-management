
/* =====================================
   CAMPUS SHUTTLE
   STUDENT JAVASCRIPT
===================================== */


/* ---------- MOBILE SIDEBAR ---------- */

const studentMenuToggle = document.getElementById(
    "student-menu-toggle"
);

const studentNav = document.getElementById("student-nav");

if (studentMenuToggle && studentNav) {

    studentMenuToggle.addEventListener("click", () => {

        const isOpen = studentNav.classList.toggle("show");

        studentMenuToggle.setAttribute(
            "aria-expanded",
            isOpen
        );

    });

}


/* ---------- BOOKING SEARCH ---------- */

const bookingSearch = document.getElementById("booking-search");

const bookingFilter = document.getElementById("booking-filter");

const bookingRows = document.querySelectorAll(
    "#booking-table tbody tr"
);

function filterBookings() {

    const searchText = bookingSearch
        ? bookingSearch.value.toLowerCase()
        : "";

    const selectedStatus = bookingFilter
        ? bookingFilter.value.toLowerCase()
        : "all";

    bookingRows.forEach(row => {

        const rowText = row.textContent.toLowerCase();

        const status = row.dataset.status.toLowerCase();

        const matchesSearch = rowText.includes(searchText);

        const matchesStatus =
            selectedStatus === "all" ||
            status === selectedStatus;

        row.hidden = !(matchesSearch && matchesStatus);

    });

}

if (bookingSearch) {
    bookingSearch.addEventListener("input", filterBookings);
}

if (bookingFilter) {
    bookingFilter.addEventListener("change", filterBookings);
}


/* ---------- FEEDBACK FORM ---------- */

const feedbackForm = document.getElementById("feedback-form");

if (feedbackForm) {

    feedbackForm.addEventListener("submit", event => {

        event.preventDefault();

        if (!feedbackForm.reportValidity()) return;

        const message = document.getElementById(
            "feedback-message"
        );

        message.textContent =
            "Your feedback has passed frontend validation. It has not been saved because the backend is not connected.";

        message.className = "alert alert-success";

        feedbackForm.reset();

    });

}
