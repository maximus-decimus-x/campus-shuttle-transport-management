// =====================================
// CAMPUS SHUTTLE BOOKING SYSTEM
// Temporary localStorage implementation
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

    const STORAGE_KEY = "campusShuttleBookings";

    const routeFares = {
        "Main Campus-Gulberg": 250,
        "Main Campus-Johar Town": 300,
        "Main Campus-Model Town": 200,
        "Gulberg-Johar Town": 250,
        "Gulberg-Model Town": 200,
        "Johar Town-Model Town": 250
    };

    function getBookings() {
        try {
            return JSON.parse(localStorage.getItem(STORAGE_KEY)) || [];
        } catch (error) {
            return [];
        }
    }

    function calculateFare(pickup, destination) {
        return routeFares[pickup + "-" + destination] ||
            routeFares[destination + "-" + pickup] || 0;
    }

    function formatDate(date) {
        if (!date) return "Not selected";

        const [year, month, day] = date.split("-");
        return `${day}/${month}/${year}`;
    }

    function generateReference() {
        return "CS-" + Date.now().toString().slice(-8);
    }

    function showError(text) {
        message.textContent = text;
        message.className = "booking-message error";
    }

    function clearMessage() {
        message.textContent = "";
        message.className = "booking-message";
    }

    function updateSummary() {
        const pickup = pickupInput.value;
        const destination = destinationInput.value;
        const date = dateInput.value;
        const departure = departureInput.value;
        const seats = Number(seatsInput.value);

        const fare = calculateFare(pickup, destination);

        document.getElementById("summary-route").textContent =
            pickup && destination
                ? `${pickup} → ${destination}`
                : "Choose a pickup and destination";

        document.getElementById("summary-date").textContent =
            formatDate(date);

        document.getElementById("summary-time").textContent =
            departure || "Not selected";

        document.getElementById("summary-seats").textContent = seats;

        document.getElementById("summary-unit-fare").textContent =
            "Rs. " + fare.toLocaleString("en-PK");

        document.getElementById("summary-total").textContent =
            "Rs. " + (fare * seats).toLocaleString("en-PK");
    }

    function setMinimumDate() {
        const today = new Date();

        const year = today.getFullYear();
        const month = String(today.getMonth() + 1).padStart(2, "0");
        const day = String(today.getDate()).padStart(2, "0");

        dateInput.min = `${year}-${month}-${day}`;
    }

    function displayConfirmation(booking) {
        document.getElementById("confirmation-reference").textContent =
            booking.reference;

        document.getElementById("confirmation-route").textContent =
            `${booking.pickup} → ${booking.destination}`;

        document.getElementById("confirmation-date").textContent =
            formatDate(booking.date);

        document.getElementById("confirmation-time").textContent =
            booking.departure;

        document.getElementById("confirmation-seats").textContent =
            booking.seats;

        document.getElementById("confirmation-fare").textContent =
            "Rs. " + booking.totalFare.toLocaleString("en-PK");

        confirmation.style.display = "block";
        confirmation.scrollIntoView({
            behavior: "smooth",
            block: "nearest"
        });
    }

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

    bookingForm.addEventListener("submit", function (event) {
        event.preventDefault();
        clearMessage();

        if (!bookingForm.reportValidity()) {
            return;
        }

        const pickup = pickupInput.value;
        const destination = destinationInput.value;
        const date = dateInput.value;
        const departure = departureInput.value;
        const seats = Number(seatsInput.value);

        if (pickup === destination) {
            showError("Pickup and destination cannot be the same.");
            return;
        }

        const today = new Date();
        today.setHours(0, 0, 0, 0);

        const selectedDate = new Date(date + "T00:00:00");

        if (selectedDate < today) {
            showError("Please select today or a future date.");
            return;
        }

        const farePerSeat = calculateFare(pickup, destination);

        if (farePerSeat === 0) {
            showError("This route is not available in the demo.");
            return;
        }

        const totalFare = farePerSeat * seats;

        const booking = {
            reference: generateReference(),
            pickup: pickup,
            destination: destination,
            date: date,
            departure: departure,
            seats: seats,
            farePerSeat: farePerSeat,
            totalFare: totalFare,
            status: "Pending",
            createdAt: new Date().toISOString()
        };

        try {
            const bookings = getBookings();
            bookings.push(booking);

            localStorage.setItem(
                STORAGE_KEY,
                JSON.stringify(bookings)
            );

        } catch (error) {
            showError("Unable to save booking in this browser.");
            return;
        }

        displayConfirmation(booking);

        message.textContent =
            "Your booking has been saved in this browser.";

        message.className = "booking-message success";

        bookingForm.reset();
        seatsInput.value = "1";
        updateSummary();
    });

    setMinimumDate();
    updateSummary();

});