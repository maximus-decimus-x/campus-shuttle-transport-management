
document.addEventListener("DOMContentLoaded", () => {

    const STORAGE_KEY = "campusShuttleBookings";

    const tableBody = document.getElementById("admin-booking-table-body");
    const emptyMessage = document.getElementById("admin-booking-empty");
    const searchInput = document.getElementById("booking-search");
    const statusFilter = document.getElementById("booking-status-filter");
    const message = document.getElementById("admin-booking-message");

    const menuToggle = document.getElementById("admin-menu-toggle");
    const adminNav = document.getElementById("admin-nav");

    const statusOptions = [
        "Pending",
        "Approved",
        "Rejected",
        "Completed",
        "Cancelled"
    ];

    let bookings = [];

    function loadBookings() {
        try {
            const saved = localStorage.getItem(STORAGE_KEY);
            const parsed = saved ? JSON.parse(saved) : [];

            if (!Array.isArray(parsed)) {
                throw new Error("Invalid booking data.");
            }

            bookings = parsed;
        } catch (error) {
            console.error("Could not load bookings:", error);
            bookings = [];
            showMessage("Could not load booking records.", "error");
        }
    }

    function saveBookings() {
        try {
            localStorage.setItem(STORAGE_KEY, JSON.stringify(bookings));
            return true;
        } catch (error) {
            console.error("Could not save bookings:", error);
            showMessage("Could not save changes to browser storage.", "error");
            return false;
        }
    }

    function showMessage(text, type) {
        message.textContent = text;
        message.className = "admin-form-message " + type;
    }

    function clearMessage() {
        message.textContent = "";
        message.className = "admin-form-message";
    }

    function formatDate(date) {
        if (!date) return "Not provided";

        const parts = String(date).split("-");

        if (parts.length !== 3) return date;

        return `${parts[2]}/${parts[1]}/${parts[0]}`;
    }

    function createCell(value) {
        const cell = document.createElement("td");
        cell.textContent = value ?? "Not provided";
        return cell;
    }

    function renderBookings() {
        tableBody.replaceChildren();

        const query = searchInput.value.trim().toLowerCase();
        const selectedStatus = statusFilter.value;

        const filteredBookings = bookings
            .map((booking, index) => ({ booking, index }))
            .filter(({ booking }) => {

                const searchableText = [
                    booking.reference,
                    booking.pickup,
                    booking.destination,
                    booking.date,
                    booking.departure,
                    booking.status
                ].join(" ").toLowerCase();

                const matchesSearch = searchableText.includes(query);

                const matchesStatus =
                    selectedStatus === "All" ||
                    String(booking.status || "Pending").toLowerCase() ===
                    selectedStatus.toLowerCase();

                return matchesSearch && matchesStatus;
            });

        emptyMessage.hidden = filteredBookings.length !== 0;

        filteredBookings.forEach(({ booking, index }) => {

            const row = document.createElement("tr");

            row.append(
                createCell(booking.reference),
                createCell(`${booking.pickup || "Not provided"} → ${booking.destination || "Not provided"}`),
                createCell(booking.pickup),
                createCell(booking.destination),
                createCell(formatDate(booking.date)),
                createCell(booking.departure),
                createCell(booking.seats),
                createCell(
                    booking.totalFare !== undefined
                        ? "Rs. " + Number(booking.totalFare).toLocaleString("en-PK")
                        : "Not provided"
                )
            );

            // Booking status
            const statusCell = document.createElement("td");
            const statusBadge = document.createElement("span");

            const currentStatus = booking.status || "Pending";

            statusBadge.className =
                "admin-booking-status " + currentStatus.toLowerCase();

            statusBadge.textContent = currentStatus;

            statusCell.appendChild(statusBadge);
            row.appendChild(statusCell);

            // Action controls
            const actionCell = document.createElement("td");
            actionCell.className = "admin-booking-actions";

            const statusSelect = document.createElement("select");
            statusSelect.setAttribute("aria-label", "Change booking status");

            statusOptions.forEach(option => {
                const optionElement = document.createElement("option");
                optionElement.value = option;
                optionElement.textContent = option;
                statusSelect.appendChild(optionElement);
            });

            statusSelect.value = statusOptions.includes(currentStatus)
                ? currentStatus
                : "Pending";

            const updateButton = document.createElement("button");
            updateButton.type = "button";
            updateButton.className = "admin-edit-button";
            updateButton.textContent = "Update";

            updateButton.addEventListener("click", () => {
                updateBookingStatus(index, statusSelect.value);
            });

            const deleteButton = document.createElement("button");
            deleteButton.type = "button";
            deleteButton.className = "admin-delete-button";
            deleteButton.textContent = "Delete";

            deleteButton.addEventListener("click", () => {
                deleteBooking(index);
            });

            actionCell.append(statusSelect, updateButton, deleteButton);
            row.appendChild(actionCell);

            tableBody.appendChild(row);
        });
    }

    function updateBookingStatus(index, newStatus) {
        if (!bookings[index]) {
            showMessage("Booking record was not found.", "error");
            return;
        }

        const previousBookings = bookings.map(
            booking => ({ ...booking })
        );

        bookings[index].status = newStatus;

        if (!saveBookings()) {
            bookings = previousBookings;
            return;
        }

        renderBookings();
        showMessage("Booking status updated successfully.", "success");
    }

    function deleteBooking(index) {
        const booking = bookings[index];

        if (!booking) return;

        const confirmed = window.confirm(
            `Delete booking ${booking.reference || ""}?`
        );

        if (!confirmed) return;

        const previousBookings = [...bookings];

        bookings.splice(index, 1);

        if (!saveBookings()) {
            bookings = previousBookings;
            return;
        }

        renderBookings();
        showMessage("Booking deleted successfully.", "success");
    }

    searchInput.addEventListener("input", () => {
        clearMessage();
        renderBookings();
    });

    statusFilter.addEventListener("change", () => {
        clearMessage();
        renderBookings();
    });

    // Refresh when bookings change in another browser tab.
    window.addEventListener("storage", event => {
        if (event.key === STORAGE_KEY) {
            loadBookings();
            renderBookings();
        }
    });

    if (menuToggle && adminNav) {
        menuToggle.addEventListener("click", () => {
            adminNav.classList.toggle("active");
        });
    }

    loadBookings();
    renderBookings();

});
