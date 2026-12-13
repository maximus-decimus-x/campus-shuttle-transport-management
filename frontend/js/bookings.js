// =====================================
// MY BOOKINGS
// =====================================

document.addEventListener("DOMContentLoaded", function () {

    const STORAGE_KEY = "campusShuttleBookings";

    const bookingsList = document.getElementById("bookings-list");
    const searchInput = document.getElementById("booking-search");
    const filterInput = document.getElementById("booking-filter");
    const emptyMessage = document.getElementById("bookings-empty");
    const bookingCount = document.getElementById("booking-count");

    function getBookings() {
        try {
            return JSON.parse(localStorage.getItem(STORAGE_KEY)) || [];
        } catch (error) {
            return [];
        }
    }

    function formatDate(date) {
        if (!date) return "Not available";

        const [year, month, day] = date.split("-");
        return `${day}/${month}/${year}`;
    }

    function createBookingCard(booking) {

        const card = document.createElement("article");
        card.className = "booking-history-card";

        const heading = document.createElement("div");
        heading.className = "booking-history-heading";

        const route = document.createElement("h3");
        route.textContent =
            `${booking.pickup} → ${booking.destination}`;

        const status = document.createElement("span");
        status.className =
            "booking-status status-" +
            String(booking.status).toLowerCase();

        status.textContent = booking.status;

        heading.append(route, status);

        const reference = document.createElement("p");
        reference.className = "booking-reference";
        reference.textContent = "Reference: " + booking.reference;

        const details = document.createElement("div");
        details.className = "booking-history-details";

        const detailItems = [
            ["Travel date", formatDate(booking.date)],
            ["Departure", booking.departure],
            ["Seats", booking.seats],
            [
                "Total fare",
                "Rs. " + Number(booking.totalFare).toLocaleString("en-PK")
            ]
        ];

        detailItems.forEach(function (item) {

            const detail = document.createElement("div");

            const label = document.createElement("span");
            label.textContent = item[0];

            const value = document.createElement("strong");
            value.textContent = item[1];

            detail.append(label, value);
            details.appendChild(detail);

        });

        card.append(heading, reference, details);

        return card;
    }

    function renderBookings() {

        const bookings = getBookings();

        const searchTerm = searchInput.value.trim().toLowerCase();
        const selectedStatus = filterInput.value;

        const filteredBookings = bookings.filter(function (booking) {

            const searchableText = [
                booking.reference,
                booking.pickup,
                booking.destination,
                booking.departure
            ].join(" ").toLowerCase();

            const matchesSearch = searchableText.includes(searchTerm);

            const matchesStatus =
                selectedStatus === "all" ||
                String(booking.status).toLowerCase() === selectedStatus;

            return matchesSearch && matchesStatus;

        });

        bookingsList.replaceChildren();

        filteredBookings.forEach(function (booking) {
            bookingsList.appendChild(createBookingCard(booking));
        });

        bookingCount.textContent =
            `${filteredBookings.length} booking${filteredBookings.length === 1 ? "" : "s"}`;

        emptyMessage.style.display =
            filteredBookings.length === 0 ? "block" : "none";

        if (bookings.length === 0) {
            emptyMessage.textContent =
                "You haven't made any bookings yet. Book a shuttle to get started.";
        } else {
            emptyMessage.textContent =
                "No bookings match your search or selected filter.";
        }
    }

    searchInput.addEventListener("input", renderBookings);
    filterInput.addEventListener("change", renderBookings);


window.addEventListener("storage", function (event) {
    if (event.key === STORAGE_KEY) {
        renderBookings();
    }
});

    renderBookings();

});