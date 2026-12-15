# MediCare – Hospital Management System

A hospital platform with a React frontend and a Spring Boot backend.
Patients can browse doctors and book appointments, doctors manage their schedule and
prescriptions, and admins manage doctors, patients, departments and appointments.

## Project structure

| Folder | What it contains |
|---|---|
| `frontend/` | React + Vite + Tailwind app |
| `backend/` | Spring Boot REST API (MySQL, JWT) |
| `docs/` | Project documents |

## Requirements

- **Java 17 or newer** (JDK)
- **MySQL 8**
- **Node.js** (LTS) and npm

## 1. Run the backend

1. Start MySQL and create the database:
   ```sql
   CREATE DATABASE IF NOT EXISTS hospital_db;
   ```
2. In `backend/src/main/resources/`, copy `application-example.properties` to
   `application-local.properties`, then fill in:
   ```properties
   spring.datasource.username=root
   spring.datasource.password=YOUR_MYSQL_PASSWORD
   app.jwt.secret=put-any-random-text-of-at-least-32-characters-here
   ```
   > `application-local.properties` is private. **Never commit it.**
3. From the `backend` folder, start the server:
   ```bash
   # Windows (PowerShell)
   .\mvnw spring-boot:run

   # macOS / Linux
   ./mvnw spring-boot:run
   ```
   You can also run `BackendApplication` from IntelliJ.
4. The API is now at **http://localhost:8080/api**.
   On the first run the database is filled with test data automatically.

API details: see [`backend/API_NOTES.md`](backend/API_NOTES.md).

## 2. Run the frontend

1. Go to the frontend folder:
   ```bash
   cd frontend
   ```
2. Create the environment file:
   ```bash
   # Windows (PowerShell)
   Copy-Item .env.example .env

   # macOS / Linux
   cp .env.example .env
   ```
   It should contain:
   ```
   VITE_API_BASE_URL=http://localhost:8080/api
   ```
3. Install and start:
   ```bash
   npm install
   npm run dev
   ```
4. Open **http://localhost:5173**.

On Windows PowerShell, if `npm` is blocked, use `npm.cmd` instead
(for example `npm.cmd run dev`).

To check that the project builds:
```bash
npm run build
```

## Test accounts

Password for all accounts: **`123456`**

| Role | Email |
|---|---|
| Admin | admin@hospital.com |
| Doctor | doctor1@hospital.com … doctor6@hospital.com |
| Patient | patient1@hospital.com … patient10@hospital.com |

You can also register a new patient account from the **Register** page.

## Notes

- **Forgot password** and **Contact** are display-only: the backend has no endpoints for them yet.
- Doctor photos, ratings and clinic rooms are not stored in the backend.
- Work on your own branch and open a Pull Request. Do not push directly to `main`.