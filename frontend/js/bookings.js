// =====================================
// MY BOOKINGS
// Connected to Backend REST API
// =====================================

document.addEventListener("DOMContentLoaded", async function () {
    const api = window.CampusShuttleAPI;

    if (!api) return;

    const user = await api.requireAuth(["student"]);
    if (!user) return;

    const bookingsList = document.getElementById("bookings-list");
    const searchInput = document.getElementById("booking-search");
    const filterInput = document.getElementById("booking-filter");
    const emptyMessage = document.getElementById("bookings-empty");
    const bookingCount = document.getElementById("booking-count");

    let bookings = [];

    function createBookingCard(booking) {
        const card = document.createElement("article");
        card.className = "booking-history-card";

        const heading = document.createElement("div");
        heading.className = "booking-history-heading";

        const route = document.createElement("h3");
        route.textContent = `${booking.pickup} → ${booking.destination}`;

        const status = document.createElement("span");
        const statusSlug = String(booking.status || "Confirmed")
            .toLowerCase()
            .replace(/\s+/g, "-");
        status.className = `booking-status status-${statusSlug}`;
        status.textContent = booking.status;

        heading.append(route, status);

        const reference = document.createElement("p");
        reference.className = "booking-reference";
        reference.textContent = "Reference: " + booking.reference;

        const details = document.createElement("div");
        details.className = "booking-history-details";

        const fareLabel =
            booking.totalFare !== null && booking.totalFare !== undefined
                ? "Rs. " + Number(booking.totalFare).toLocaleString("en-PK")
                : "--";

        const detailItems = [
            ["Travel date", api.formatDate(booking.date)],
            ["Departure", booking.departure],
            ["Seats", booking.seats],
            ["Total fare", fareLabel]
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
        const searchTerm = searchInput.value.trim().toLowerCase();
        const selectedStatus = filterInput.value.toLowerCase();

        const filteredBookings = bookings.filter(function (booking) {
            const searchableText = [
                booking.reference,
                booking.routeName,
                booking.pickup,
                booking.destination,
                booking.departure
            ]
                .join(" ")
                .toLowerCase();

            const matchesSearch = searchableText.includes(searchTerm);
            const matchesStatus =
                selectedStatus === "all" ||
                String(booking.status || "").toLowerCase() === selectedStatus;

            return matchesSearch && matchesStatus;
        });

        bookingsList.replaceChildren();

        filteredBookings.forEach(function (booking) {
            bookingsList.appendChild(createBookingCard(booking));
        });

        bookingCount.textContent = `${filteredBookings.length} booking${
            filteredBookings.length === 1 ? "" : "s"
        }`;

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

    bookingCount.textContent = "Loading...";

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
                    b.bookingdate ||
                    "";

                const paid = paymentByBooking.has(b.bookingid)
                    ? paymentByBooking.get(b.bookingid)
                    : route && route.distance != null
                      ? Math.round(Number(route.distance) * 20) *
                        Number(b.seatsbooked || 1)
                      : null;

                return {
                    bookingid: b.bookingid,
                    reference: `BK-${b.bookingid}`,
                    routeName: route ? route.routename : "",
                    pickup: route ? route.startloc : "Campus",
                    destination: route
                        ? route.endloc
                        : `Trip #${b.tripsid}`,
                    date: rawDate,
                    departure: api.formatTime(rawTime),
                    seats: b.seatsbooked,
                    totalFare: paid,
                    status: (tp && tp.status) || "Confirmed"
                };
            })
            .sort((a, b) => b.bookingid - a.bookingid);

        renderBookings();
    } catch (error) {
        bookingCount.textContent = "0 bookings";
        emptyMessage.style.display = "block";
        emptyMessage.textContent =
            error.message || "Unable to load your bookings from the server.";
    }
});
