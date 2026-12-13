// =====================================
// CAMPUS SHUTTLE BOOKING SYSTEM
// Frontend demonstration only
// =====================================

document.addEventListener("DOMContentLoaded", function () {

    const bookingForm = document.getElementById("booking-form");

    const pickupInput = document.getElementById("pickup");
    const destinationInput = document.getElementById("destination");
    const dateInput = document.getElementById("travel-date");
    const departureInput = document.getElementById("departure");
    const seatsInput = document.getElementById("seats");

    const message = document.getElementById("booking-message");
    const confirmation = document.getElementById("booking-confirmation");

    // Sample fare values for demonstration.
    const routeFares = {
        "Main Campus-Gulberg": 250,
        "Main Campus-Johar Town": 300,
        "Main Campus-Model Town": 200,
        "Gulberg-Johar Town": 250,
        "Gulberg-Model Town": 200,
        "Johar Town-Model Town": 250
    };

    // Get fare regardless of travel direction.
    function calculateFare(pickup, destination) {

        const forwardRoute = pickup + "-" + destination;
        const reverseRoute = destination + "-" + pickup;

        return routeFares[forwardRoute] ||
               routeFares[reverseRoute] ||
               0;
    }

    // Format date for display.
    function formatDate(date) {

        if (!date) {
            return "Not selected";
        }

        const parts = date.split("-");

        return `${parts[2]}/${parts[1]}/${parts[0]}`;
    }

    // Update the booking summary.
    function updateSummary() {

        const pickup = pickupInput.value;
        const destination = destinationInput.value;
        const date = dateInput.value;
        const departure = departureInput.value;
        const seats = Number(seatsInput.value);

        const fare = calculateFare(pickup, destination);
        const total = fare * seats;

        const routeElement = document.getElementById("summary-route");

        if (pickup && destination) {
            routeElement.textContent = pickup + " → " + destination;
        } else {
            routeElement.textContent = "Choose a pickup and destination";
        }

        document.getElementById("summary-date").textContent =
            formatDate(date);

        document.getElementById("summary-time").textContent =
            departure || "Not selected";

        document.getElementById("summary-seats").textContent =
            seats;

        document.getElementById("summary-unit-fare").textContent =
            "Rs. " + fare.toLocaleString("en-PK");

        document.getElementById("summary-total").textContent =
            "Rs. " + total.toLocaleString("en-PK");
    }

    // Set today's date as the minimum travel date.
    function setMinimumDate() {

        const today = new Date();

        const year = today.getFullYear();
        const month = String(today.getMonth() + 1).padStart(2, "0");
        const day = String(today.getDate()).padStart(2, "0");

        dateInput.min = `${year}-${month}-${day}`;
    }

    // Display an error message.
    function showError(text) {

        message.textContent = text;
        message.className = "booking-message error";
    }

    // Clear the message.
    function clearMessage() {

        message.textContent = "";
        message.className = "booking-message";
    }

    // Generate a temporary booking reference.
    function generateReference() {

        return "CS-" + Date.now().toString().slice(-8);
    }

    // Listen for changes in booking fields.
    [
        pickupInput,
        destinationInput,
        dateInput,
        departureInput,
        seatsInput
    ].forEach(function (field) {

        field.addEventListener("change", function () {

            clearMessage();
            updateSummary();

        });

    });

    // Handle booking form submission.
    bookingForm.addEventListener("submit", function (event) {

        event.preventDefault();

        clearMessage();

        // Check required fields.
        if (!bookingForm.reportValidity()) {
            return;
        }

        const pickup = pickupInput.value;
        const destination = destinationInput.value;
        const date = dateInput.value;
        const departure = departureInput.value;
        const seats = Number(seatsInput.value);

        // Pickup and destination cannot be the same.
        if (pickup === destination) {

            showError(
                "Pickup location and destination cannot be the same."
            );

            return;
        }

        // Check that the selected date is not in the past.
        const today = new Date();
        today.setHours(0, 0, 0, 0);

        const selectedDate = new Date(date + "T00:00:00");

        if (selectedDate < today) {

            showError("Please select today or a future date.");

            return;
        }

        // Calculate the fare.
        const farePerSeat = calculateFare(pickup, destination);

        if (farePerSeat === 0) {

            showError("This route is not available in the demo.");

            return;
        }

        const totalFare = farePerSeat * seats;

        // Generate a temporary booking reference.
        const reference = generateReference();

        // Display confirmation information.
        document.getElementById("confirmation-reference").textContent =
            reference;

        document.getElementById("confirmation-route").textContent =
            pickup + " → " + destination;

        document.getElementById("confirmation-date").textContent =
            formatDate(date);

        document.getElementById("confirmation-time").textContent =
            departure;

        document.getElementById("confirmation-seats").textContent =
            seats;

        document.getElementById("confirmation-fare").textContent =
            "Rs. " + totalFare.toLocaleString("en-PK");

        confirmation.style.display = "block";

        message.textContent =
            "Your demo booking has been created successfully.";

        message.className = "booking-message success";

        confirmation.scrollIntoView({
            behavior: "smooth",
            block: "nearest"
        });

    });

    // Initial setup.
    setMinimumDate();
    updateSummary();

});