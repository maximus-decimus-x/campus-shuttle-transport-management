/* =====================================
   CAMPUS SHUTTLE
   STUDENT JAVASCRIPT
===================================== */

/* ---------- MOBILE SIDEBAR ---------- */

const studentMenuToggle = document.getElementById("student-menu-toggle");
const studentNav = document.getElementById("student-nav");

if (studentMenuToggle && studentNav) {
    studentMenuToggle.addEventListener("click", () => {
        const isOpen = studentNav.classList.toggle("show");
        studentMenuToggle.setAttribute("aria-expanded", String(isOpen));
    });
}

document.addEventListener("DOMContentLoaded", async function () {
    const api = window.CampusShuttleAPI;

    if (!api) return;

    const user = await api.requireAuth(["student"]);
    if (!user) return;

    const tripContainer = document.getElementById("dashboard-upcoming-trip");
    const feedbackForm = document.getElementById("feedback-form");

    /* ---------- STUDENT DASHBOARD: UPCOMING TRIP ---------- */

    if (tripContainer) {
        const routeEl = document.getElementById("dashboard-trip-route");
        const descEl = document.getElementById("dashboard-trip-description");
        const timeEl = document.getElementById("dashboard-trip-time");
        const dateEl = document.getElementById("dashboard-trip-date");
        const seatsEl = document.getElementById("dashboard-trip-seats");
        const statusEl = document.getElementById("dashboard-trip-status");
        const refEl = document.getElementById("dashboard-trip-reference");

        routeEl.textContent = "Loading upcoming trip...";
        descEl.textContent = "Fetching your reservations from the server.";

        try {
            const [bookings, tripPassengers, trips, schedules, routes] =
                await Promise.all([
                    api.listAllResources("bookings"),
                    api.listAllResources("trip-passengers"),
                    api.listAllResources("trips"),
                    api.listAllResources("schedules"),
                    api.listAllResources("routes")
                ]);

            const tripPassByBooking = new Map();
            tripPassengers.forEach(tp => {
                tripPassByBooking.set(tp.bookingid, tp);
            });

            const tripMap = new Map(trips.map(t => [t.tripsid, t]));
            const routeMap = new Map(routes.map(r => [r.routeid, r]));
            const scheduleByTrip = new Map();
            schedules.forEach(s => {
                if (!scheduleByTrip.has(s.tripsid)) {
                    scheduleByTrip.set(s.tripsid, s);
                }
            });

            const today = new Date();
            today.setHours(0, 0, 0, 0);

            const hydrated = bookings.map(b => {
                const tp = tripPassByBooking.get(b.bookingid);
                const trip = tripMap.get(b.tripsid);
                const schedule = scheduleByTrip.get(b.tripsid);
                const route = trip ? routeMap.get(trip.routeid) : null;

                const rawDate =
                    b.bookingdate ||
                    (schedule && schedule.scheduledate) ||
                    (trip && trip.departuretime);

                const dateOnly = api.extractDateOnly(rawDate);
                const rawTime =
                    (schedule && schedule.departuretime) ||
                    (trip && trip.departuretime) ||
                    "";

                const status = (tp && tp.status) || "Confirmed";

                return {
                    bookingid: b.bookingid,
                    seats: b.seatsbooked,
                    status: status,
                    dateOnly: dateOnly,
                    rawDate: rawDate,
                    departure: api.formatTime(rawTime),
                    pickup: route ? route.startloc : "Campus",
                    destination: route ? route.endloc : "Route #" + (trip ? trip.routeid : ""),
                    routeName: route ? route.routename : null
                };
            });

            const upcoming = hydrated
                .filter(item => {
                    const statusLower = String(item.status).toLowerCase();
                    if (statusLower === "cancelled" || statusLower === "rejected") {
                        return false;
                    }
                    if (!item.dateOnly) return true;
                    return new Date(item.dateOnly + "T00:00:00") >= today;
                })
                .sort((a, b) => {
                    const da = a.dateOnly ? new Date(a.dateOnly + "T00:00:00") : 0;
                    const db = b.dateOnly ? new Date(b.dateOnly + "T00:00:00") : 0;
                    return da - db;
                });

            const nextTrip =
                upcoming[0] ||
                hydrated
                    .filter(item => {
                        const s = String(item.status).toLowerCase();
                        return s !== "cancelled" && s !== "rejected";
                    })
                    .sort((a, b) => b.bookingid - a.bookingid)[0] ||
                null;

            if (!nextTrip) {
                routeEl.textContent = "No upcoming trips";
                descEl.textContent =
                    "You haven't made an upcoming shuttle reservation.";
                timeEl.textContent = "--";
                dateEl.textContent = "--";
                seatsEl.textContent = "--";
                statusEl.textContent = "No booking";
                statusEl.className = "status status-pending";
                refEl.textContent = "Your upcoming reservation will appear here.";
            } else {
                routeEl.textContent = `${nextTrip.pickup} → ${nextTrip.destination}`;
                descEl.textContent = nextTrip.routeName
                    ? `Route: ${nextTrip.routeName}`
                    : "Your next scheduled campus shuttle journey.";
                timeEl.textContent = nextTrip.departure;
                dateEl.textContent = api.formatDate(nextTrip.rawDate);
                seatsEl.textContent = nextTrip.seats;

                const statusClass = String(nextTrip.status)
                    .toLowerCase()
                    .replace(/\s+/g, "-");
                statusEl.textContent = nextTrip.status;
                statusEl.className = `status status-${statusClass}`;
                refEl.textContent = `Booking reference: BK-${nextTrip.bookingid}`;
            }
        } catch (error) {
            routeEl.textContent = "Unable to load upcoming trip";
            descEl.textContent =
                error.message || "Could not connect to the backend API.";
        }
    }

    /* ---------- STUDENT FEEDBACK & COMPLAINT FORM ---------- */

    if (feedbackForm) {
        const typeSelect = document.getElementById("feedback-type");
        const tripSelect = document.getElementById("trip-select");
        const descriptionInput = document.getElementById("feedback-description");
        const messageBox = document.getElementById("feedback-message");
        const submitButton = feedbackForm.querySelector('button[type="submit"]');

        let matchedStudentId = null;

        function showFeedbackMessage(text, isError) {
            messageBox.textContent = text;
            messageBox.className = isError
                ? "alert alert-error"
                : "alert alert-success";
        }

        try {
            const [trips, routes, schedules, students, bookings] =
                await Promise.all([
                    api.listAllResources("trips"),
                    api.listAllResources("routes"),
                    api.listAllResources("schedules"),
                    api.listAllResources("students"),
                    api.listAllResources("bookings")
                ]);

            const routeMap = new Map(routes.map(r => [r.routeid, r]));
            const scheduleByTrip = new Map();
            schedules.forEach(s => {
                if (!scheduleByTrip.has(s.tripsid)) {
                    scheduleByTrip.set(s.tripsid, s);
                }
            });

            const fullName = `${user.firstname} ${user.lastname}`.trim().toLowerCase();
            const studentRecord = students.find(
                s =>
                    s.phone === user.phone ||
                    String(s.name || "").trim().toLowerCase() === fullName
            );
            matchedStudentId = studentRecord ? studentRecord.studentid : null;

            const bookedTripIds = new Set(bookings.map(b => b.tripsid));

            tripSelect.replaceChildren();
            const defaultOption = document.createElement("option");
            defaultOption.value = "";
            defaultOption.textContent =
                trips.length > 0
                    ? "Select a shuttle trip"
                    : "No shuttle trips available";
            tripSelect.appendChild(defaultOption);

            trips.forEach(trip => {
                const route = routeMap.get(trip.routeid);
                const sched = scheduleByTrip.get(trip.tripsid);
                const routeLabel = route
                    ? route.routename || `${route.startloc} → ${route.endloc}`
                    : `Trip #${trip.tripsid}`;
                const dateLabel = api.formatDate(
                    (sched && sched.scheduledate) || trip.departuretime
                );
                const timeLabel = api.formatTime(
                    (sched && sched.departuretime) || trip.departuretime
                );
                const bookedTag = bookedTripIds.has(trip.tripsid)
                    ? " [Booked]"
                    : "";

                const option = document.createElement("option");
                option.value = String(trip.tripsid);
                option.textContent = `${routeLabel} — ${dateLabel} ${timeLabel}${bookedTag}`;
                tripSelect.appendChild(option);
            });
        } catch (error) {
            tripSelect.replaceChildren();
            const errOpt = document.createElement("option");
            errOpt.value = "";
            errOpt.textContent = "Unable to load trips";
            tripSelect.appendChild(errOpt);
            showFeedbackMessage(
                error.message || "Unable to load trip data from server.",
                true
            );
        }

        feedbackForm.addEventListener("submit", async event => {
            event.preventDefault();

            if (!feedbackForm.reportValidity()) return;

            const category = typeSelect.value;
            const tripsid = Number(tripSelect.value);
            const ratingRadio = feedbackForm.querySelector(
                'input[name="rating"]:checked'
            );
            const rating = ratingRadio ? Number(ratingRadio.value) : 0;
            const description = descriptionInput.value.trim();

            if (!tripsid) {
                showFeedbackMessage("Please select a shuttle trip.", true);
                return;
            }

            const categoryLabels = {
                route: "Route issue",
                driver: "Driver conduct",
                vehicle: "Vehicle condition",
                schedule: "Schedule or delay",
                other: "General feedback"
            };

            const originalLabel = submitButton.textContent;
            submitButton.disabled = true;
            submitButton.textContent = "Submitting...";

            try {
                const tasks = [];

                if (matchedStudentId) {
                    tasks.push(
                        api.createResource("feedback", {
                            tripsid: tripsid,
                            rating: rating,
                            comments: description,
                            studentid: matchedStudentId
                        })
                    );
                }

                if (category !== "other" || !matchedStudentId) {
                    tasks.push(
                        api.createResource("complaints", {
                            tripsid: tripsid,
                            complainttype:
                                categoryLabels[category] || "Transport issue",
                            description: matchedStudentId
                                ? description
                                : `[Rating: ${rating}/5] ${description}`,
                            status: "Pending"
                        })
                    );
                }

                await Promise.all(tasks);

                showFeedbackMessage(
                    "Your feedback has been submitted and saved to the database.",
                    false
                );
                feedbackForm.reset();
            } catch (error) {
                showFeedbackMessage(
                    error.message || "Unable to submit feedback.",
                    true
                );
            } finally {
                submitButton.disabled = false;
                submitButton.textContent = originalLabel;
            }
        });
    }
});
