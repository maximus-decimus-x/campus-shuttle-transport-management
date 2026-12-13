// =====================================
// CAMPUS SHUTTLE - ADMIN DASHBOARD
// =====================================

document.addEventListener("DOMContentLoaded", function () {

    // ---------------------------------
    // STORAGE KEYS
    // ---------------------------------

    const KEYS = {
        buses: "campusShuttleBuses",
        drivers: "campusShuttleDrivers",
        routes: "campusShuttleRoutes",
        bookings: "campusShuttleBookings"
    };

    // ---------------------------------
    // SAMPLE DATA
    // ---------------------------------

    const sampleBuses = [
        {
            id: "BUS-01",
            registration: "LEA-1234",
            capacity: 30,
            status: "Available"
        },
        {
            id: "BUS-02",
            registration: "LEA-5678",
            capacity: 25,
            status: "Available"
        },
        {
            id: "BUS-03",
            registration: "LEA-9012",
            capacity: 35,
            status: "Maintenance"
        }
    ];

    const sampleDrivers = [
        {
            id: "DRV-01",
            name: "Ahmed Khan"
        },
        {
            id: "DRV-02",
            name: "Usman Malik"
        },
        {
            id: "DRV-03",
            name: "Bilal Ahmed"
        }
    ];

    const sampleRoutes = [
        {
            id: "ROUTE-01",
            name: "Main Campus → Gulberg",
            distance: "12 km",
            status: "Active"
        },
        {
            id: "ROUTE-02",
            name: "Main Campus → Johar Town",
            distance: "15 km",
            status: "Active"
        },
        {
            id: "ROUTE-03",
            name: "Main Campus → Model Town",
            distance: "10 km",
            status: "Active"
        }
    ];

    // ---------------------------------
    // STORAGE FUNCTIONS
    // ---------------------------------

    function loadData(key, defaultData) {

        try {

            const storedData = localStorage.getItem(key);

            if (storedData === null) {

                localStorage.setItem(
                    key,
                    JSON.stringify(defaultData)
                );

                return defaultData;
            }

            const parsedData = JSON.parse(storedData);

            return Array.isArray(parsedData)
                ? parsedData
                : defaultData;

        } catch (error) {

            console.error("Error loading " + key, error);

            return defaultData;
        }
    }

    const buses = loadData(KEYS.buses, sampleBuses);
    const drivers = loadData(KEYS.drivers, sampleDrivers);
    const routes = loadData(KEYS.routes, sampleRoutes);
    const bookings = loadData(KEYS.bookings, []);

    // ---------------------------------
    // SUMMARY CARDS
    // ---------------------------------

    function updateStatistics() {

        document.getElementById(
            "admin-total-buses"
        ).textContent = buses.length;

        document.getElementById(
            "admin-total-drivers"
        ).textContent = drivers.length;

        document.getElementById(
            "admin-total-routes"
        ).textContent = routes.filter(
            route => String(route.status).toLowerCase() === "active"
        ).length;

        document.getElementById(
            "admin-total-bookings"
        ).textContent = bookings.length;
    }

    // ---------------------------------
    // CREATE STATUS LABEL
    // ---------------------------------

    function createStatusLabel(status) {

        const label = document.createElement("span");

        const safeStatus = String(status || "Unknown");

        label.className =
            "admin-status admin-status-" +
            safeStatus.toLowerCase().replaceAll(" ", "-");

        label.textContent = safeStatus;

        return label;
    }

    // ---------------------------------
    // FLEET TABLE
    // ---------------------------------

    function renderFleet() {

        const table = document.getElementById(
            "admin-fleet-table"
        );

        const emptyMessage = document.getElementById(
            "admin-fleet-empty"
        );

        table.replaceChildren();

        emptyMessage.hidden = buses.length !== 0;

        buses.forEach(function (bus) {

            const row = document.createElement("tr");

            const idCell = document.createElement("td");
            idCell.textContent = bus.id;

            const registrationCell = document.createElement("td");
            registrationCell.textContent = bus.registration;

            const capacityCell = document.createElement("td");
            capacityCell.textContent = bus.capacity + " seats";

            const statusCell = document.createElement("td");
            statusCell.appendChild(
                createStatusLabel(bus.status)
            );

            row.append(
                idCell,
                registrationCell,
                capacityCell,
                statusCell
            );

            table.appendChild(row);

        });
    }

    // ---------------------------------
    // RECENT BOOKINGS
    // ---------------------------------

    function renderBookings() {

        const table = document.getElementById(
            "admin-bookings-table"
        );

        const emptyMessage = document.getElementById(
            "admin-bookings-empty"
        );

        table.replaceChildren();

        const recentBookings = [...bookings]
            .sort(function (a, b) {

                return String(b.date || "").localeCompare(
                    String(a.date || "")
                );

            })
            .slice(0, 5);

        emptyMessage.hidden = bookings.length !== 0;

        recentBookings.forEach(function (booking) {

            const row = document.createElement("tr");

            const referenceCell = document.createElement("td");
            referenceCell.textContent = booking.reference || "N/A";

            const routeCell = document.createElement("td");

            routeCell.textContent =
                `${booking.pickup || "Unknown"} → ${booking.destination || "Unknown"}`;

            const dateCell = document.createElement("td");

            if (booking.date) {

                const [year, month, day] = booking.date.split("-");

                dateCell.textContent = `${day}/${month}/${year}`;

            } else {

                dateCell.textContent = "N/A";
            }

            const statusCell = document.createElement("td");

            statusCell.appendChild(
                createStatusLabel(booking.status)
            );

            row.append(
                referenceCell,
                routeCell,
                dateCell,
                statusCell
            );

            table.appendChild(row);

        });
    }

    // ---------------------------------
    // ROUTE LIST
    // ---------------------------------

    function renderRoutes() {

        const routeList = document.getElementById(
            "admin-route-list"
        );

        const emptyMessage = document.getElementById(
            "admin-routes-empty"
        );

        routeList.replaceChildren();

        emptyMessage.hidden = routes.length !== 0;

        routes.forEach(function (route) {

            const item = document.createElement("div");

            item.className = "admin-route-item";

            const information = document.createElement("div");

            const name = document.createElement("strong");

            name.textContent = route.name;

            const details = document.createElement("span");

            details.textContent =
                `${route.id} · ${route.distance}`;

            information.append(name, details);

            const status = createStatusLabel(route.status);

            item.append(information, status);

            routeList.appendChild(item);

        });
    }

    // ---------------------------------
    // MOBILE NAVIGATION
    // ---------------------------------

    const menuButton = document.getElementById(
        "admin-menu-toggle"
    );

    const navigation = document.getElementById(
        "admin-nav"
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

    // ---------------------------------
    // INITIALIZE DASHBOARD
    // ---------------------------------

    updateStatistics();
    renderFleet();
    renderBookings();
    renderRoutes();

});