// =====================================
// CAMPUS SHUTTLE - DRIVER PORTAL
// Demonstration data and local storage
// =====================================

document.addEventListener("DOMContentLoaded", function () {

    const STORAGE_KEY = "campusShuttleDriverTrips";

    const tripList = document.getElementById("driver-trip-list");
    const emptyMessage = document.getElementById("driver-empty");

    // ---------------------------------
    // SAMPLE DRIVER ASSIGNMENTS
    // ---------------------------------

    const sampleTrips = [
        {
            id: "TRIP-001",
            route: "Main Campus → Gulberg",
            routeNumber: "Route 01",
            date: "2026-12-14",
            departure: "07:30 AM",
            vehicle: "BUS-01",
            passengers: [
                {
                    name: "Ahmed Khan",
                    reference: "CS-10010001",
                    seats: 1
                },
                {
                    name: "Sara Ali",
                    reference: "CS-10010002",
                    seats: 1
                },
                {
                    name: "Usman Malik",
                    reference: "CS-10010003",
                    seats: 2
                }
            ],
            status: "Scheduled"
        },

        {
            id: "TRIP-002",
            route: "Main Campus → Johar Town",
            routeNumber: "Route 02",
            date: "2026-12-14",
            departure: "09:00 AM",
            vehicle: "BUS-02",
            passengers: [
                {
                    name: "Ayesha Ahmed",
                    reference: "CS-10010004",
                    seats: 1
                },
                {
                    name: "Hassan Raza",
                    reference: "CS-10010005",
                    seats: 1
                }
            ],
            status: "Scheduled"
        },

        {
            id: "TRIP-003",
            route: "Main Campus → Model Town",
            routeNumber: "Route 03",
            date: "2026-12-15",
            departure: "12:30 PM",
            vehicle: "BUS-03",
            passengers: [
                {
                    name: "Fatima Noor",
                    reference: "CS-10010006",
                    seats: 1
                },
                {
                    name: "Bilal Ahmed",
                    reference: "CS-10010007",
                    seats: 1
                }
            ],
            status: "Scheduled"
        }
    ];

    // ---------------------------------
    // LOAD AND SAVE TRIPS
    // ---------------------------------

    function getTrips() {

        try {

            const savedTrips = localStorage.getItem(STORAGE_KEY);

            if (savedTrips === null) {

                localStorage.setItem(
                    STORAGE_KEY,
                    JSON.stringify(sampleTrips)
                );

                return sampleTrips;
            }

            const parsedTrips = JSON.parse(savedTrips);

            return Array.isArray(parsedTrips)
                ? parsedTrips
                : sampleTrips;

        } catch (error) {

            console.error("Unable to load driver trips:", error);

            return sampleTrips;
        }
    }

    let trips = getTrips();

    function saveTrips() {

        try {

            localStorage.setItem(
                STORAGE_KEY,
                JSON.stringify(trips)
            );

        } catch (error) {

            console.error("Unable to save driver trips:", error);
        }
    }

    // ---------------------------------
    // FORMAT DATE
    // ---------------------------------

    function formatDate(date) {

        if (!date) return "--";

        const [year, month, day] = date.split("-");

        return `${day}/${month}/${year}`;
    }

    // ---------------------------------
    // UPDATE SUMMARY CARDS
    // ---------------------------------

    function updateSummary() {

        const activeTrips = trips.filter(
            trip => trip.status === "In Progress"
        ).length;

        const completedTrips = trips.filter(
            trip => trip.status === "Completed"
        ).length;

        document.getElementById(
            "driver-total-trips"
        ).textContent = trips.length;

        document.getElementById(
            "driver-active-trips"
        ).textContent = activeTrips;

        document.getElementById(
            "driver-completed-trips"
        ).textContent = completedTrips;
    }

    // ---------------------------------
    // CREATE PASSENGER LIST
    // ---------------------------------

    function createPassengerPanel(trip) {

        const panel = document.createElement("div");

        panel.className = "driver-passenger-panel";
        panel.hidden = true;

        const heading = document.createElement("h4");

        heading.textContent =
            `Passengers for ${trip.route}`;

        const list = document.createElement("div");

        list.className = "driver-passenger-list";

        if (!trip.passengers || trip.passengers.length === 0) {

            const empty = document.createElement("p");

            empty.textContent = "No passengers assigned.";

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
                    "Booking: " + passenger.reference;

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

    // ---------------------------------
    // CREATE TRIP CARD
    // ---------------------------------

    function createTripCard(trip) {

        const card = document.createElement("article");

        card.className = "driver-trip-card";

        const header = document.createElement("div");

        header.className = "driver-trip-header";

        const heading = document.createElement("div");

        const route = document.createElement("h3");

        route.textContent = trip.route;

        const routeNumber = document.createElement("p");

        routeNumber.textContent =
            `${trip.routeNumber} · ${trip.id}`;

        heading.append(route, routeNumber);

        const status = document.createElement("span");

        status.className =
            "driver-status driver-status-" +
            trip.status.toLowerCase().replaceAll(" ", "-");

        status.textContent = trip.status;

        header.append(heading, status);

        // Trip details

        const details = document.createElement("div");

        details.className = "driver-trip-details";

        const detailItems = [
            ["Travel date", formatDate(trip.date)],
            ["Departure", trip.departure],
            ["Vehicle", trip.vehicle],
            ["Passengers", trip.passengers.reduce(
                (total, passenger) => total + Number(passenger.seats),
                0
            )]
        ];

        detailItems.forEach(function (item) {

            const detail = document.createElement("div");

            const label = document.createElement("span");

            label.textContent = item[0];

            const value = document.createElement("strong");

            value.textContent =
                item[1] === "Passengers"
                    ? item[1] + " assigned"
                    : item[1];

            detail.append(label, value);

            details.appendChild(detail);

        });

        // Action buttons

        const actions = document.createElement("div");

        actions.className = "driver-trip-actions";

        const passengerButton = document.createElement("button");

        passengerButton.type = "button";

        passengerButton.className = "driver-action-button";

        passengerButton.textContent = "View passengers";

        const passengerPanel = createPassengerPanel(trip);

        passengerButton.addEventListener("click", function () {

            passengerPanel.hidden = !passengerPanel.hidden;

            passengerButton.textContent =
                passengerPanel.hidden
                    ? "View passengers"
                    : "Hide passengers";

        });

        const statusButton = document.createElement("button");

        statusButton.type = "button";

        statusButton.className = "driver-action-button";

        if (trip.status === "Scheduled") {

            statusButton.textContent = "Start trip";

            statusButton.addEventListener("click", function () {

                updateTripStatus(trip.id, "In Progress");

            });

        } else if (trip.status === "In Progress") {

            statusButton.textContent = "Complete trip";

            statusButton.addEventListener("click", function () {

                updateTripStatus(trip.id, "Completed");

            });

        } else {

            statusButton.textContent = "Trip completed";

            statusButton.disabled = true;

        }

        actions.append(passengerButton, statusButton);

        card.append(
            header,
            details,
            actions,
            passengerPanel
        );

        return card;
    }

    // ---------------------------------
    // UPDATE TRIP STATUS
    // ---------------------------------

    function updateTripStatus(tripId, newStatus) {

        const trip = trips.find(
            item => item.id === tripId
        );

        if (!trip) return;

        trip.status = newStatus;

        saveTrips();

        renderTrips();
    }

    // ---------------------------------
    // DISPLAY TRIPS
    // ---------------------------------

    function renderTrips() {

        tripList.replaceChildren();

        if (trips.length === 0) {

            emptyMessage.hidden = false;

        } else {

            emptyMessage.hidden = true;

            trips.forEach(function (trip) {

                tripList.appendChild(
                    createTripCard(trip)
                );

            });

        }

        updateSummary();
    }

    // ---------------------------------
    // MOBILE NAVIGATION
    // ---------------------------------

    const menuButton = document.getElementById(
        "driver-menu-toggle"
    );

    const navigation = document.getElementById(
        "driver-nav"
    );

    if (menuButton && navigation) {

        menuButton.addEventListener("click", function () {

            const isOpen = navigation.classList.toggle("open");

            menuButton.setAttribute(
                "aria-expanded",
                String(isOpen)
            );

        });

    }

    // Initial display

    renderTrips();

});