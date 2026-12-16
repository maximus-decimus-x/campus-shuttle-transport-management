// =====================================
// CAMPUS SHUTTLE - BOOKING MANAGEMENT
// Connected to Backend REST API
// =====================================

document.addEventListener("DOMContentLoaded", async () => {
    const api = window.CampusShuttleAPI;

    if (!api) return;

    const user = await api.requireAuth(["admin", "dispatcher"]);
    if (!user) return;

    const tableBody = document.getElementById("admin-booking-table-body");
    const emptyMessage = document.getElementById("admin-booking-empty");
    const searchInput = document.getElementById("booking-search");
    const statusFilter = document.getElementById("booking-status-filter");
    const message = document.getElementById("admin-booking-message");

    const menuToggle = document.getElementById("admin-menu-toggle");
    const adminNav = document.getElementById("admin-nav");

    const statusOptions = [
        "Confirmed",
        "Pending",
        "Approved",
        "Rejected",
        "Completed",
        "Cancelled"
    ];

    let bookings = [];

    function showMessage(text, type) {
        message.textContent = text;
        message.className = "admin-form-message " + type;
    }

    function clearMessage() {
        message.textContent = "";
        message.className = "admin-form-message";
    }

    function createCell(value) {
        const cell = document.createElement("td");
        cell.textContent = value ?? "Not provided";
        return cell;
    }

    async function loadBookings() {
        try {
            const [
                rawBookings,
                tripPassengers,
                trips,
                schedules,
                routes,
                payments
            ] = await Promise.all([
                api.listAllResources("bookings"),
                api.listAllResources("trip-passengers"),
                api.listAllResources("trips"),
                api.listAllResources("schedules"),
                api.listAllResources("routes"),
                api.listAllResources("payments")
            ]);

            const tpByBooking = new Map();
            tripPassengers.forEach(tp => tpByBooking.set(tp.bookingid, tp));
            const tripMap = new Map(trips.map(t => [t.tripsid, t]));
            const routeMap = new Map(routes.map(r => [r.routeid, r]));
            const scheduleByTrip = new Map();
            schedules.forEach(s => {
                if (!scheduleByTrip.has(s.tripsid)) {
                    scheduleByTrip.set(s.tripsid, s);
                }
            });

            const paymentByBooking = new Map();
            payments.forEach(p => {
                const prev = paymentByBooking.get(p.bookingid) || 0;
                paymentByBooking.set(p.bookingid, prev + Number(p.amount || 0));
            });

            bookings = rawBookings
                .map(b => {
                    const tp = tpByBooking.get(b.bookingid);
                    const trip = tripMap.get(b.tripsid);
                    const sched = scheduleByTrip.get(b.tripsid);
                    const route = trip ? routeMap.get(trip.routeid) : null;

                    const rawDate =
                        b.bookingdate ||
                        (sched && sched.scheduledate) ||
                        (trip && trip.departuretime);
                    const rawTime =
                        (sched && sched.departuretime) ||
                        (trip && trip.departuretime) ||
                        "";

                    const fare = paymentByBooking.has(b.bookingid)
                        ? paymentByBooking.get(b.bookingid)
                        : route && route.distance != null
                          ? Math.round(Number(route.distance) * 20) *
                            Number(b.seatsbooked || 1)
                          : undefined;

                    return {
                        bookingid: b.bookingid,
                        trip_passid: tp ? tp.trip_passid : b.trip_passid,
                        reference: `BK-${b.bookingid}`,
                        routeName: route ? route.routename : "",
                        pickup: route ? route.startloc : "Not provided",
                        destination: route
                            ? route.endloc
                            : `Trip #${b.tripsid}`,
                        date: rawDate,
                        departure: api.formatTime(rawTime),
                        seats: b.seatsbooked,
                        totalFare: fare,
                        status: (tp && tp.status) || "Confirmed"
                    };
                })
                .sort((a, b) => b.bookingid - a.bookingid);

            renderBookings();
        } catch (error) {
            console.error("Could not load bookings:", error);
            bookings = [];
            renderBookings();
            showMessage(
                error.message || "Could not load booking records from backend.",
                "error"
            );
        }
    }

    function renderBookings() {
        tableBody.replaceChildren();

        const query = searchInput.value.trim().toLowerCase();
        const selectedStatus = statusFilter.value;

        const filteredBookings = bookings.filter(booking => {
            const searchableText = [
                booking.reference,
                booking.routeName,
                booking.pickup,
                booking.destination,
                booking.date,
                booking.departure,
                booking.status
            ]
                .join(" ")
                .toLowerCase();

            const matchesSearch = searchableText.includes(query);

            const matchesStatus =
                selectedStatus === "All" ||
                String(booking.status || "").toLowerCase() ===
                    selectedStatus.toLowerCase();

            return matchesSearch && matchesStatus;
        });

        emptyMessage.hidden = filteredBookings.length !== 0;

        filteredBookings.forEach(booking => {
            const row = document.createElement("tr");

            row.append(
                createCell(booking.reference),
                createCell(
                    booking.routeName ||
                        `${booking.pickup} → ${booking.destination}`
                ),
                createCell(booking.pickup),
                createCell(booking.destination),
                createCell(api.formatDate(booking.date)),
                createCell(booking.departure),
                createCell(booking.seats),
                createCell(
                    booking.totalFare !== undefined
                        ? "Rs. " +
                              Number(booking.totalFare).toLocaleString("en-PK")
                        : "Not provided"
                )
            );

            const statusCell = document.createElement("td");
            const statusBadge = document.createElement("span");
            const currentStatus = booking.status || "Pending";

            statusBadge.className =
                "admin-booking-status " + currentStatus.toLowerCase();
            statusBadge.textContent = currentStatus;

            statusCell.appendChild(statusBadge);
            row.appendChild(statusCell);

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
                updateBookingStatus(booking, statusSelect.value, updateButton);
            });

            const cancelButton = document.createElement("button");
            cancelButton.type = "button";
            cancelButton.className = "admin-delete-button";
            cancelButton.textContent = "Cancel";
            cancelButton.disabled =
                String(currentStatus).toLowerCase() === "cancelled";
            cancelButton.addEventListener("click", () => {
                cancelBooking(booking, cancelButton);
            });

            actionCell.append(statusSelect, updateButton, cancelButton);
            row.appendChild(actionCell);

            tableBody.appendChild(row);
        });
    }

    async function updateBookingStatus(booking, newStatus, button) {
        if (!booking.trip_passid) {
            showMessage(
                "Linked trip-passenger record was not found for this booking.",
                "error"
            );
            return;
        }

        const originalLabel = button.textContent;
        button.disabled = true;
        button.textContent = "Saving...";

        try {
            await api.updateResource("trip-passengers", booking.trip_passid, {
                status: newStatus
            });
            booking.status = newStatus;
            renderBookings();
            showMessage("Booking status updated successfully.", "success");
        } catch (error) {
            showMessage(
                error.message || "Unable to update booking status.",
                "error"
            );
            button.disabled = false;
            button.textContent = originalLabel;
        }
    }

    async function cancelBooking(booking, button) {
        if (!booking.trip_passid) {
            showMessage(
                "Linked trip-passenger record was not found for this booking.",
                "error"
            );
            return;
        }

        const confirmed = window.confirm(
            `Cancel booking ${booking.reference}?`
        );
        if (!confirmed) return;

        const originalLabel = button.textContent;
        button.disabled = true;
        button.textContent = "Cancelling...";

        try {
            await api.updateResource("trip-passengers", booking.trip_passid, {
                status: "Cancelled"
            });
            booking.status = "Cancelled";
            renderBookings();
            showMessage("Booking cancelled successfully.", "success");
        } catch (error) {
            showMessage(
                error.message || "Unable to cancel booking.",
                "error"
            );
            button.disabled = false;
            button.textContent = originalLabel;
        }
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
            const isOpen = adminNav.classList.toggle("open");
            menuToggle.setAttribute("aria-expanded", String(isOpen));
        });
    }

    await loadBookings();
});
