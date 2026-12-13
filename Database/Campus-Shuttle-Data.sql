-- Sample data for Campus Shuttle and Transport Management System
-- Based on the supplied CAMPUS_SHUTTLE_MANAGEMENT schema.
-- 10 rows are inserted into each of the 17 tables (170 rows total).
-- IMPORTANT: Run once, on empty tables, after creating the schema and constraints.
-- The bookings <-> trip_passenger relationship is circular in the supplied schema.
-- This script temporarily drops only fk_bookings_trippass, inserts both sides,
-- and then recreates that same foreign key.

BEGIN;

SET search_path TO "CAMPUS_SHUTTLE_MANAGEMENT";

-- Temporarily remove one side of the circular foreign-key relationship.
ALTER TABLE bookings DROP CONSTRAINT IF EXISTS fk_bookings_trippass;

-- 1. USERS (10)
INSERT INTO users (userid, firstname, lastname, phone, email, role)
OVERRIDING SYSTEM VALUE VALUES
(1,'Ali','Khan','03001234001','ali.khan@campus.edu.pk','Student'),
(2,'Sara','Ahmed','03001234002','sara.ahmed@campus.edu.pk','Student'),
(3,'Usman','Raza','03001234003','usman.raza@campus.edu.pk','Student'),
(4,'Ayesha','Malik','03001234004','ayesha.malik@campus.edu.pk','Student'),
(5,'Hamza','Sheikh','03001234005','hamza.sheikh@campus.edu.pk','Student'),
(6,'Hira','Iqbal','03001234006','hira.iqbal@campus.edu.pk','Student'),
(7,'Bilal','Hussain','03001234007','bilal.hussain@campus.edu.pk','Student'),
(8,'Mariam','Javed','03001234008','mariam.javed@campus.edu.pk','Student'),
(9,'Ahmed','Nawaz','03001234009','ahmed.nawaz@campus.edu.pk','Student'),
(10,'Zainab','Farooq','03001234010','zainab.farooq@campus.edu.pk','Student');

-- 2. STUDENTS (10)
INSERT INTO students (studentid, name, department, batch, phone)
OVERRIDING SYSTEM VALUE VALUES
(1,'Ali Khan','Computer Science','2025','03001234001'),
(2,'Sara Ahmed','Software Engineering','2025','03001234002'),
(3,'Usman Raza','Data Science','2024','03001234003'),
(4,'Ayesha Malik','Computer Science','2024','03001234004'),
(5,'Hamza Sheikh','Electrical Engineering','2025','03001234005'),
(6,'Hira Iqbal','Business Administration','2024','03001234006'),
(7,'Bilal Hussain','Computer Science','2023','03001234007'),
(8,'Mariam Javed','Information Technology','2025','03001234008'),
(9,'Ahmed Nawaz','Mechanical Engineering','2024','03001234009'),
(10,'Zainab Farooq','Software Engineering','2023','03001234010');

-- 3. PASSENGERS (10)
INSERT INTO passengers (passengerid, studentid, name, contact, email)
OVERRIDING SYSTEM VALUE VALUES
(1,1,'Ali Khan','03001234001','ali01@campus.pk'),
(2,2,'Sara Ahmed','03001234002','sara02@campus.pk'),
(3,3,'Usman Raza','03001234003','usman03@campus.pk'),
(4,4,'Ayesha Malik','03001234004','ayesha04@campus.pk'),
(5,5,'Hamza Sheikh','03001234005','hamza05@campus.pk'),
(6,6,'Hira Iqbal','03001234006','hira06@campus.pk'),
(7,7,'Bilal Hussain','03001234007','bilal07@campus.pk'),
(8,8,'Mariam Javed','03001234008','mariam08@campus.pk'),
(9,9,'Ahmed Nawaz','03001234009','ahmed09@campus.pk'),
(10,10,'Zainab Farooq','03001234010','zainab10@campus.pk');

