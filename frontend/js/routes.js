// =====================================
// CAMPUS SHUTTLE - ROUTE MANAGEMENT
// Connected to Backend REST API (/resources/routes)
// =====================================

document.addEventListener("DOMContentLoaded", async () => {
    const api = window.CampusShuttleAPI;

    if (!api) return;

    const user = await api.requireAuth(["admin", "dispatcher"]);
    if (!user) return;

    const routeForm = document.getElementById("route-form");
    const originalIdInput = document.getElementById("original-route-id");

    const idInput = document.getElementById("route-id");
    const nameInput = document.getElementById("route-name");
    const startInput = document.getElementById("route-start");
    const destinationInput = document.getElementById("route-destination");
    const distanceInput = document.getElementById("route-distance");

    const formHeading = document.getElementById("route-form-heading");
    const submitButton = document.getElementById("route-submit-button");
    const cancelButton = document.getElementById("route-cancel-edit");
    const formMessage = document.getElementById("route-form-message");

    const searchInput = document.getElementById("route-search");
    const tableBody = document.getElementById("route-table-body");
    const emptyMessage = document.getElementById("route-empty-message");

    const menuToggle = document.getElementById("admin-menu-toggle");
    const adminNav = document.getElementById("admin-nav");

    let routes = [];

    function showMessage(message, type) {
        formMessage.textContent = message;
        formMessage.className = "admin-form-message " + type;
    }

    function clearMessage() {
        formMessage.textContent = "";
        formMessage.className = "admin-form-message";
    }

    function resetForm(clearStatus = true) {
        routeForm.reset();
        originalIdInput.value = "";
        formHeading.textContent = "Add New Route";
        submitButton.textContent = "Add Route";
        cancelButton.hidden = true;

        if (clearStatus) {
            clearMessage();
        }
    }

    async function loadRoutes() {
        try {
            routes = await api.listAllResources("routes");
            searchRoutes();
        } catch (error) {
            routes = [];
            renderRoutes([]);
            showMessage(
                error.message || "Could not load route records from backend.",
                "error"
            );
        }
    }

    function renderRoutes(list = routes) {
        tableBody.replaceChildren();
        emptyMessage.hidden = list.length !== 0;

        list.forEach(route => {
            const row = document.createElement("tr");

            const distanceText =
                route.distance !== null && route.distance !== undefined
                    ? `${route.distance} km`
                    : "Not set";

            const values = [
                `ROUTE-${route.routeid}`,
                route.routename,
                route.startloc,
                route.endloc,
                distanceText
            ];

            values.forEach(value => {
                const cell = document.createElement("td");
                cell.textContent = value ?? "Not provided";
                row.appendChild(cell);
            });

            const statusCell = document.createElement("td");
            const status = document.createElement("span");
            status.className = "admin-route-status active";
            status.textContent = "Active";
            statusCell.appendChild(status);
            row.appendChild(statusCell);

            const actionCell = document.createElement("td");
            actionCell.className = "admin-table-actions";

            const editButton = document.createElement("button");
            editButton.type = "button";
            editButton.className = "admin-edit-button";
            editButton.textContent = "Edit";
            editButton.addEventListener("click", () =>
                editRoute(route.routeid)
            );

            const deleteButton = document.createElement("button");
            deleteButton.type = "button";
            deleteButton.className = "admin-delete-button";
            deleteButton.textContent = "Delete";
            deleteButton.addEventListener("click", () =>
                deleteRoute(route.routeid)
            );

            actionCell.append(editButton, deleteButton);
            row.appendChild(actionCell);

            tableBody.appendChild(row);
        });
    }

    function editRoute(routeId) {
        const route = routes.find(item => item.routeid === routeId);

        if (!route) {
            showMessage("Route record was not found.", "error");
            return;
        }

        originalIdInput.value = String(route.routeid);
        idInput.value = `ROUTE-${route.routeid}`;
        nameInput.value = route.routename || "";
        startInput.value = route.startloc || "";
        destinationInput.value = route.endloc || "";
        distanceInput.value = route.distance ?? "";

        formHeading.textContent = "Edit Route";
        submitButton.textContent = "Save Changes";
        cancelButton.hidden = false;

        clearMessage();
        routeForm.scrollIntoView({ behavior: "smooth", block: "start" });
        nameInput.focus();
    }

    async function deleteRoute(routeId) {
        const route = routes.find(item => item.routeid === routeId);
        if (!route) return;

        const confirmed = window.confirm(
            `Are you sure you want to delete ${route.routename}?`
        );
        if (!confirmed) return;

        try {
            await api.deleteResource("routes", routeId);

            if (originalIdInput.value === String(routeId)) {
                resetForm();
            }

            await loadRoutes();
            showMessage("Route deleted successfully.", "success");
        } catch (error) {
            showMessage(
                error.message || "Unable to delete route record.",
                "error"
            );
        }
    }

    function searchRoutes() {
        const query = searchInput.value.trim().toLowerCase();

        const filteredRoutes = routes.filter(route => {
            const searchableValues = [
                route.routeid,
                `ROUTE-${route.routeid}`,
                route.routename,
                route.startloc,
                route.endloc
            ];

            return searchableValues.some(value =>
                String(value || "")
                    .toLowerCase()
                    .includes(query)
            );
        });

        renderRoutes(filteredRoutes);
    }

    routeForm.addEventListener("submit", async event => {
        event.preventDefault();
        clearMessage();

        const name = nameInput.value.trim();
        const start = startInput.value.trim();
        const destination = destinationInput.value.trim();
        const rawDistance = distanceInput.value.trim();
        const distance = rawDistance === "" ? null : Number(rawDistance);
        const originalId = originalIdInput.value;

        if (!name || !start || !destination) {
            showMessage("Please complete all route fields.", "error");
            return;
        }

        if (distance !== null && (!Number.isFinite(distance) || distance < 0)) {
            showMessage("Distance must be a non-negative number.", "error");
            return;
        }

        if (start.toLowerCase() === destination.toLowerCase()) {
            showMessage(
                "Starting point and destination cannot be the same.",
                "error"
            );
            return;
        }

        const originalLabel = submitButton.textContent;
        submitButton.disabled = true;
        submitButton.textContent = originalId ? "Saving..." : "Adding...";

        try {
            const payload = {
                routename: name,
                startloc: start,
                endloc: destination,
                distance: distance
            };

            if (originalId) {
                await api.updateResource("routes", originalId, payload);
                showMessage("Route updated successfully.", "success");
            } else {
                await api.createResource("routes", payload);
                showMessage("Route added successfully.", "success");
            }

            resetForm(false);
            searchInput.value = "";
            await loadRoutes();
        } catch (error) {
            showMessage(
                error.message || "Unable to save route record.",
                "error"
            );
        } finally {
            submitButton.disabled = false;
            if (originalIdInput.value === "") {
                submitButton.textContent = "Add Route";
            } else {
                submitButton.textContent = originalLabel;
            }
        }
    });

    cancelButton.addEventListener("click", () => {
        resetForm();
    });

    searchInput.addEventListener("input", searchRoutes);

    if (menuToggle && adminNav) {
        menuToggle.addEventListener("click", () => {
            const isOpen = adminNav.classList.toggle("open");
            menuToggle.setAttribute("aria-expanded", String(isOpen));
        });
    }

    await loadRoutes();
});
