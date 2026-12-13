
document.addEventListener("DOMContentLoaded", () => {

    const STORAGE_KEY = "campusShuttleRoutes";

    const routeForm = document.getElementById("route-form");

    const originalIdInput = document.getElementById("original-route-id");

    const idInput = document.getElementById("route-id");
    const nameInput = document.getElementById("route-name");
    const startInput = document.getElementById("route-start");
    const destinationInput = document.getElementById("route-destination");
    const distanceInput = document.getElementById("route-distance");
    const statusInput = document.getElementById("route-status");

    const formHeading = document.getElementById("route-form-heading");
    const submitButton = document.getElementById("route-submit-button");
    const cancelButton = document.getElementById("route-cancel-edit");
    const formMessage = document.getElementById("route-form-message");

    const searchInput = document.getElementById("route-search");
    const tableBody = document.getElementById("route-table-body");
    const emptyMessage = document.getElementById("route-empty-message");

    const menuToggle = document.getElementById("admin-menu-toggle");
    const adminNav = document.getElementById("admin-nav");

    const sampleRoutes = [
        {
            id: "ROUTE-01",
            name: "Main Campus - Gulberg",
            start: "Main Campus",
            destination: "Gulberg",
            distance: 12,
            status: "Active"
        },
        {
            id: "ROUTE-02",
            name: "Main Campus - Johar Town",
            start: "Main Campus",
            destination: "Johar Town",
            distance: 15,
            status: "Active"
        },
        {
            id: "ROUTE-03",
            name: "Main Campus - Model Town",
            start: "Main Campus",
            destination: "Model Town",
            distance: 10,
            status: "Active"
        }
    ];

    let routes = [];

    function showMessage(message, type) {
        formMessage.textContent = message;
        formMessage.className = "admin-form-message " + type;
    }

    function clearMessage() {
        formMessage.textContent = "";
        formMessage.className = "admin-form-message";
    }

    function loadRoutes() {
        try {
            const savedRoutes = localStorage.getItem(STORAGE_KEY);

            if (savedRoutes === null) {
                routes = sampleRoutes.map(route => ({ ...route }));
                saveRoutes();
                return;
            }

            const parsedRoutes = JSON.parse(savedRoutes);

            if (!Array.isArray(parsedRoutes)) {
                throw new Error("Stored routes are not an array.");
            }

            routes = parsedRoutes;

        } catch (error) {
            console.error("Could not load routes:", error);
            routes = [];
            showMessage("Could not load route records. Check browser storage.", "error");
        }
    }

    function saveRoutes() {
        try {
            localStorage.setItem(STORAGE_KEY, JSON.stringify(routes));
            return true;
        } catch (error) {
            console.error("Could not save routes:", error);
            showMessage("Could not save changes. Browser storage may be unavailable.", "error");
            return false;
        }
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

    function renderRoutes(list = routes) {
        tableBody.replaceChildren();

        emptyMessage.hidden = list.length !== 0;

        list.forEach(route => {

            const row = document.createElement("tr");

            const values = [
                route.id,
                route.name,
                route.start,
                route.destination,
                `${route.distance} km`
            ];

            values.forEach(value => {
                const cell = document.createElement("td");
                cell.textContent = value ?? "Not provided";
                row.appendChild(cell);
            });

            const statusCell = document.createElement("td");

            const status = document.createElement("span");
            const isActive = (route.status || "Active") === "Active";

            status.className = "admin-route-status " +
                (isActive ? "active" : "inactive");

            status.textContent = route.status || "Active";

            statusCell.appendChild(status);
            row.appendChild(statusCell);

            const actionCell = document.createElement("td");
            actionCell.className = "admin-table-actions";

            const editButton = document.createElement("button");
            editButton.type = "button";
            editButton.className = "admin-edit-button";
            editButton.textContent = "Edit";

            editButton.addEventListener("click", () => {
                editRoute(route.id);
            });

            const deleteButton = document.createElement("button");
            deleteButton.type = "button";
            deleteButton.className = "admin-delete-button";
            deleteButton.textContent = "Delete";

            deleteButton.addEventListener("click", () => {
                deleteRoute(route.id);
            });

            actionCell.append(editButton, deleteButton);
            row.appendChild(actionCell);

            tableBody.appendChild(row);
        });
    }

    function editRoute(routeId) {
        const route = routes.find(item => item.id === routeId);

        if (!route) {
            showMessage("Route record was not found.", "error");
            return;
        }

        originalIdInput.value = route.id;

        idInput.value = route.id;
        nameInput.value = route.name || "";
        startInput.value = route.start || "";
        destinationInput.value = route.destination || "";
        distanceInput.value = route.distance ?? "";
        statusInput.value = route.status || "Active";

        formHeading.textContent = "Edit Route";
        submitButton.textContent = "Save Changes";
        cancelButton.hidden = false;

        clearMessage();

        routeForm.scrollIntoView({
            behavior: "smooth",
            block: "start"
        });
    }

    function deleteRoute(routeId) {
        const route = routes.find(item => item.id === routeId);

        if (!route) {
            return;
        }

        const confirmed = window.confirm(
            `Are you sure you want to delete ${route.name}?`
        );

        if (!confirmed) {
            return;
        }

        const previousRoutes = [...routes];

        routes = routes.filter(item => item.id !== routeId);

        if (!saveRoutes()) {
            routes = previousRoutes;
            return;
        }

        if (originalIdInput.value === routeId) {
            resetForm();
        }

        renderRoutes();
        showMessage("Route deleted successfully.", "success");
    }

    function searchRoutes() {
        const query = searchInput.value.trim().toLowerCase();

        const filteredRoutes = routes.filter(route => {

            const searchableValues = [
                route.id,
                route.name,
                route.start,
                route.destination,
                route.status
            ];

            return searchableValues.some(value =>
                String(value || "").toLowerCase().includes(query)
            );
        });

        renderRoutes(filteredRoutes);
    }

    routeForm.addEventListener("submit", event => {

        event.preventDefault();
        clearMessage();

        const id = idInput.value.trim();
        const name = nameInput.value.trim();
        const start = startInput.value.trim();
        const destination = destinationInput.value.trim();
        const distance = Number(distanceInput.value);
        const status = statusInput.value;

        const originalId = originalIdInput.value;

        if (!id || !name || !start || !destination) {
            showMessage("Please complete all route fields.", "error");
            return;
        }

        if (!Number.isFinite(distance) || distance <= 0) {
            showMessage("Distance must be greater than zero.", "error");
            return;
        }

        if (start.toLowerCase() === destination.toLowerCase()) {
            showMessage("Starting point and destination cannot be the same.", "error");
            return;
        }

        const duplicateId = routes.some(route =>
            route.id.toLowerCase() === id.toLowerCase() &&
            route.id !== originalId
        );

        if (duplicateId) {
            showMessage("A route with this ID already exists.", "error");
            return;
        }

        const updatedRoute = {
            id,
            name,
            start,
            destination,
            distance,
            status
        };

        const previousRoutes = routes.map(route => ({ ...route }));

        if (originalId) {

            const routeIndex = routes.findIndex(
                route => route.id === originalId
            );

            if (routeIndex === -1) {
                showMessage("Route record could not be found.", "error");
                return;
            }

            routes[routeIndex] = {
                ...routes[routeIndex],
                ...updatedRoute
            };

        } else {
            routes.push(updatedRoute);
        }

        if (!saveRoutes()) {
            routes = previousRoutes;
            return;
        }

        resetForm(false);
        searchInput.value = "";
        renderRoutes();

        showMessage(
            originalId
                ? "Route updated successfully."
                : "Route added successfully.",
            "success"
        );
    });

    cancelButton.addEventListener("click", () => {
        resetForm();
    });

    searchInput.addEventListener("input", searchRoutes);

    if (menuToggle && adminNav) {
        menuToggle.addEventListener("click", () => {
            adminNav.classList.toggle("active");
        });
    }

    loadRoutes();
    renderRoutes();

});