-- 4. DRIVER (10)
INSERT INTO driver (driverid, name, liscenceno, phone, experienceyears) VALUES
(1,'Imran Bashir','LHR-D-1001','03111222001',8),
(2,'Tariq Mehmood','LHR-D-1002','03111222002',12),
(3,'Naveed Akhtar','LHR-D-1003','03111222003',6),
(4,'Rashid Ali','LHR-D-1004','03111222004',10),
(5,'Kashif Ilyas','LHR-D-1005','03111222005',5),
(6,'Shahid Noor','LHR-D-1006','03111222006',14),
(7,'Asif Jamil','LHR-D-1007','03111222007',7),
(8,'Sajid Anwar','LHR-D-1008','03111222008',9),
(9,'Waqas Latif','LHR-D-1009','03111222009',4),
(10,'Faisal Karim','LHR-D-1010','03111222010',11);

-- 5. VEHICLES (10)
INSERT INTO vehicles (vehicleid, regno, vehicletype, capacity, status) VALUES
(1,'LEA-21-1001','Coaster',30,'Active'),
(2,'LEA-21-1002','Mini Bus',24,'Active'),
(3,'LEA-21-1003','Bus',45,'Active'),
(4,'LEA-21-1004','Hiace',15,'Active'),
(5,'LEA-21-1005','Coaster',30,'Maintenance'),
(6,'LEA-21-1006','Mini Bus',24,'Active'),
(7,'LEA-21-1007','Bus',45,'Active'),
(8,'LEA-21-1008','Hiace',15,'Active'),
(9,'LEA-21-1009','Coaster',30,'Active'),
(10,'LEA-21-1010','Mini Bus',24,'Active');

-- 6. ROUTES (10)
INSERT INTO routes (routeid, routename, startloc, endloc, distance) VALUES
(1,'Canal Road Route','Thokar Niaz Baig','University Campus',18.50),
(2,'Model Town Route','Model Town','University Campus',14.20),
(3,'Johar Town Route','Johar Town','University Campus',9.80),
(4,'Wapda Town Route','Wapda Town','University Campus',12.60),
(5,'Iqbal Town Route','Allama Iqbal Town','University Campus',11.40),
(6,'DHA Route','DHA Phase 5','University Campus',22.30),
(7,'Faisal Town Route','Faisal Town','University Campus',8.70),
(8,'Garden Town Route','Garden Town','University Campus',7.90),
(9,'Shahdara Route','Shahdara','University Campus',25.60),
(10,'Raiwind Road Route','Raiwind Road','University Campus',20.10);

-- 7. STOPS (10)
INSERT INTO stops (stopid, routeid, stopname, stoporder, location) VALUES
(1,1,'Thokar Main Stop',1,'Thokar Niaz Baig, Lahore'),
(2,2,'Model Town Link Road',1,'Model Town, Lahore'),
(3,3,'Expo Centre Stop',1,'Johar Town, Lahore'),
(4,4,'Wapda Town Roundabout',1,'Wapda Town, Lahore'),
(5,5,'Moon Market',1,'Allama Iqbal Town, Lahore'),
(6,6,'DHA Phase 5 Gate',1,'DHA Phase 5, Lahore'),
(7,7,'Faisal Town Main Stop',1,'Faisal Town, Lahore'),
(8,8,'Kalma Chowk',1,'Garden Town, Lahore'),
(9,9,'Shahdara Morr',1,'Shahdara, Lahore'),
(10,10,'Raiwind Road Stop',1,'Raiwind Road, Lahore');

-- 8. TRIPS (10)
INSERT INTO trips (tripsid, routeid, vehicleid, driverid, departuretime) VALUES
(1,1,1,1,'2026-12-08 07:00:00'),
(2,2,2,2,'2026-12-08 07:10:00'),
(3,3,3,3,'2026-12-08 07:20:00'),
(4,4,4,4,'2026-12-08 07:30:00'),
(5,5,5,5,'2026-12-08 07:40:00'),
(6,6,6,6,'2026-12-08 07:50:00'),
(7,7,7,7,'2026-12-08 08:00:00'),
(8,8,8,8,'2026-12-08 08:10:00'),
(9,9,9,9,'2026-12-08 08:20:00'),
(10,10,10,10,'2026-12-08 08:30:00');

-- 9. SCHEDULES (10)
INSERT INTO schedules (scheduleid, tripsid, scheduledate, departuretime, arrivaltime) VALUES
(1,1,'2026-12-08','07:00:00','07:45:00'),
(2,2,'2026-12-08','07:10:00','07:50:00'),
(3,3,'2026-12-08','07:20:00','07:55:00'),
(4,4,'2026-12-08','07:30:00','08:10:00'),
(5,5,'2026-12-08','07:40:00','08:20:00'),
(6,6,'2026-12-08','07:50:00','08:40:00'),
(7,7,'2026-12-08','08:00:00','08:35:00'),
(8,8,'2026-12-08','08:10:00','08:45:00'),
(9,9,'2026-12-08','08:20:00','09:15:00'),
(10,10,'2026-12-08','08:30:00','09:20:00');

