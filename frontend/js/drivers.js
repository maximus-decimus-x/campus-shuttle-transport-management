// =====================================
// CAMPUS SHUTTLE - DRIVER MANAGEMENT
// Connected to Backend REST API (/resources/drivers)
// =====================================

document.addEventListener("DOMContentLoaded", async () => {
    const api = window.CampusShuttleAPI;

    if (!api) return;

    const user = await api.requireAuth(["admin", "dispatcher"]);
    if (!user) return;

    const driverForm = document.getElementById("driver-form");
    const originalIdInput = document.getElementById("original-driver-id");

    const idInput = document.getElementById("driver-id");
    const nameInput = document.getElementById("driver-name");
    const phoneInput = document.getElementById("driver-phone");
    const experienceInput = document.getElementById("driver-experience");
    const licenseInput = document.getElementById("driver-license");

    const formHeading = document.getElementById("driver-form-heading");
    const submitButton = document.getElementById("driver-submit-button");
    const cancelButton = document.getElementById("driver-cancel-edit");
    const formMessage = document.getElementById("driver-form-message");

    const searchInput = document.getElementById("driver-search");
    const tableBody = document.getElementById("driver-table-body");
    const emptyMessage = document.getElementById("driver-empty-message");

    const menuToggle = document.getElementById("admin-menu-toggle");
    const adminNav = document.getElementById("admin-nav");

    let drivers = [];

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

    async function loadDrivers() {
        try {
            drivers = await api.listAllResources("drivers");
            searchDrivers();
        } catch (error) {
            drivers = [];
            renderDrivers([]);
            showMessage(
                error.message || "Driver data could not be loaded from backend.",
                "error"
            );
        }
    }

    function renderDrivers(list = drivers) {
        tableBody.replaceChildren();
        emptyMessage.hidden = list.length !== 0;

        list.forEach(driver => {
            const row = document.createElement("tr");

            const expText =
                driver.experienceyears !== null &&
                driver.experienceyears !== undefined
                    ? `${driver.experienceyears} yrs`
                    : "Not specified";

            const values = [
                `DRV-${driver.driverid}`,
                driver.name,
                driver.phone || "Not provided",
                expText,
                driver.liscenceno || "Not provided"
            ];

            values.forEach(value => {
                const cell = document.createElement("td");
                cell.textContent = value;
                row.appendChild(cell);
            });

            const actionCell = document.createElement("td");
            actionCell.className = "admin-table-actions";

            const editButton = document.createElement("button");
            editButton.type = "button";
            editButton.className = "admin-edit-button";
            editButton.textContent = "Edit";
            editButton.addEventListener("click", () =>
                editDriver(driver.driverid)
            );

            const deleteButton = document.createElement("button");
            deleteButton.type = "button";
            deleteButton.className = "admin-delete-button";
            deleteButton.textContent = "Delete";
            deleteButton.addEventListener("click", () =>
                deleteDriver(driver.driverid)
            );

            actionCell.append(editButton, deleteButton);
            row.appendChild(actionCell);

            tableBody.appendChild(row);
        });
    }

    function editDriver(driverId) {
        const driver = drivers.find(item => item.driverid === driverId);

        if (!driver) {
            showMessage("Driver record was not found.", "error");
            return;
        }

        originalIdInput.value = String(driver.driverid);
        idInput.value = `DRV-${driver.driverid}`;
        nameInput.value = driver.name || "";
        phoneInput.value = driver.phone || "";
        if (experienceInput) {
            experienceInput.value =
                driver.experienceyears !== null &&
                driver.experienceyears !== undefined
                    ? driver.experienceyears
                    : "";
        }
        licenseInput.value = driver.liscenceno || "";

        formHeading.textContent = "Edit Driver";
        submitButton.textContent = "Save Changes";
        cancelButton.hidden = false;

        clearMessage();
        driverForm.scrollIntoView({ behavior: "smooth", block: "start" });
        nameInput.focus();
    }

    async function deleteDriver(driverId) {
        const driver = drivers.find(item => item.driverid === driverId);
        if (!driver) return;

        const confirmed = window.confirm(
            `Are you sure you want to delete ${driver.name}?`
        );
        if (!confirmed) return;

        try {
            await api.deleteResource("drivers", driverId);

            if (originalIdInput.value === String(driverId)) {
                resetForm();
            }

            await loadDrivers();
            showMessage("Driver deleted successfully.", "success");
        } catch (error) {
            showMessage(
                error.message || "Unable to delete driver record.",
                "error"
            );
        }
    }

    function searchDrivers() {
        const query = searchInput.value.trim().toLowerCase();

        const filteredDrivers = drivers.filter(driver => {
            return [
                driver.driverid,
                `DRV-${driver.driverid}`,
                driver.name,
                driver.phone,
                driver.liscenceno
            ].some(value =>
                String(value || "")
                    .toLowerCase()
                    .includes(query)
            );
        });

        renderDrivers(filteredDrivers);
    }

    driverForm.addEventListener("submit", async event => {
        event.preventDefault();
        clearMessage();

        const name = nameInput.value.trim();
        const phone = phoneInput.value.trim();
        const license = licenseInput.value.trim();
        const rawExp = experienceInput ? experienceInput.value.trim() : "";
        const experienceyears = rawExp === "" ? null : Number(rawExp);
        const originalId = originalIdInput.value;

        if (!name || !phone || !license) {
            showMessage("Please complete all required driver fields.", "error");
            return;
        }

        if (
            experienceyears !== null &&
            (!Number.isInteger(experienceyears) || experienceyears < 0)
        ) {
            showMessage(
                "Experience years must be a non-negative integer.",
                "error"
            );
            return;
        }

        const originalLabel = submitButton.textContent;
        submitButton.disabled = true;
        submitButton.textContent = originalId ? "Saving..." : "Adding...";

        try {
            const payload = {
                name: name,
                liscenceno: license,
                phone: phone,
                experienceyears: experienceyears
            };

            if (originalId) {
                await api.updateResource("drivers", originalId, payload);
                showMessage("Driver updated successfully.", "success");
            } else {
                await api.createResource("drivers", payload);
                showMessage("Driver added successfully.", "success");
            }

            resetForm(false);
            searchInput.value = "";
            await loadDrivers();
        } catch (error) {
            showMessage(
                error.message || "Unable to save driver record.",
                "error"
            );
        } finally {
            submitButton.disabled = false;
            if (originalIdInput.value === "") {
                submitButton.textContent = "Add Driver";
            } else {
                submitButton.textContent = originalLabel;
            }
        }
    });

    cancelButton.addEventListener("click", () => {
        resetForm();
    });

    searchInput.addEventListener("input", searchDrivers);

    if (menuToggle && adminNav) {
        menuToggle.addEventListener("click", () => {
            const isOpen = adminNav.classList.toggle("open");
            menuToggle.setAttribute("aria-expanded", String(isOpen));
        });
    }

    await loadDrivers();
});
