// =====================================
// CAMPUS SHUTTLE BOOKING SYSTEM
// Connected to Backend REST API
// =====================================

document.addEventListener("DOMContentLoaded", async function () {
    const api = window.CampusShuttleAPI;

    if (!api) return;

    const user = await api.requireAuth(["student"]);
    if (!user) return;

    const bookingForm = document.getElementById("booking-form");
    const pickupInput = document.getElementById("pickup");
    const destinationInput = document.getElementById("destination");
    const dateInput = document.getElementById("travel-date");
    const departureInput = document.getElementById("departure");
    const seatsInput = document.getElementById("seats");
    const submitButton = bookingForm.querySelector('button[type="submit"]');

    const message = document.getElementById("booking-message");
    const confirmation = document.getElementById("booking-confirmation");

    let routes = [];
    let trips = [];
    let schedules = [];
    let vehicles = [];
    let matchedPassenger = null;

    function showError(text) {
        message.textContent = text;
        message.className = "booking-message error";
    }

    function showSuccess(text) {
        message.textContent = text;
        message.className = "booking-message success";
    }

    function clearMessage() {
        message.textContent = "";
        message.className = "booking-message";
    }

    function setMinimumDate() {
        const today = new Date();
        const year = today.getFullYear();
        const month = String(today.getMonth() + 1).padStart(2, "0");
        const day = String(today.getDate()).padStart(2, "0");
        dateInput.min = `${year}-${month}-${day}`;
    }

    function getScheduleForTrip(tripsid) {
        return schedules.find(s => s.tripsid === tripsid) || null;
    }

    function getMatchingRoutes(pickup, destination) {
        return routes.filter(
            r =>
                (!pickup || r.startloc === pickup) &&
                (!destination || r.endloc === destination)
        );
    }

    function estimateFarePerSeat(route) {
        if (!route || route.distance === null || route.distance === undefined) {
            return 0;
        }
        return Math.max(0, Math.round(Number(route.distance) * 20));
    }

    function populatePickups() {
        const pickups = Array.from(
            new Set(routes.map(r => r.startloc).filter(Boolean))
        ).sort();

        pickupInput.replaceChildren();
        const placeholder = document.createElement("option");
        placeholder.value = "";
        placeholder.textContent =
            pickups.length > 0
                ? "Select pickup location"
                : "No pickup locations available";
        pickupInput.appendChild(placeholder);

        pickups.forEach(loc => {
            const opt = document.createElement("option");
            opt.value = loc;
            opt.textContent = loc;
            pickupInput.appendChild(opt);
        });
    }

    function populateDestinations() {
        const selectedPickup = pickupInput.value;
        const previousDest = destinationInput.value;

        const matchingRoutes = selectedPickup
            ? routes.filter(r => r.startloc === selectedPickup)
            : routes;

        const destinations = Array.from(
            new Set(matchingRoutes.map(r => r.endloc).filter(Boolean))
        ).sort();

        destinationInput.replaceChildren();
        const placeholder = document.createElement("option");
        placeholder.value = "";
        placeholder.textContent =
            destinations.length > 0
                ? "Select destination"
                : "No destinations available";
        destinationInput.appendChild(placeholder);

        destinations.forEach(loc => {
            const opt = document.createElement("option");
            opt.value = loc;
            opt.textContent = loc;
            destinationInput.appendChild(opt);
        });

        if (destinations.includes(previousDest)) {
            destinationInput.value = previousDest;
        }
    }

    function populateTripOptions() {
        const pickup = pickupInput.value;
        const destination = destinationInput.value;
        const selectedDate = dateInput.value;

        departureInput.replaceChildren();

        if (!pickup || !destination) {
            const opt = document.createElement("option");
            opt.value = "";
            opt.textContent = "Select pickup and destination first";
            departureInput.appendChild(opt);
            return;
        }

        if (!selectedDate) {
            const opt = document.createElement("option");
            opt.value = "";
            opt.textContent = "Select a travel date first";
            departureInput.appendChild(opt);
            return;
        }

        const routeIds = new Set(
            getMatchingRoutes(pickup, destination).map(r => r.routeid)
        );
        const vehicleMap = new Map(vehicles.map(v => [v.vehicleid, v]));

        const routeTrips = trips.filter(t => routeIds.has(t.routeid));

        if (routeTrips.length === 0) {
            const opt = document.createElement("option");
            opt.value = "";
            opt.textContent = "No scheduled trips for this route";
            departureInput.appendChild(opt);
            return;
        }

        const placeholder = document.createElement("option");
        placeholder.value = "";
        placeholder.textContent = "Select departure";
        departureInput.appendChild(placeholder);

        const dateText = api.formatDate(selectedDate);

        routeTrips.forEach(t => {
            const sched = getScheduleForTrip(t.tripsid);
            const vehicle = vehicleMap.get(t.vehicleid);
            const timeText = api.formatTime(
                (sched && sched.departuretime) || t.departuretime
            );
            const vehicleText = vehicle ? ` (${vehicle.regno})` : "";

            const opt = document.createElement("option");
            opt.value = String(t.tripsid);
            opt.dataset.date = selectedDate;
            opt.dataset.time = timeText;
            opt.textContent = `${timeText} · ${dateText}${vehicleText}`;
            departureInput.appendChild(opt);
        });
    }

    function updateSummary() {
        const pickup = pickupInput.value;
        const destination = destinationInput.value;
        const selectedOption =
            departureInput.options[departureInput.selectedIndex];
        const date =
            dateInput.value ||
            (selectedOption && selectedOption.dataset.date) ||
            "";
        const departureText =
            (selectedOption &&
                selectedOption.value &&
                (selectedOption.dataset.time || selectedOption.textContent)) ||
            "Not selected";
        const seats = Number(seatsInput.value) || 1;

        const matchingRoute =
            pickup && destination
                ? getMatchingRoutes(pickup, destination)[0]
                : null;
        const fare = estimateFarePerSeat(matchingRoute);

        document.getElementById("summary-route").textContent =
            pickup && destination
                ? `${pickup} → ${destination}`
                : "Choose a pickup and destination";

        document.getElementById("summary-date").textContent = date
            ? api.formatDate(date)
            : "Not selected";

        document.getElementById("summary-time").textContent = departureText;
        document.getElementById("summary-seats").textContent = seats;
        document.getElementById("summary-unit-fare").textContent =
            "Rs. " + fare.toLocaleString("en-PK");
        document.getElementById("summary-total").textContent =
            "Rs. " + (fare * seats).toLocaleString("en-PK");
    }

    function displayConfirmation(details) {
        document.getElementById("confirmation-reference").textContent =
            details.reference;
        document.getElementById("confirmation-route").textContent =
            `${details.pickup} → ${details.destination}`;
        document.getElementById("confirmation-date").textContent =
            api.formatDate(details.date);
        document.getElementById("confirmation-time").textContent =
            details.departure;
        document.getElementById("confirmation-seats").textContent =
            details.seats;
        document.getElementById("confirmation-fare").textContent =
            "Rs. " + details.totalFare.toLocaleString("en-PK");

        confirmation.style.display = "block";
        confirmation.scrollIntoView({ behavior: "smooth", block: "nearest" });
    }

    pickupInput.addEventListener("change", function () {
        clearMessage();
        populateDestinations();
        populateTripOptions();
        updateSummary();
    });

    destinationInput.addEventListener("change", function () {
        clearMessage();
        populateTripOptions();
        updateSummary();
    });

    dateInput.addEventListener("change", function () {
        clearMessage();
        populateTripOptions();
        updateSummary();
    });

    departureInput.addEventListener("change", function () {
        clearMessage();
        const selectedOption =
            departureInput.options[departureInput.selectedIndex];
        if (selectedOption && selectedOption.dataset.date) {
            if (dateInput.min && selectedOption.dataset.date < dateInput.min) {
                dateInput.min = "";
            }
            dateInput.value = selectedOption.dataset.date;
        }
        updateSummary();
    });

    seatsInput.addEventListener("change", function () {
        clearMessage();
        updateSummary();
    });

    bookingForm.addEventListener("submit", async function (event) {
        event.preventDefault();
        clearMessage();

        if (!bookingForm.reportValidity()) return;

        const pickup = pickupInput.value;
        const destination = destinationInput.value;
        const tripsid = Number(departureInput.value);
        const seats = Number(seatsInput.value);

        if (pickup === destination) {
            showError("Pickup and destination cannot be the same.");
            return;
        }

        if (!tripsid) {
            showError("Please select an available scheduled trip.");
            return;
        }

        const selectedOption =
            departureInput.options[departureInput.selectedIndex];
        const effectiveDate =
            dateInput.value ||
            (selectedOption && selectedOption.dataset.date) ||
            "";

        if (dateInput.value && selectedOption && !selectedOption.dataset.date) {
            const today = new Date();
            today.setHours(0, 0, 0, 0);
            if (new Date(dateInput.value + "T00:00:00") < today) {
                showError("Please select today or a future date.");
                return;
            }
        }

        if (!matchedPassenger) {
            showError(
                "No passenger profile is linked to your account yet. Please ask the transport administrator to register your student/passenger record."
            );
            return;
        }

        const matchingRoute = getMatchingRoutes(pickup, destination)[0];
        const farePerSeat = estimateFarePerSeat(matchingRoute);
        const totalFare = farePerSeat * seats;

        const originalLabel = submitButton.textContent;
        submitButton.disabled = true;
        submitButton.textContent = "Confirming booking...";

        try {
            const created = await api.createResource("bookings", {
                seatsbooked: seats,
                tripsid: tripsid,
                passengerid: matchedPassenger.passengerid,
                status: "Confirmed",
                traveldate: effectiveDate || undefined
            });

            displayConfirmation({
                reference: `BK-${created.bookingid}`,
                pickup: pickup,
                destination: destination,
                date: effectiveDate || created.bookingdate,
                departure:
                    (selectedOption && selectedOption.dataset.time) || "--",
                seats: created.seatsbooked || seats,
                totalFare: totalFare
            });

            showSuccess("Your booking has been confirmed and saved.");
            bookingForm.reset();
            seatsInput.value = "1";
            populateDestinations();
            populateTripOptions();
            updateSummary();
        } catch (error) {
            showError(error.message || "Unable to create booking.");
        } finally {
            submitButton.disabled = false;
            submitButton.textContent = originalLabel;
        }
    });

    setMinimumDate();
    updateSummary();

    try {
        const [
            loadedRoutes,
            loadedTrips,
            loadedSchedules,
            loadedVehicles,
            loadedStudents,
            loadedPassengers
        ] = await Promise.all([
            api.listAllResources("routes"),
            api.listAllResources("trips"),
            api.listAllResources("schedules"),
            api.listAllResources("vehicles"),
            api.listAllResources("students"),
            api.listAllResources("passengers")
        ]);

        routes = loadedRoutes;
        trips = loadedTrips;
        schedules = loadedSchedules;
        vehicles = loadedVehicles;

        const fullName = `${user.firstname} ${user.lastname}`
            .trim()
            .toLowerCase();
        const userEmail = String(user.email || "").trim().toLowerCase();

        matchedPassenger =
            loadedPassengers.find(
                p =>
                    (p.email && p.email.toLowerCase() === userEmail) ||
                    p.contact === user.phone ||
                    String(p.name || "").trim().toLowerCase() === fullName
            ) || null;

        if (!matchedPassenger) {
            const matchedStudent = loadedStudents.find(
                s =>
                    s.phone === user.phone ||
                    String(s.name || "").trim().toLowerCase() === fullName
            );
            if (matchedStudent) {
                matchedPassenger =
                    loadedPassengers.find(
                        p => p.studentid === matchedStudent.studentid
                    ) || null;
            }
        }

        populatePickups();
        populateDestinations();
        populateTripOptions();
        updateSummary();

        if (!matchedPassenger) {
            showError(
                "Note: No passenger record matches your account yet. Contact an administrator before confirming a booking."
            );
        }
    } catch (error) {
        showError(
            error.message || "Unable to load routes and schedules from backend."
        );
    }
});
