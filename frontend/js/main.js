
// =====================================
// MOBILE NAVIGATION
// =====================================

const menuToggle = document.getElementById("menu-toggle");
const navLinks = document.getElementById("nav-links");

if (menuToggle && navLinks) {

    menuToggle.addEventListener("click", function () {

        const isOpen = navLinks.classList.toggle("show");

        menuToggle.setAttribute("aria-expanded", isOpen);

    });


    // Close navigation after selecting a link

    document.querySelectorAll(".nav-links a").forEach(function (link) {

        link.addEventListener("click", function () {

            navLinks.classList.remove("show");

            menuToggle.setAttribute("aria-expanded", "false");

        });

    });

}


// =====================================
// AUTOMATIC FOOTER YEAR
// =====================================

const year = document.getElementById("year");

if (year) {
    year.textContent = new Date().getFullYear();
}

// =====================================
// LANDING PAGE AUTH & ROUTES SYNC
// =====================================

document.addEventListener("DOMContentLoaded", async function () {
    const api = window.CampusShuttleAPI;
    const loginLink = document.querySelector(".login-link");

    if (!api || !loginLink) return;

    if (!api.getAccessToken() && !api.getRefreshToken()) return;

    try {
        const user = await api.fetchMe();
        loginLink.textContent = "Dashboard";
        loginLink.href = api.getDashboardUrl(user.role);

        const routesBody = document.querySelector(".routes-table tbody");

        if (routesBody) {
            const [routes, trips, vehicles] = await Promise.all([
                api.listAllResources("routes"),
                api.listAllResources("trips"),
                api.listAllResources("vehicles")
            ]);

            if (routes.length > 0) {
                const vehicleMap = new Map(
                    vehicles.map(v => [v.vehicleid, v])
                );
                const tripByRoute = new Map();
                trips.forEach(t => {
                    if (!tripByRoute.has(t.routeid)) {
                        tripByRoute.set(t.routeid, t);
                    }
                });

                routesBody.replaceChildren();

                routes.forEach(route => {
                    const trip = tripByRoute.get(route.routeid);
                    const vehicle = trip ? vehicleMap.get(trip.vehicleid) : null;

                    const row = document.createElement("tr");

                    const routeCell = document.createElement("td");
                    const title = document.createElement("strong");
                    title.textContent =
                        route.routename || `${route.startloc} – ${route.endloc}`;
                    const sub = document.createElement("span");
                    sub.textContent = `${route.startloc} → ${route.endloc}`;
                    routeCell.append(title, sub);

                    const depCell = document.createElement("td");
                    depCell.textContent = trip
                        ? api.formatTime(trip.departuretime)
                        : "--";

                    const vehCell = document.createElement("td");
                    vehCell.textContent = vehicle ? vehicle.regno : "--";

                    const serviceCell = document.createElement("td");
                    serviceCell.textContent =
                        route.distance !== null && route.distance !== undefined
                            ? `${route.distance} km`
                            : "Scheduled";

                    row.append(routeCell, depCell, vehCell, serviceCell);
                    routesBody.appendChild(row);
                });

                const demoNote = document.querySelector("#routes .demo-note");
                if (demoNote) {
                    demoNote.textContent =
                        "Live shuttle routes loaded from the university transport system.";
                }
            }
        }
    } catch (_error) {
        // Unauthenticated or unreachable; keep public landing page defaults.
    }
});
