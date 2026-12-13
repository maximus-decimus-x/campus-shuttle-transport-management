
document.addEventListener("DOMContentLoaded", () => {
    const STORAGE_KEY = "campusShuttleDrivers";

    const driverForm = document.getElementById("driver-form");
    const originalIdInput = document.getElementById("original-driver-id");

    const idInput = document.getElementById("driver-id");
    const nameInput = document.getElementById("driver-name");
    const phoneInput = document.getElementById("driver-phone");
    const emailInput = document.getElementById("driver-email");
    const licenseInput = document.getElementById("driver-license");
    const statusInput = document.getElementById("driver-status");

    const formHeading = document.getElementById("driver-form-heading");
    const submitButton = document.getElementById("driver-submit-button");
    const cancelButton = document.getElementById("driver-cancel-edit");
    const formMessage = document.getElementById("driver-form-message");

    const searchInput = document.getElementById("driver-search");
    const tableBody = document.getElementById("driver-table-body");
    const emptyMessage = document.getElementById("driver-empty-message");

    const menuToggle = document.getElementById("admin-menu-toggle");
    const adminNav = document.getElementById("admin-nav");

    const sampleDrivers = [
        { id: "DRV-01", name: "Ahmed Khan" },
        { id: "DRV-02", name: "Usman Malik" },
        { id: "DRV-03", name: "Bilal Ahmed" }
    ];

    let drivers = [];

    // Load existing records or create initial sample records.
    function loadDrivers() {
        try {
            const savedDrivers = localStorage.getItem(STORAGE_KEY);

            if (savedDrivers === null) {
                drivers = sampleDrivers.map(driver => ({ ...driver }));
                saveDrivers();
                return;
            }

            const parsedDrivers = JSON.parse(savedDrivers);

            if (!Array.isArray(parsedDrivers)) {
                throw new Error("Stored driver data is not an array.");
            }

            drivers = parsedDrivers;
        } catch (error) {
            console.error("Could not load drivers:", error);
            drivers = [];
            showMessage("Driver data could not be loaded. Check browser storage.", "error");
        }
    }

    function saveDrivers() {
        try {
            localStorage.setItem(STORAGE_KEY, JSON.stringify(drivers));
            return true;
        } catch (error) {
            console.error("Could not save drivers:", error);
            showMessage("Could not save changes. Browser storage may be unavailable.", "error");
            return false;
        }
    }

    function showMessage(message, type) {
        formMessage.textContent = message;
        formMessage.className = "admin-form-message " + type;
    }

    function clearMessage() {
        formMessage.textContent = "";
        formMessage.className = "admin-form-message";
    }

    function resetForm(clearStatus = true) {
        driverForm.reset();
        originalIdInput.value = "";

        formHeading.textContent = "Add New Driver";
        submitButton.textContent = "Add Driver";
        cancelButton.hidden = true;

        if (clearStatus) {
            clearMessage();
        }
    }

    function renderDrivers(list = drivers) {
        tableBody.replaceChildren();

        emptyMessage.hidden = list.length !== 0;

        list.forEach(driver => {
            const row = document.createElement("tr");

            const values = [
                driver.id,
                driver.name,
                driver.phone || "Not provided",
                driver.email || "Not provided",
                driver.license || "Not provided"
            ];

            values.forEach(value => {
                const cell = document.createElement("td");
                cell.textContent = value;
                row.appendChild(cell);
            });

            const statusCell = document.createElement("td");
            const status = document.createElement("span");
            const isActive = (driver.status || "Active") === "Active";

            status.className = "admin-driver-status " +
                (isActive ? "active" : "inactive");
            status.textContent = driver.status || "Active";

            statusCell.appendChild(status);
            row.appendChild(statusCell);

            const actionCell = document.createElement("td");
            actionCell.className = "admin-table-actions";

            const editButton = document.createElement("button");
            editButton.type = "button";
            editButton.className = "admin-edit-button";
            editButton.textContent = "Edit";
            editButton.addEventListener("click", () => editDriver(driver.id));

            const deleteButton = document.createElement("button");
            deleteButton.type = "button";
            deleteButton.className = "admin-delete-button";
            deleteButton.textContent = "Delete";
            deleteButton.addEventListener("click", () => deleteDriver(driver.id));

            actionCell.append(editButton, deleteButton);
            row.appendChild(actionCell);

            tableBody.appendChild(row);
        });
    }

    function editDriver(driverId) {
        const driver = drivers.find(item => item.id === driverId);

        if (!driver) {
            showMessage("Driver record was not found.", "error");
            return;
        }

        originalIdInput.value = driver.id;
        idInput.value = driver.id;
        nameInput.value = driver.name || "";
        phoneInput.value = driver.phone || "";
        emailInput.value = driver.email || "";
        licenseInput.value = driver.license || "";
        statusInput.value = driver.status || "Active";

        formHeading.textContent = "Edit Driver";
        submitButton.textContent = "Save Changes";
        cancelButton.hidden = false;

        clearMessage();
        driverForm.scrollIntoView({ behavior: "smooth", block: "start" });
    }

    function deleteDriver(driverId) {
        const driver = drivers.find(item => item.id === driverId);

        if (!driver) {
            return;
        }

        const confirmed = window.confirm(
            `Are you sure you want to delete ${driver.name}?`
        );

        if (!confirmed) {
            return;
        }

        const previousDrivers = [...drivers];
        drivers = drivers.filter(item => item.id !== driverId);

        if (!saveDrivers()) {
            drivers = previousDrivers;
            return;
        }

        if (originalIdInput.value === driverId) {
            resetForm();
        }

        renderDrivers();
        showMessage("Driver deleted successfully.", "success");
    }

    function searchDrivers() {
        const query = searchInput.value.trim().toLowerCase();

        const filteredDrivers = drivers.filter(driver => {
            return [
                driver.id,
                driver.name,
                driver.phone,
                driver.email,
                driver.license,
                driver.status
            ].some(value => String(value || "").toLowerCase().includes(query));
        });

        renderDrivers(filteredDrivers);
    }

    driverForm.addEventListener("submit", event => {
        event.preventDefault();
        clearMessage();

        const id = idInput.value.trim();
        const name = nameInput.value.trim();
        const phone = phoneInput.value.trim();
        const email = emailInput.value.trim();
        const license = licenseInput.value.trim();
        const status = statusInput.value;

        const originalId = originalIdInput.value;

        if (!id || !name || !phone || !email || !license) {
            showMessage("Please complete all driver fields.", "error");
            return;
        }

        const duplicateId = drivers.some(driver =>
            driver.id.toLowerCase() === id.toLowerCase() &&
            driver.id !== originalId
        );

        if (duplicateId) {
            showMessage("A driver with this ID already exists.", "error");
            return;
        }

        const duplicatePhone = drivers.some(driver =>
            (driver.phone || "").toLowerCase() === phone.toLowerCase() &&
            driver.id !== originalId
        );

        if (duplicatePhone) {
            showMessage("This phone number is already assigned to another driver.", "error");
            return;
        }

        const duplicateEmail = drivers.some(driver =>
            (driver.email || "").toLowerCase() === email.toLowerCase() &&
            driver.id !== originalId
        );

        if (duplicateEmail) {
            showMessage("This email address is already assigned to another driver.", "error");
            return;
        }

        const duplicateLicense = drivers.some(driver =>
            (driver.license || "").toLowerCase() === license.toLowerCase() &&
            driver.id !== originalId
        );

        if (duplicateLicense) {
            showMessage("This license number is already assigned to another driver.", "error");
            return;
        }

        const updatedDriver = {
            id,
            name,
            phone,
            email,
            license,
            status
        };

        const previousDrivers = drivers.map(driver => ({ ...driver }));

        if (originalId) {
            const driverIndex = drivers.findIndex(
                driver => driver.id === originalId
            );

            if (driverIndex === -1) {
                showMessage("Driver record could not be found.", "error");
                return;
            }

            // Preserve any additional properties on an existing record.
            drivers[driverIndex] = {
                ...drivers[driverIndex],
                ...updatedDriver
            };
        } else {
            drivers.push(updatedDriver);
        }

        if (!saveDrivers()) {
            drivers = previousDrivers;
            return;
        }

        resetForm(false);
        searchInput.value = "";
        renderDrivers();

        showMessage(
            originalId
                ? "Driver updated successfully."
                : "Driver added successfully.",
            "success"
        );
    });

    cancelButton.addEventListener("click", () => {
        resetForm();
    });

    searchInput.addEventListener("input", searchDrivers);

    if (menuToggle && adminNav) {
        menuToggle.addEventListener("click", () => {
            adminNav.classList.toggle("active");
        });
    }

    loadDrivers();
    renderDrivers();
});
