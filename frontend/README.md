
# MediCare – React Frontend

Responsive hospital website and role-based dashboard starter built with React, Vite, Tailwind CSS, React Router, Axios and Lucide icons.

## Run
1. Install Node.js LTS.
2. In this folder run `npm install` then `npm run dev`.
3. Open the local URL printed by Vite (usually http://localhost:5173).

If PowerShell blocks npm scripts, use `npm.cmd install` and `npm.cmd run dev`.

## Demo accounts (password: demo123)
- Patient: patient@medicare.com
- Doctor: doctor@medicare.com
- Admin: admin@medicare.com

New registrations create patient demo accounts in browser localStorage. This is a frontend demonstration only, not production authentication.

## Included
Public Home/About/Doctors/Contact, Register/Login/Forgot Password/404, Patient/Doctor/Admin role-protected dashboards, PublicLayout, DashboardLayout, reusable form/table/modal/status/loading components, Axios instance with a 401 interceptor, and the forest-green/sage/ivory/terracotta theme.

## Backend connection
Copy `.env.example` to `.env`, set `VITE_API_BASE_URL`, then replace demo login/register functions in `src/context/AuthContext.jsx` with your backend API calls. Do not store real patient medical data in localStorage. Real password reset, email verification, secure authentication and live queue synchronization need backend services.

## Hospital System
