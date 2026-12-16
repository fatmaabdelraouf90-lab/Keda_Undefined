# Backend – notes for the team

## How to run the backend
1. Start MySQL (Windows service **MySQL80**). The database `hospital_db` must exist.
2. Copy `backend/src/main/resources/application-example.properties` to `application-local.properties` (same folder), then put in your MySQL username/password and any long `app.jwt.secret`. **Never commit this file.**
3. In the `backend` folder, run `.\mvnw spring-boot:run`. The API is at **http://localhost:8080/api**.
4. The first run fills the database with test data automatically.

## Test accounts (password for all: `123456`)
| Role | Email |
|---|---|
| Admin | admin@hospital.com |
| Doctor | doctor1@hospital.com … doctor6@hospital.com |
| Patient | patient1@hospital.com … patient10@hospital.com |

## Every response has the same shape
```json
{ "success": true, "data": { ... }, "message": "..." }
```
On an error, `success` is false and `message` says what went wrong (show it to the user). With axios, the real data is in **`response.data.data`**.

## Login
- `POST /api/auth/login` with `{ "email": "...", "password": "..." }` returns `data.token` and `data.user`.
- Save the token, then send it on every request: header `Authorization: Bearer <token>`.
- `GET /api/auth/me` returns the logged-in user. `POST /api/auth/register` creates a patient account.
- **Roles are UPPERCASE:** `PATIENT`, `DOCTOR`, `ADMIN`.
- 401 = not logged in or token expired. 403 = wrong role.

## Things the frontend has to change
1. **axios baseURL:** `http://localhost:8080/api` (not 5000).
2. **AuthContext:** call the real `/auth/login` and `/auth/register` instead of the mock users. Use `data.data.token` and `data.data.user`.
3. **Role checks:** compare with uppercase (`user.role === "DOCTOR"`).
4. **Appointment status is UPPERCASE:** `PENDING`, `CONFIRMED`, `COMPLETED`, `CANCELLED`. When sending a status, any case is accepted ("Pending" works).
5. **Services that return the whole response** (e.g. doctor.service) must return `res.data.data`.
6. **Dates** are `"2026-12-08"`. **Times** are `"09:30"` (24h). `timeLabel` gives `"09:30 AM"` for display.
7. **Not in the backend** (mock-only, so remove them or show a fixed value): `rating`, `clinicRoom`, `languages`, `queueNumber`, `vitalSigns`.
8. **Doctor schedule:** a doctor has **one** time range for all working days. The schedule page can still send 7 days; the backend keeps the active days plus the earliest start and the latest end.

## Endpoints
### Public (no login)
| Method | URL | Notes |
|---|---|---|
| GET | /departments | |
| GET | /doctors?search=&departmentId=&specialty= | all filters optional |
| GET | /doctors/{id} | |
| GET | /doctors/{id}/available-dates | next 14 working days |
| GET | /doctors/{id}/slots?date=2026-12-08 | `[{ time, label, available }]` |

### Patient (role PATIENT)
| Method | URL | Body / notes |
|---|---|---|
| GET / PUT | /patients/me | profile: name, phone, dateOfBirth, gender, bloodType, address, emergencyContactName, emergencyContact, allergies, chronicConditions |
| GET | /patients/me/dashboard | `{ profile, stats, nextAppointment, upcomingAppointments, recentRecords }` |
| GET | /patients/me/records?search=&department= | |
| GET | /patients/me/records/{id} | |
| POST | /appointments | `{ doctorId, date, time, reason }` |
| GET | /appointments/my?status=All&timeframe=upcoming&search= | timeframe: all / upcoming / past |
| GET | /appointments/{id} | |
| PATCH | /appointments/{id}/cancel | |
| PATCH | /appointments/{id}/reschedule | `{ date, time }` (goes back to PENDING) |

### Doctor (role DOCTOR)
| Method | URL | Body / notes |
|---|---|---|
| GET | /doctor/dashboard | today's stats + today's appointments |
| GET | /doctor/appointments?status=&date= | |
| PATCH | /doctor/appointments/{id}/status | `{ "status": "COMPLETED" }` |
| GET | /doctor/patients | patients who booked with this doctor |
| GET | /doctor/patients/{id} | patient data + `allergies[]` + `history[]` |
| POST | /doctor/prescriptions | `{ patientId, appointmentId?, diagnosis, notes, medicines: [{ name, dose, frequency, duration }] }` |
| GET / PUT | /doctor/schedule | `[{ day: "Sunday", active, from, to }]` |
| GET / PUT | /doctor/profile | name, phone, specialty, bio, fee, photo, experienceYears |

### Admin (role ADMIN)
| Method | URL | Body / notes |
|---|---|---|
| GET | /admin/stats | counts + `appointmentsByDay` + `appointmentsByStatus` |
| GET / POST | /admin/doctors | POST: `{ name, email, password?, phone, departmentId, specialty, bio, experienceYears, fee, schedule: { days: ["SUN","MON"], from, to, slotMinutes } }` |
| PUT / DELETE | /admin/doctors/{id} | DELETE disables the account if the doctor has appointments |
| GET / POST | /admin/departments | `{ name, description, icon }` |
| PUT / DELETE | /admin/departments/{id} | can't delete one that still has doctors |
| GET | /admin/patients | |
| PUT | /admin/patients/{id} | same fields as the patient profile + email |
| PATCH | /admin/patients/{id} | `{ "active": false }` disables the account |
| GET | /admin/appointments?date=&doctorId=&status= | |
| PATCH | /admin/appointments/{id}/status | `{ "status": "CONFIRMED" }` |
| PUT / PATCH | /admin/appointments/{id} | `{ status?, date?, time? }`: change the status and/or move it. Date and time must be sent **together**, else 400 |
| GET | /admin/appointments/booked-times?doctorId=&date= | `["09:00", "10:30"]` |
| POST | /admin/reception/bookings | `{ patientId, doctorId, date, time, reason }` or, for a walk-in, `newPatient: { name, phone }` instead of patientId |

## Booking rules (backend checks them, the frontend just shows the message)
- Status rules (doctor and admin): a **COMPLETED** appointment can't change. A **CANCELLED** one can't be completed, and can come back to PENDING/CONFIRMED only if its time is still free and not in the past.
- One medical record per visit: writing a second record for the same `appointmentId` gives 400. `medicines` may be empty or missing.
- No past dates. Only the doctor's working days and slot times.
- One booking per slot (cancelled ones free the slot again).
- Patient bookings start **PENDING**. Reception bookings start **CONFIRMED**.
- Only PENDING/CONFIRMED future appointments can be cancelled or rescheduled.
