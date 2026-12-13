// =====================================
// CAMPUS SHUTTLE - BUS MANAGEMENT
// CRUD OPERATIONS
// =====================================

document.addEventListener("DOMContentLoaded", function () {

    const STORAGE_KEY = "campusShuttleBuses";

    // ---------------------------------
    // HTML ELEMENTS
    // ---------------------------------

    const busForm = document.getElementById("bus-form");
    const busIdInput = document.getElementById("bus-id");
    const registrationInput = document.getElementById("bus-registration");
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

    // ---------------------------------
    // INITIAL SAMPLE DATA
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

    // ---------------------------------
    // LOAD DATA
    // ---------------------------------

    function loadBuses() {

        try {

            const savedData = localStorage.getItem(STORAGE_KEY);

            if (savedData === null) {

                localStorage.setItem(
                    STORAGE_KEY,
                    JSON.stringify(sampleBuses)
                );

                return sampleBuses;
            }

            const parsedData = JSON.parse(savedData);

            if (!Array.isArray(parsedData)) {
                throw new Error("Invalid bus data.");
            }

            return parsedData;

        } catch (error) {

            console.error("Unable to load bus records:", error);

            return [];
        }
    }

    let buses = loadBuses();

    // ---------------------------------
    // SAVE DATA
    // ---------------------------------

    function saveBuses() {

        try {

            localStorage.setItem(
                STORAGE_KEY,
                JSON.stringify(buses)
            );

            return true;

        } catch (error) {

            console.error("Unable to save bus records:", error);

            showMessage(
                "Unable to save changes. Browser storage may be full.",
                "error"
            );

            return false;
        }
    }

    // ---------------------------------
    // DISPLAY FORM MESSAGE
    // ---------------------------------

    function showMessage(message, type) {

        messageElement.textContent = message;

        messageElement.className =
            "admin-form-message " + type;
    }

    function clearMessage() {

        messageElement.textContent = "";
        messageElement.className = "admin-form-message";
    }

    // ---------------------------------
    // CREATE STATUS LABEL
    // ---------------------------------

    function createStatusLabel(status) {

        const label = document.createElement("span");

        label.className =
            "admin-status admin-status-" +
            String(status).toLowerCase().replaceAll(" ", "-");

        label.textContent = status;

        return label;
    }

    // ---------------------------------
    // DISPLAY BUS RECORDS
    // ---------------------------------

    function renderBuses() {

        tableBody.replaceChildren();

        const searchTerm = searchInput.value
            .trim()
            .toLowerCase();

        const filteredBuses = buses.filter(function (bus) {

            return (
                String(bus.id).toLowerCase().includes(searchTerm) ||
                String(bus.registration).toLowerCase().includes(searchTerm)
            );

        });

        emptyMessage.hidden = filteredBuses.length !== 0;

        filteredBuses.forEach(function (bus) {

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

            const actionsCell = document.createElement("td");

            const actions = document.createElement("div");
            actions.className = "admin-table-actions";

            const editButton = document.createElement("button");

            editButton.type = "button";
            editButton.className = "admin-edit-button";
            editButton.textContent = "Edit";

            editButton.addEventListener("click", function () {
                editBus(bus.id);
            });

            const deleteButton = document.createElement("button");

            deleteButton.type = "button";
            deleteButton.className = "admin-delete-button";
            deleteButton.textContent = "Delete";

            deleteButton.addEventListener("click", function () {
                deleteBus(bus.id);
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

    // ---------------------------------
    // CHECK DUPLICATE RECORDS
    // ---------------------------------

    function hasDuplicate(id, registration, originalId) {

        return buses.some(function (bus) {

            const sameId =
                String(bus.id).toLowerCase() === id.toLowerCase();

            const sameRegistration =
                String(bus.registration).toLowerCase() ===
                registration.toLowerCase();

            const isCurrentRecord =
                originalId &&
                String(bus.id).toLowerCase() ===
                originalId.toLowerCase();

            if (isCurrentRecord) {
                return false;
            }

            return sameId || sameRegistration;

        });
    }

    // ---------------------------------
    // ADD OR UPDATE BUS
    // ---------------------------------

    busForm.addEventListener("submit", function (event) {

        event.preventDefault();

        clearMessage();

        const id = busIdInput.value.trim().toUpperCase();

        const registration = registrationInput.value
            .trim()
            .toUpperCase();

        const capacity = Number(capacityInput.value);

        const status = statusInput.value;

        const originalId = originalIdInput.value;

        if (!id || !registration || !Number.isInteger(capacity) ||
            capacity < 1 || capacity > 100) {

            showMessage(
                "Enter valid bus details and a capacity between 1 and 100.",
                "error"
            );

            return;
        }

        if (hasDuplicate(id, registration, originalId)) {

            showMessage(
                "A bus with this ID or registration number already exists.",
                "error"
            );

            return;
        }

        if (originalId) {

            const busIndex = buses.findIndex(
                bus => String(bus.id).toLowerCase() ===
                    originalId.toLowerCase()
            );

            if (busIndex === -1) {

                showMessage(
                    "The bus record could not be found.",
                    "error"
                );

                return;
            }

            const oldId = buses[busIndex].id;

            buses[busIndex] = {
                id: id,
                registration: registration,
                capacity: capacity,
                status: status
            };

            // Keep the form's editing reference synchronized.
            originalIdInput.value = "";

            if (!saveBuses()) {
                buses[busIndex].id = oldId;
                return;
            }

            showMessage("Bus information updated successfully.", "success");

        } else {

            const newBus = {
                id: id,
                registration: registration,
                capacity: capacity,
                status: status
            };

            buses.push(newBus);

            if (!saveBuses()) {
                buses.pop();
                return;
            }

            showMessage("New bus added successfully.", "success");
        }

        resetForm(false);
        renderBuses();

    });

    // ---------------------------------
    // EDIT BUS
    // ---------------------------------

    function editBus(busId) {

        const bus = buses.find(
            item => String(item.id).toLowerCase() ===
                String(busId).toLowerCase()
        );

        if (!bus) return;

        busIdInput.value = bus.id;
        registrationInput.value = bus.registration;
        capacityInput.value = bus.capacity;
        statusInput.value = bus.status;

        originalIdInput.value = bus.id;

        formHeading.textContent = "Edit bus";
        submitButton.textContent = "Save changes";
        cancelButton.hidden = false;

        clearMessage();

        busForm.scrollIntoView({
            behavior: "smooth",
            block: "start"
        });

        busIdInput.focus();
    }

    // ---------------------------------
    // DELETE BUS
    // ---------------------------------

    function deleteBus(busId) {

        const bus = buses.find(
            item => String(item.id).toLowerCase() ===
                String(busId).toLowerCase()
        );

        if (!bus) return;

        const confirmed = window.confirm(
            `Are you sure you want to delete ${bus.id}?`
        );

        if (!confirmed) return;

        const previousBuses = [...buses];

        buses = buses.filter(
            item => String(item.id).toLowerCase() !==
                String(busId).toLowerCase()
        );

        if (!saveBuses()) {
            buses = previousBuses;
            return;
        }

        if (originalIdInput.value === bus.id) {
            resetForm();
        }

        renderBuses();
    }

    // ---------------------------------
    // RESET FORM
    // ---------------------------------

    function resetForm(clearMessageToo = true) {

        busForm.reset();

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

    // ---------------------------------
    // SEARCH BUSES
    // ---------------------------------

    searchInput.addEventListener("input", renderBuses);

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
    // INITIALIZE
    // ---------------------------------

    renderBuses();

});