-- 10. BOOKINGS (10)
-- trip_passid values are filled before the corresponding trip_passenger rows;
-- the corresponding FK is temporarily absent and restored near the end.
INSERT INTO bookings (bookingid, userid, trip_passid, seatsbooked, bookingdate, tripsid)
OVERRIDING SYSTEM VALUE VALUES
(1,1,1,1,'2026-12-01 10:00:00',1),
(2,2,2,1,'2026-12-01 10:05:00',2),
(3,3,3,1,'2026-12-01 10:10:00',3),
(4,4,4,1,'2026-12-01 10:15:00',4),
(5,5,5,1,'2026-12-01 10:20:00',5),
(6,6,6,1,'2026-12-01 10:25:00',6),
(7,7,7,1,'2026-12-01 10:30:00',7),
(8,8,8,1,'2026-12-01 10:35:00',8),
(9,9,9,1,'2026-12-01 10:40:00',9),
(10,10,10,1,'2026-12-01 10:45:00',10);

-- 11. TRIP_PASSENGER (10)
INSERT INTO trip_passenger (trip_passid, bookingid, passengerid, status, checkedin)
OVERRIDING SYSTEM VALUE VALUES
(1,1,1,'Confirmed',true),
(2,2,2,'Confirmed',true),
(3,3,3,'Confirmed',false),
(4,4,4,'Confirmed',true),
(5,5,5,'Confirmed',false),
(6,6,6,'Confirmed',true),
(7,7,7,'Confirmed',false),
(8,8,8,'Confirmed',true),
(9,9,9,'Confirmed',false),
(10,10,10,'Confirmed',true);

-- Restore the circular foreign key after both related tables have their rows.
ALTER TABLE bookings
    ADD CONSTRAINT fk_bookings_trippass
    FOREIGN KEY (trip_passid) REFERENCES trip_passenger(trip_passid);

-- 12. PAYMENTS (10)
INSERT INTO payments (paymentid, bookingid, amount, paymentmethod, paymentdate) VALUES
(1,1,500.00,'Cash','2026-12-01 10:10:00'),
(2,2,450.00,'Card','2026-12-01 10:15:00'),
(3,3,400.00,'Online Transfer','2026-12-01 10:20:00'),
(4,4,450.00,'Cash','2026-12-01 10:25:00'),
(5,5,500.00,'Card','2026-12-01 10:30:00'),
(6,6,600.00,'Online Transfer','2026-12-01 10:35:00'),
(7,7,350.00,'Cash','2026-12-01 10:40:00'),
(8,8,350.00,'Card','2026-12-01 10:45:00'),
(9,9,700.00,'Online Transfer','2026-12-01 10:50:00'),
(10,10,650.00,'Cash','2026-12-01 10:55:00');

-- 13. DRIVER_ASSIGNMENTS (10)
INSERT INTO driver_assignments (assignmentid, driverid, tripsid, assigneddate, status) VALUES
(1,1,1,'2026-12-01','Assigned'),
(2,2,2,'2026-12-01','Assigned'),
(3,3,3,'2026-12-01','Assigned'),
(4,4,4,'2026-12-01','Assigned'),
(5,5,5,'2026-12-01','Assigned'),
(6,6,6,'2026-12-01','Assigned'),
(7,7,7,'2026-12-01','Assigned'),
(8,8,8,'2026-12-01','Assigned'),
(9,9,9,'2026-12-01','Assigned'),
(10,10,10,'2026-12-01','Assigned');

-- 14. VEHICLE_MAINTAINANCE (10)
INSERT INTO vehicle_maintainance (maintainanceid, vehicleid, servicedate, description, nextservicedate) VALUES
(1,1,'2026-11-01','Oil and filter change','2027-02-01'),
(2,2,'2026-11-03','Brake inspection and adjustment','2027-02-03'),
(3,3,'2026-11-05','Tyre rotation and pressure check','2027-02-05'),
(4,4,'2026-11-07','Engine inspection','2027-02-07'),
(5,5,'2026-11-09','Routine service and cooling system check','2027-02-09'),
(6,6,'2026-11-11','Battery and electrical inspection','2027-02-11'),
(7,7,'2026-11-13','Brake pad replacement','2027-02-13'),
(8,8,'2026-11-15','Air conditioning service','2027-02-15'),
(9,9,'2026-11-17','Suspension inspection','2027-02-17'),
(10,10,'2026-11-19','General preventive maintenance','2027-02-19');

