// =====================================
// CAMPUS SHUTTLE - DRIVER PORTAL
// Connected to Backend REST API
// =====================================

document.addEventListener("DOMContentLoaded", async function () {
    const api = window.CampusShuttleAPI;

    if (!api) return;

    const user = await api.requireAuth(["driver", "dispatcher", "admin"]);
    if (!user) return;

    const tripList = document.getElementById("driver-trip-list");
    const emptyMessage = document.getElementById("driver-empty");

    let trips = [];

    function updateSummary() {
        const activeTrips = trips.filter(
            trip => String(trip.status).toLowerCase() === "in progress"
        ).length;

        const completedTrips = trips.filter(
            trip => String(trip.status).toLowerCase() === "completed"
        ).length;

        document.getElementById("driver-total-trips").textContent =
            trips.length;
        document.getElementById("driver-active-trips").textContent =
            activeTrips;
        document.getElementById("driver-completed-trips").textContent =
            completedTrips;
    }

    function createPassengerPanel(trip) {
        const panel = document.createElement("div");
        panel.className = "driver-passenger-panel";
        panel.hidden = true;

        const heading = document.createElement("h4");
        heading.textContent = `Passengers for ${trip.route}`;

        const list = document.createElement("div");
        list.className = "driver-passenger-list";

        if (!trip.passengers || trip.passengers.length === 0) {
            const empty = document.createElement("p");
            empty.textContent =
                trip.passengerNote || "No passengers assigned.";
            list.appendChild(empty);
        } else {
            trip.passengers.forEach(function (passenger) {
                const passengerItem = document.createElement("div");
                passengerItem.className = "driver-passenger";

                const information = document.createElement("div");

                const name = document.createElement("strong");
                name.textContent = passenger.name;

                const reference = document.createElement("span");
                reference.textContent =
                    "Booking: " + passenger.reference + " · " + passenger.status;

                information.append(name, reference);

                const seats = document.createElement("strong");
                seats.textContent =
                    passenger.seats +
                    (passenger.seats === 1 ? " seat" : " seats");

                passengerItem.append(information, seats);
                list.appendChild(passengerItem);
            });
        }

        panel.append(heading, list);
        return panel;
    }

    function createTripCard(trip) {
        const card = document.createElement("article");
        card.className = "driver-trip-card";

        const header = document.createElement("div");
        header.className = "driver-trip-header";

        const heading = document.createElement("div");

        const route = document.createElement("h3");
        route.textContent = trip.route;

        const routeNumber = document.createElement("p");
        routeNumber.textContent = `${trip.routeName} · Trip #${trip.tripsid}`;

        heading.append(route, routeNumber);

        const status = document.createElement("span");
        status.className =
            "driver-status driver-status-" +
            String(trip.status).toLowerCase().replaceAll(" ", "-");
        status.textContent = trip.status;

        header.append(heading, status);

        const details = document.createElement("div");
        details.className = "driver-trip-details";

        const totalSeats = trip.passengers.reduce(
            (total, passenger) => total + Number(passenger.seats || 0),
            0
        );

        const detailItems = [
            ["Travel date", api.formatDate(trip.date)],
            ["Departure", api.formatTime(trip.departure)],
            ["Vehicle", trip.vehicle],
            ["Passengers", totalSeats]
        ];

        detailItems.forEach(function (item) {
            const detail = document.createElement("div");

            const label = document.createElement("span");
            label.textContent = item[0];

            const value = document.createElement("strong");
            value.textContent =
                item[0] === "Passengers"
                    ? `${item[1]} assigned`
                    : item[1];

            detail.append(label, value);
            details.appendChild(detail);
        });

        const actions = document.createElement("div");
        actions.className = "driver-trip-actions";

        const passengerButton = document.createElement("button");
        passengerButton.type = "button";
        passengerButton.className = "driver-action-button";
        passengerButton.textContent = "View passengers";

        const passengerPanel = createPassengerPanel(trip);

        passengerButton.addEventListener("click", function () {
            passengerPanel.hidden = !passengerPanel.hidden;
            passengerButton.textContent = passengerPanel.hidden
                ? "View passengers"
                : "Hide passengers";
        });

        const statusButton = document.createElement("button");
        statusButton.type = "button";
        statusButton.className = "driver-action-button";

        const normalizedStatus = String(trip.status).toLowerCase();

        if (
            normalizedStatus === "scheduled" ||
            normalizedStatus === "assigned"
        ) {
            statusButton.textContent = "Start trip";
            statusButton.addEventListener("click", function () {
                updateTripStatus(trip, "In Progress", statusButton);
            });
        } else if (normalizedStatus === "in progress") {
            statusButton.textContent = "Complete trip";
            statusButton.addEventListener("click", function () {
                updateTripStatus(trip, "Completed", statusButton);
            });
        } else {
            statusButton.textContent = "Trip completed";
            statusButton.disabled = true;
        }

        actions.append(passengerButton, statusButton);
        card.append(header, details, actions, passengerPanel);

        return card;
    }

    async function updateTripStatus(trip, newStatus, button) {
        if (!trip.assignmentid) {
            alert(
                "No driver assignment record exists for this trip to update."
            );
            return;
        }

        const originalText = button.textContent;
        button.disabled = true;
        button.textContent = "Updating...";

        try {
            await api.updateResource(
                "driver-assignments",
                trip.assignmentid,
                { status: newStatus }
            );
            trip.status = newStatus;
            renderTrips();
        } catch (error) {
            alert(error.message || "Unable to update trip status.");
            button.disabled = false;
            button.textContent = originalText;
        }
    }

    function renderTrips() {
        tripList.replaceChildren();

        if (trips.length === 0) {
            emptyMessage.hidden = false;
        } else {
            emptyMessage.hidden = true;
            trips.forEach(function (trip) {
                tripList.appendChild(createTripCard(trip));
            });
        }

        updateSummary();
    }

    // Mobile navigation
    const menuButton = document.getElementById("driver-menu-toggle");
    const navigation = document.getElementById("driver-nav");

    if (menuButton && navigation) {
        menuButton.addEventListener("click", function () {
            const isOpen = navigation.classList.toggle("open");
            menuButton.setAttribute("aria-expanded", String(isOpen));
        });
    }

    // Load real trips and assignments from backend
    try {
        const [
            assignments,
            drivers,
            rawTrips,
            schedules,
            routes,
            vehicles,
            tripPassengers,
            passengers,
            bookings
        ] = await Promise.all([
            api.listAllResources("driver-assignments"),
            api.listAllResources("drivers"),
            api.listAllResources("trips"),
            api.listAllResources("schedules"),
            api.listAllResources("routes"),
            api.listAllResources("vehicles"),
            api.listAllResources("trip-passengers"),
            api.listAllResources("passengers"),
            api.listAllResources("bookings").catch(() => [])
        ]);

        const fullName = `${user.firstname} ${user.lastname}`
            .trim()
            .toLowerCase();
        const matchedDriver = drivers.find(
            d =>
                d.phone === user.phone ||
                String(d.name || "").trim().toLowerCase() === fullName
        );

        const tripMap = new Map(rawTrips.map(t => [t.tripsid, t]));
        const routeMap = new Map(routes.map(r => [r.routeid, r]));
        const vehicleMap = new Map(vehicles.map(v => [v.vehicleid, v]));
        const passengerMap = new Map(passengers.map(p => [p.passengerid, p]));
        const bookingMap = new Map(bookings.map(b => [b.bookingid, b]));
        const scheduleByTrip = new Map();
        schedules.forEach(s => {
            if (!scheduleByTrip.has(s.tripsid)) {
                scheduleByTrip.set(s.tripsid, s);
            }
        });

        let relevantAssignments = matchedDriver
            ? assignments.filter(a => a.driverid === matchedDriver.driverid)
            : assignments;

        // Fallback: if no driver-assignments exist yet, show trips directly linked to driverid
        if (relevantAssignments.length === 0 && rawTrips.length > 0) {
            const driverTrips = matchedDriver
                ? rawTrips.filter(t => t.driverid === matchedDriver.driverid)
                : rawTrips;

            relevantAssignments = driverTrips.map(t => ({
                assignmentid: null,
                driverid: t.driverid,
                tripsid: t.tripsid,
                assigneddate: api.extractDateOnly(t.departuretime),
                status: "Scheduled"
            }));
        }

        const userRole = String(user.role || "").toLowerCase();
        const canReadAllBookings =
            userRole === "admin" || userRole === "dispatcher";

        trips = relevantAssignments.map(assignment => {
            const trip = tripMap.get(assignment.tripsid);
            const route = trip ? routeMap.get(trip.routeid) : null;
            const vehicle = trip ? vehicleMap.get(trip.vehicleid) : null;
            const sched = scheduleByTrip.get(assignment.tripsid);

            const matchingPassengers = tripPassengers
                .filter(tp => {
                    const booking = bookingMap.get(tp.bookingid);
                    return booking && booking.tripsid === assignment.tripsid;
                })
                .map(tp => {
                    const booking = bookingMap.get(tp.bookingid);
                    const pass = passengerMap.get(tp.passengerid);
                    return {
                        name: pass
                            ? pass.name
                            : `Passenger #${tp.passengerid}`,
                        reference: `BK-${tp.bookingid}`,
                        seats: booking ? booking.seatsbooked : 1,
                        status: tp.status
                    };
                });

            return {
                assignmentid: assignment.assignmentid,
                tripsid: assignment.tripsid,
                route: route
                    ? `${route.startloc} → ${route.endloc}`
                    : `Trip #${assignment.tripsid}`,
                routeName: route ? route.routename : "Campus Shuttle",
                date:
                    (sched && sched.scheduledate) ||
                    assignment.assigneddate ||
                    (trip && trip.departuretime) ||
                    "",
                departure:
                    (sched && sched.departuretime) ||
                    (trip && trip.departuretime) ||
                    "",
                vehicle: vehicle
                    ? `${vehicle.regno} (${vehicle.vehicletype})`
                    : trip
                      ? `Vehicle #${trip.vehicleid}`
                      : "--",
                passengers: matchingPassengers,
                passengerNote:
                    !canReadAllBookings && matchingPassengers.length === 0
                        ? "Passenger booking details require dispatcher/admin permissions on the current backend."
                        : "No passengers assigned.",
                status: assignment.status || "Scheduled"
            };
        });

        renderTrips();
    } catch (error) {
        emptyMessage.hidden = false;
        emptyMessage.textContent =
            error.message || "Unable to load assigned trips from backend.";
        updateSummary();
    }
});
