// =====================================
// CAMPUS SHUTTLE - ADMIN DASHBOARD
// Connected to Backend REST API
// =====================================

document.addEventListener("DOMContentLoaded", async function () {
    const api = window.CampusShuttleAPI;

    if (!api) return;

    const user = await api.requireAuth(["admin", "dispatcher"]);
    if (!user) return;

    const menuButton = document.getElementById("admin-menu-toggle");
    const navigation = document.getElementById("admin-nav");

    if (menuButton && navigation) {
        menuButton.addEventListener("click", function () {
            const isOpen = navigation.classList.toggle("open");
            menuButton.setAttribute("aria-expanded", String(isOpen));
        });
    }

    function createStatusLabel(status) {
        const label = document.createElement("span");
        const safeStatus = String(status || "Unknown");
        const slug = safeStatus.toLowerCase().replaceAll(" ", "-");
        const normalizedClass =
            slug === "active" ? "admin-status-available" : `admin-status-${slug}`;
        label.className = `admin-status ${normalizedClass}`;
        label.textContent = safeStatus;
        return label;
    }

    function updateStatistics(counts) {
        document.getElementById("admin-total-buses").textContent =
            counts.buses;
        document.getElementById("admin-total-drivers").textContent =
            counts.drivers;
        document.getElementById("admin-total-routes").textContent =
            counts.routes;
        document.getElementById("admin-total-bookings").textContent =
            counts.bookings;
    }

    function renderFleet(vehicles) {
        const table = document.getElementById("admin-fleet-table");
        const emptyMessage = document.getElementById("admin-fleet-empty");

        table.replaceChildren();
        emptyMessage.hidden = vehicles.length !== 0;

        vehicles.forEach(function (bus) {
            const row = document.createElement("tr");

            const idCell = document.createElement("td");
            idCell.textContent = `BUS-${bus.vehicleid}`;

            const registrationCell = document.createElement("td");
            registrationCell.textContent = bus.regno;

            const capacityCell = document.createElement("td");
            capacityCell.textContent = bus.capacity + " seats";

            const statusCell = document.createElement("td");
            statusCell.appendChild(createStatusLabel(bus.status));

            row.append(idCell, registrationCell, capacityCell, statusCell);
            table.appendChild(row);
        });
    }

    function renderBookings(
        bookings,
        tripPassengers,
        trips,
        schedules,
        routes
    ) {
        const table = document.getElementById("admin-bookings-table");
        const emptyMessage = document.getElementById("admin-bookings-empty");

        table.replaceChildren();
        emptyMessage.hidden = bookings.length !== 0;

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

        const recentBookings = [...bookings]
            .sort((a, b) => b.bookingid - a.bookingid)
            .slice(0, 5);

        recentBookings.forEach(function (booking) {
            const tp = tpByBooking.get(booking.bookingid);
            const trip = tripMap.get(booking.tripsid);
            const sched = scheduleByTrip.get(booking.tripsid);
            const route = trip ? routeMap.get(trip.routeid) : null;

            const row = document.createElement("tr");

            const referenceCell = document.createElement("td");
            referenceCell.textContent = `BK-${booking.bookingid}`;

            const routeCell = document.createElement("td");
            routeCell.textContent = route
                ? `${route.startloc} → ${route.endloc}`
                : `Trip #${booking.tripsid}`;

            const dateCell = document.createElement("td");
            const rawDate =
                booking.bookingdate ||
                (sched && sched.scheduledate) ||
                (trip && trip.departuretime);
            dateCell.textContent = api.formatDate(rawDate);

            const statusCell = document.createElement("td");
            statusCell.appendChild(
                createStatusLabel((tp && tp.status) || "Confirmed")
            );

            row.append(referenceCell, routeCell, dateCell, statusCell);
            table.appendChild(row);
        });
    }

    function renderRoutes(routes) {
        const routeList = document.getElementById("admin-route-list");
        const emptyMessage = document.getElementById("admin-routes-empty");

        routeList.replaceChildren();
        emptyMessage.hidden = routes.length !== 0;

        routes.forEach(function (route) {
            const item = document.createElement("div");
            item.className = "admin-route-item";

            const information = document.createElement("div");

            const name = document.createElement("strong");
            name.textContent =
                route.routename || `${route.startloc} → ${route.endloc}`;

            const details = document.createElement("span");
            const distanceText =
                route.distance !== null && route.distance !== undefined
                    ? `${route.distance} km`
                    : "Distance N/A";
            details.textContent = `Route #${route.routeid} · ${distanceText}`;

            information.append(name, details);

            const status = createStatusLabel("Active");
            item.append(information, status);

            routeList.appendChild(item);
        });
    }

    try {
        const [
            vehiclesPage,
            driversPage,
            routesPage,
            bookingsPage,
            tripPassengers,
            trips,
            schedules
        ] = await Promise.all([
            api.listResource("vehicles", { page: 1, limit: 100 }),
            api.listResource("drivers", { page: 1, limit: 1 }),
            api.listResource("routes", { page: 1, limit: 100 }),
            api.listResource("bookings", { page: 1, limit: 100 }),
            api.listAllResources("trip-passengers"),
            api.listAllResources("trips"),
            api.listAllResources("schedules")
        ]);

        const vehicles = vehiclesPage.items || [];
        const routes = routesPage.items || [];
        const bookings = bookingsPage.items || [];

        updateStatistics({
            buses:
                (vehiclesPage.pagination && vehiclesPage.pagination.total) ??
                vehicles.length,
            drivers:
                (driversPage.pagination && driversPage.pagination.total) ?? 0,
            routes:
                (routesPage.pagination && routesPage.pagination.total) ??
                routes.length,
            bookings:
                (bookingsPage.pagination && bookingsPage.pagination.total) ??
                bookings.length
        });

        renderFleet(vehicles);
        renderBookings(bookings, tripPassengers, trips, schedules, routes);
        renderRoutes(routes);
    } catch (error) {
        console.error("Failed to load admin overview:", error);
        const demoNote = document.querySelector(".admin-demo-note");
        if (demoNote) {
            demoNote.textContent =
                error.message || "Unable to load dashboard data from backend.";
        }
    }
});