-- 15. FEEDBACK (10)
INSERT INTO feedback (feedbackid, userid, tripsid, rating, comments, studentid) VALUES
(1,1,1,5,'The shuttle was clean and arrived on time.',1),
(2,2,2,4,'Comfortable journey with a minor delay.',2),
(3,3,3,5,'The driver was helpful and professional.',3),
(4,4,4,3,'The bus was slightly crowded.',4),
(5,5,5,4,'Overall a good transport service.',5),
(6,6,6,5,'The vehicle was clean and comfortable.',6),
(7,7,7,4,'The trip was smooth and safe.',7),
(8,8,8,3,'Departure was later than scheduled.',8),
(9,9,9,5,'Good service and courteous driver.',9),
(10,10,10,4,'The route was convenient.',10);

-- 16. COMPLAINTS (10)
INSERT INTO complaints (complaintid, userid, tripsid, complainttype, description, status) VALUES
(1,1,1,'Delay','The shuttle departed later than the scheduled time.','Resolved'),
(2,2,2,'Cleanliness','The seats needed cleaning before departure.','Under Review'),
(3,3,3,'Crowding','There were fewer available seats than expected.','Resolved'),
(4,4,4,'Driver Conduct','The driver did not stop at the marked stop.','Under Review'),
(5,5,5,'Vehicle Condition','The air conditioning was not working properly.','In Progress'),
(6,6,6,'Route','The shuttle missed the usual pickup point.','Resolved'),
(7,7,7,'Schedule','The arrival time differed from the published schedule.','In Progress'),
(8,8,8,'Cleanliness','The vehicle floor was not clean.','Resolved'),
(9,9,9,'Delay','The shuttle arrived late at the pickup stop.','Under Review'),
(10,10,10,'Other','Please provide clearer information about route changes.','Open');

-- 17. TRANSPORT_REPORT (10)
INSERT INTO transport_report (reportid, userid, reporttype, reportdate, generatedby, details) VALUES
(1,1,'Daily Operations','2026-12-01','Transport Office','Summary of daily shuttle departures and arrivals.'),
(2,2,'Passenger Usage','2026-12-01','Transport Office','Passenger booking summary for the day.'),
(3,3,'Vehicle Status','2026-12-02','Fleet Manager','Current operational status of campus vehicles.'),
(4,4,'Driver Attendance','2026-12-02','Transport Office','Driver attendance and trip assignment summary.'),
(5,5,'Maintenance','2026-12-03','Fleet Manager','Upcoming vehicle maintenance requirements.'),
(6,6,'Route Performance','2026-12-03','Route Coordinator','Travel time and route performance overview.'),
(7,7,'Payments','2026-12-04','Accounts Office','Summary of transport payments received.'),
(8,8,'Feedback','2026-12-04','Student Affairs','Student ratings and comments on shuttle services.'),
(9,9,'Complaints','2026-12-05','Student Affairs','Status summary of submitted transport complaints.'),
(10,10,'Monthly Summary','2026-12-05','Transport Manager','Consolidated transport service activity report.');

-- Synchronize identity sequences with the explicitly inserted identity values.
SELECT setval(pg_get_serial_sequence('users','userid'), (SELECT MAX(userid) FROM users), true);
SELECT setval(pg_get_serial_sequence('students','studentid'), (SELECT MAX(studentid) FROM students), true);
SELECT setval(pg_get_serial_sequence('passengers','passengerid'), (SELECT MAX(passengerid) FROM passengers), true);
SELECT setval(pg_get_serial_sequence('bookings','bookingid'), (SELECT MAX(bookingid) FROM bookings), true);
SELECT setval(pg_get_serial_sequence('trip_passenger','trip_passid'), (SELECT MAX(trip_passid) FROM trip_passenger), true);

COMMIT;

-- Expected result: 10 records in each of the 17 tables (170 total).
