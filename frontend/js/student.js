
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

// =====================================
// STUDENT DASHBOARD - UPCOMING BOOKING
// =====================================

document.addEventListener("DOMContentLoaded", function () {

    const STORAGE_KEY = "campusShuttleBookings";

    const tripContainer = document.getElementById(
        "dashboard-upcoming-trip"
    );

    // This code only runs on the dashboard.
    if (!tripContainer) {
        return;
    }

    function getBookings() {

        try {
            return JSON.parse(
                localStorage.getItem(STORAGE_KEY)
            ) || [];

        } catch (error) {
            console.error("Could not load bookings:", error);
            return [];
        }
    }

    function formatDate(date) {

        if (!date) return "--";

        const [year, month, day] = date.split("-");

        return `${day}/${month}/${year}`;
    }

    function getUpcomingBooking() {

        const today = new Date();
        today.setHours(0, 0, 0, 0);

        const bookings = getBookings();

        const upcomingBookings = bookings.filter(function (booking) {

            const bookingDate = new Date(
                booking.date + "T00:00:00"
            );

            const status = String(
                booking.status || ""
            ).toLowerCase();

            return (
                bookingDate >= today &&
                status !== "cancelled"
            );

        });

        // Sort bookings by date, earliest first.
        upcomingBookings.sort(function (a, b) {

            const dateA = new Date(
                a.date + "T00:00:00"
            );

            const dateB = new Date(
                b.date + "T00:00:00"
            );

            return dateA - dateB;

        });

        return upcomingBookings.length > 0
            ? upcomingBookings[0]
            : null;
    }

    function displayUpcomingBooking() {

        const booking = getUpcomingBooking();

        if (!booking) {

            document.getElementById(
                "dashboard-trip-route"
            ).textContent = "No upcoming trips";

            document.getElementById(
                "dashboard-trip-description"
            ).textContent =
                "You haven't made an upcoming shuttle reservation.";

            document.getElementById(
                "dashboard-trip-time"
            ).textContent = "--";

            document.getElementById(
                "dashboard-trip-date"
            ).textContent = "--";

            document.getElementById(
                "dashboard-trip-seats"
            ).textContent = "--";

            document.getElementById(
                "dashboard-trip-status"
            ).textContent = "No booking";

            document.getElementById(
                "dashboard-trip-reference"
            ).textContent =
                "Your upcoming reservation will appear here.";

            return;
        }

        document.getElementById(
            "dashboard-trip-route"
        ).textContent =
            `${booking.pickup} → ${booking.destination}`;

        document.getElementById(
            "dashboard-trip-description"
        ).textContent =
            "Your next scheduled campus shuttle journey.";

        document.getElementById(
            "dashboard-trip-time"
        ).textContent = booking.departure;

        document.getElementById(
            "dashboard-trip-date"
        ).textContent = formatDate(booking.date);

        document.getElementById(
            "dashboard-trip-seats"
        ).textContent = booking.seats;

        const statusElement = document.getElementById(
            "dashboard-trip-status"
        );

        statusElement.textContent = booking.status;

        statusElement.className =
            "status status-" +
            String(booking.status).toLowerCase();

        document.getElementById(
            "dashboard-trip-reference"
        ).textContent =
            "Booking reference: " + booking.reference;
    }

    displayUpcomingBooking();

});