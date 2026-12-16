// =====================================
// CAMPUS SHUTTLE - BUS MANAGEMENT
// Connected to Backend REST API (/resources/vehicles)
// =====================================

document.addEventListener("DOMContentLoaded", async function () {
    const api = window.CampusShuttleAPI;

    if (!api) return;

    const user = await api.requireAuth(["admin", "dispatcher"]);
    if (!user) return;

    const busForm = document.getElementById("bus-form");
    const busIdInput = document.getElementById("bus-id");
    const registrationInput = document.getElementById("bus-registration");
    const typeInput = document.getElementById("bus-type");
    const capacityInput = document.getElementById("bus-capacity");
    const statusInput = document.getElementById("bus-status");

    const originalIdInput = document.getElementById("original-bus-id");

    const formHeading = document.getElementById("bus-form-heading");
    const submitButton = document.getElementById("bus-submit-button");
    const cancelButton = document.getElementById("bus-cancel-edit");
    const messageElement = document.getElementById("bus-form-message");

    const tableBody = document.getElementById("bus-table-body");
    const emptyMessage = document.getElementById("bus-empty-message");
    const searchInput = document.getElementById("bus-search");

    let buses = [];

    function showMessage(message, type) {
        messageElement.textContent = message;
        messageElement.className = "admin-form-message " + type;
    }

    function clearMessage() {
        messageElement.textContent = "";
        messageElement.className = "admin-form-message";
    }

    function createStatusLabel(status) {
        const label = document.createElement("span");
        const slug = String(status || "Unknown")
            .toLowerCase()
            .replaceAll(" ", "-");
        const normalizedClass =
            slug === "active" ? "admin-status-available" : `admin-status-${slug}`;
        label.className = `admin-status ${normalizedClass}`;
        label.textContent = status;
        return label;
    }

    async function loadBuses() {
        try {
            buses = await api.listAllResources("vehicles");
            renderBuses();
        } catch (error) {
            buses = [];
            renderBuses();
            showMessage(
                error.message || "Unable to load vehicles from backend.",
                "error"
            );
        }
    }

    function renderBuses() {
        tableBody.replaceChildren();

        const searchTerm = searchInput.value.trim().toLowerCase();

        const filteredBuses = buses.filter(function (bus) {
            return (
                String(bus.vehicleid).toLowerCase().includes(searchTerm) ||
                String(bus.regno || "").toLowerCase().includes(searchTerm) ||
                String(bus.vehicletype || "")
                    .toLowerCase()
                    .includes(searchTerm)
            );
        });

        emptyMessage.hidden = filteredBuses.length !== 0;

        filteredBuses.forEach(function (bus) {
            const row = document.createElement("tr");

            const idCell = document.createElement("td");
            idCell.textContent = `BUS-${bus.vehicleid}`;

            const registrationCell = document.createElement("td");
            registrationCell.textContent = `${bus.regno} (${bus.vehicletype})`;

            const capacityCell = document.createElement("td");
            capacityCell.textContent = bus.capacity + " seats";

            const statusCell = document.createElement("td");
            statusCell.appendChild(createStatusLabel(bus.status));

            const actionsCell = document.createElement("td");
            const actions = document.createElement("div");
            actions.className = "admin-table-actions";

            const editButton = document.createElement("button");
            editButton.type = "button";
            editButton.className = "admin-edit-button";
            editButton.textContent = "Edit";
            editButton.addEventListener("click", function () {
                editBus(bus.vehicleid);
            });

            const deleteButton = document.createElement("button");
            deleteButton.type = "button";
            deleteButton.className = "admin-delete-button";
            deleteButton.textContent = "Delete";
            deleteButton.addEventListener("click", function () {
                deleteBus(bus.vehicleid);
            });

            actions.append(editButton, deleteButton);
            actionsCell.appendChild(actions);

            row.append(
                idCell,
                registrationCell,
                capacityCell,
                statusCell,
                actionsCell
            );

            tableBody.appendChild(row);
        });
    }

    busForm.addEventListener("submit", async function (event) {
        event.preventDefault();
        clearMessage();

        const registration = registrationInput.value.trim().toUpperCase();
        const vehicletype = typeInput ? typeInput.value.trim() : "Bus";
        const capacity = Number(capacityInput.value);
        const status = statusInput.value;
        const originalId = originalIdInput.value;

        if (
            !registration ||
            !vehicletype ||
            !Number.isInteger(capacity) ||
            capacity < 1 ||
            capacity > 100
        ) {
            showMessage(
                "Enter valid vehicle details and a capacity between 1 and 100.",
                "error"
            );
            return;
        }

        const originalLabel = submitButton.textContent;
        submitButton.disabled = true;
        submitButton.textContent = originalId ? "Saving..." : "Adding...";

        try {
            const payload = {
                regno: registration,
                vehicletype: vehicletype,
                capacity: capacity,
                status: status
            };

            if (originalId) {
                await api.updateResource("vehicles", originalId, payload);
                showMessage("Vehicle information updated successfully.", "success");
            } else {
                await api.createResource("vehicles", payload);
                showMessage("New vehicle added successfully.", "success");
            }

            resetForm(false);
            await loadBuses();
        } catch (error) {
            showMessage(
                error.message || "Unable to save vehicle record.",
                "error"
            );
        } finally {
            submitButton.disabled = false;
            if (originalIdInput.value === "") {
                submitButton.textContent = "Add bus";
            } else {
                submitButton.textContent = originalLabel;
            }
        }
    });

    function editBus(vehicleId) {
        const bus = buses.find(item => item.vehicleid === vehicleId);
        if (!bus) return;

        busIdInput.value = `BUS-${bus.vehicleid}`;
        registrationInput.value = bus.regno;
        if (typeInput) typeInput.value = bus.vehicletype || "Bus";
        capacityInput.value = bus.capacity;
        statusInput.value = bus.status;

        originalIdInput.value = String(bus.vehicleid);

        formHeading.textContent = "Edit bus";
        submitButton.textContent = "Save changes";
        cancelButton.hidden = false;

        clearMessage();
        busForm.scrollIntoView({ behavior: "smooth", block: "start" });
        registrationInput.focus();
    }

    async function deleteBus(vehicleId) {
        const bus = buses.find(item => item.vehicleid === vehicleId);
        if (!bus) return;

        const confirmed = window.confirm(
            `Are you sure you want to delete ${bus.regno}?`
        );
        if (!confirmed) return;

        try {
            await api.deleteResource("vehicles", vehicleId);

            if (originalIdInput.value === String(vehicleId)) {
                resetForm();
            }

            await loadBuses();
            showMessage("Vehicle deleted successfully.", "success");
        } catch (error) {
            showMessage(
                error.message || "Unable to delete vehicle record.",
                "error"
            );
        }
    }

    function resetForm(clearMessageToo = true) {
        busForm.reset();
        if (typeInput && !typeInput.value) typeInput.value = "Bus";
        originalIdInput.value = "";
        formHeading.textContent = "Add a bus";
        submitButton.textContent = "Add bus";
        cancelButton.hidden = true;

        if (clearMessageToo) {
            clearMessage();
        }
    }

    cancelButton.addEventListener("click", function () {
        resetForm();
    });

    searchInput.addEventListener("input", renderBuses);

    const menuButton = document.getElementById("admin-menu-toggle");
    const navigation = document.getElementById("admin-nav");

    if (menuButton && navigation) {
        menuButton.addEventListener("click", function () {
            const isOpen = navigation.classList.toggle("open");
            menuButton.setAttribute("aria-expanded", String(isOpen));
        });
    }

    await loadBuses();
});
