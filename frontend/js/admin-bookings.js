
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

    // Read the first available property from a list of possible names.
    function getValue(object, possibleKeys, fallback = "Not provided") {
        for (const key of possibleKeys) {
            if (
                object[key] !== undefined &&
                object[key] !== null &&
                object[key] !== ""
            ) {
                return object[key];
            }
        }

        return fallback;
    }

    function getBookingStatus(booking) {
        const value = getValue(
            booking,
            ["status", "bookingStatus", "booking_status"],
            "Pending"
        );

        return String(value);
    }

    function getStatusKey(booking) {
        if ("bookingStatus" in booking) return "bookingStatus";
        if ("booking_status" in booking) return "booking_status";

        return "status";
    }

    function getBookingReference(booking, index) {
        return getValue(
            booking,
            ["reference", "bookingId", "booking_id", "id"],
            `BOOKING-${index + 1}`
        );
    }

    function showMessage(text, type) {
        message.textContent = text;
        message.className = "admin-form-message " + type;
    }

    function clearMessage() {
        message.textContent = "";
        message.className = "admin-form-message";
    }

    function loadBookings() {
        try {
            const savedBookings = localStorage.getItem(STORAGE_KEY);

            if (savedBookings === null) {
                bookings = [];
                saveBookings();
                return;
            }

            const parsedBookings = JSON.parse(savedBookings);

            if (!Array.isArray(parsedBookings)) {
                throw new Error("Booking data is not an array.");
            }

            bookings = parsedBookings;

        } catch (error) {
            console.error("Could not load bookings:", error);
            bookings = [];

            showMessage(
                "Could not load booking records. Check browser storage.",
                "error"
            );
        }
    }

    function saveBookings() {
        try {
            localStorage.setItem(
                STORAGE_KEY,
                JSON.stringify(bookings)
            );

            return true;

        } catch (error) {
            console.error("Could not save bookings:", error);

            showMessage(
                "Could not save changes. Browser storage may be unavailable.",
                "error"
            );

            return false;
        }
    }

    function normalizeStatus(status) {
        const normalized = String(status).trim().toLowerCase();

        const matchingStatus = statusOptions.find(
            option => option.toLowerCase() === normalized
        );

        return matchingStatus || "Pending";
    }

    function createCell(value) {
        const cell = document.createElement("td");
        cell.textContent = value;
        return cell;
    }

    function renderBookings() {
        tableBody.replaceChildren();

        const query = searchInput.value.trim().toLowerCase();
        const selectedStatus = statusFilter.value;

        const filteredBookings = bookings.filter((booking, index) => {

            const reference = getBookingReference(booking, index);

            const student = getValue(
                booking,
                ["studentName", "student_name", "name", "student"],
                "Not provided"
            );

            const route = getValue(
                booking,
                ["routeName", "route_name", "route"],
                "Not provided"
            );

            const pickup = getValue(
                booking,
                ["pickup", "pickupLocation", "pickup_location", "start"],
                "Not provided"
            );

            const destination = getValue(
                booking,
                ["destination", "dropoff", "dropoffLocation", "dropoff_location"],
                "Not provided"
            );

            const travelDate = getValue(
                booking,
                ["date", "travelDate", "travel_date", "bookingDate"],
                "Not provided"
            );

            const status = getBookingStatus(booking);

            const searchableText = [
                reference,
                student,
                route,
                pickup,
                destination,
                travelDate,
                status
            ].join(" ").toLowerCase();

            const matchesSearch = searchableText.includes(query);

            const matchesStatus =
                selectedStatus === "All" ||
                normalizeStatus(status) === selectedStatus;

            return matchesSearch && matchesStatus;
        });

        emptyMessage.hidden = filteredBookings.length !== 0;

        filteredBookings.forEach(booking => {

            const originalIndex = bookings.indexOf(booking);

            const row = document.createElement("tr");

            const reference = getBookingReference(booking, originalIndex);

            const student = getValue(
                booking,
                ["studentName", "student_name", "name", "student"]
            );

            const route = getValue(
                booking,
                ["routeName", "route_name", "route"]
            );

            const pickup = getValue(
                booking,
                ["pickup", "pickupLocation", "pickup_location", "start"]
            );

            const destination = getValue(
                booking,
                ["destination", "dropoff", "dropoffLocation", "dropoff_location"]
            );

            const travelDate = getValue(
                booking,
                ["date", "travelDate", "travel_date", "bookingDate"]
            );

            const currentStatus = getBookingStatus(booking);
            const normalizedStatus = normalizeStatus(currentStatus);

            row.append(
                createCell(reference),
                createCell(student),
                createCell(route),
                createCell(pickup),
                createCell(destination),
                createCell(travelDate)
            );

            // Status display
            const statusCell = document.createElement("td");
            const statusBadge = document.createElement("span");

            statusBadge.className =
                "admin-booking-status " +
                normalizedStatus.toLowerCase();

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

            statusSelect.value = normalizedStatus;

            const updateButton = document.createElement("button");
            updateButton.type = "button";
            updateButton.className = "admin-edit-button";
            updateButton.textContent = "Update";

            updateButton.addEventListener("click", () => {
                updateBookingStatus(originalIndex, statusSelect.value);
            });

            const deleteButton = document.createElement("button");
            deleteButton.type = "button";
            deleteButton.className = "admin-delete-button";
            deleteButton.textContent = "Delete";

            deleteButton.addEventListener("click", () => {
                deleteBooking(originalIndex);
            });

            actionCell.append(
                statusSelect,
                updateButton,
                deleteButton
            );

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

        const statusKey = getStatusKey(bookings[index]);

        bookings[index][statusKey] = newStatus;

        if (!saveBookings()) {
            bookings = previousBookings;
            return;
        }

        renderBookings();
        showMessage("Booking status updated successfully.", "success");
    }

    function deleteBooking(index) {
        const booking = bookings[index];

        if (!booking) {
            return;
        }

        const reference = getBookingReference(booking, index);

        const confirmed = window.confirm(
            `Are you sure you want to delete booking ${reference}?`
        );

        if (!confirmed) {
            return;
        }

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

    if (menuToggle && adminNav) {
        menuToggle.addEventListener("click", () => {
            adminNav.classList.toggle("active");
        });
    }

    loadBookings();
    renderBookings();

});
