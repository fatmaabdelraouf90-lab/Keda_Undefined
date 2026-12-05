import { Routes, Route } from "react-router-dom";
import PublicLayout from "./components/layouts/PublicLayout";
import DashboardLayout from "./components/layouts/DashboardLayout";
import ProtectedRoute from "./components/routing/ProtectedRoute";
import RoleHomeRedirect from "./components/routing/RoleHomeRedirect";
import Home from "./pages/public/Home";
import About from "./pages/public/About";
import Doctors from "./pages/public/Doctors";
import DoctorDetails from "./pages/public/DoctorDetails";
import Contact from "./pages/public/Contact";
import Login from "./pages/auth/Login";
import Register from "./pages/auth/Register";
import ForgotPassword from "./pages/auth/ForgotPassword";
import NotFound from "./pages/NotFound";
import { DoctorQueue, PatientQueue } from "./pages/dashboard/Queue";
import PatientDashboardPage from "./pages/patient/Dashboard";
import BookAppointment from "./pages/patient/Book";
import MyAppointments from "./pages/patient/MyAppointments";
import PatientProfile from "./pages/patient/Profile";
import PatientRecords from "./pages/patient/Records";
import DoctorDashboardPage from "./pages/doctor/Dashboard";
import DoctorAppointments from "./pages/doctor/Appointments";
import DoctorPatientRecord from "./pages/doctor/PatientRecord";
import DoctorPrescription from "./pages/doctor/Prescription";
import DoctorSchedule from "./pages/doctor/Schedule";
import DoctorProfile from "./pages/doctor/Profile";
import AdminDashboardPage from "./pages/admin/Dashboard";
import AdminDoctors from "./pages/admin/Doctors";
import AdminDepartments from "./pages/admin/Departments";
import AdminPatients from "./pages/admin/Patients";
import AdminAppointments from "./pages/admin/Appointments";
import ReceptionBook from "./pages/admin/ReceptionBook";

export default function App() {
    return (
        <Routes>
            <Route element={<PublicLayout />}>
                <Route path="/" element={<Home />} />
                <Route path="/about" element={<About />} />
                <Route path="/doctors" element={<Doctors />} />
                <Route path="/doctors/:id" element={<DoctorDetails />} />
                <Route path="/contact" element={<Contact />} />
            </Route>
            <Route path="/login" element={<Login />} />
            <Route path="/register" element={<Register />} />
            <Route path="/forgot-password" element={<ForgotPassword />} />
            <Route element={<ProtectedRoute allowedRoles={["patient"]} />}>
                <Route path="/patient" element={<DashboardLayout />}>
                    <Route index element={<PatientDashboardPage />} />
                    <Route path="book" element={<BookAppointment />} />
                    <Route path="appointments" element={<MyAppointments />} />
                    <Route path="records" element={<PatientRecords />} />
                    <Route path="profile" element={<PatientProfile />} />
                    <Route path="queue" element={<PatientQueue />} />
                </Route>
            </Route>
            <Route element={<ProtectedRoute allowedRoles={["doctor"]} />}>
                <Route path="/doctor" element={<DashboardLayout />}>
                    <Route index element={<DoctorDashboardPage />} />
                    <Route path="appointments" element={<DoctorAppointments />} />
                    <Route path="patients/:patientId" element={<DoctorPatientRecord />} />
                    <Route path="prescription" element={<DoctorPrescription />} />
                    <Route path="schedule" element={<DoctorSchedule />} />
                    <Route path="profile" element={<DoctorProfile />} />
                    <Route path="queue" element={<DoctorQueue />} />
                </Route>
            </Route>
            <Route element={<ProtectedRoute allowedRoles={["admin"]} />}>
                <Route path="/admin" element={<DashboardLayout />}>
                    <Route index element={<AdminDashboardPage />} />
                    <Route path="doctors" element={<AdminDoctors />} />
                    <Route path="departments" element={<AdminDepartments />} />
                    <Route path="patients" element={<AdminPatients />} />
                    <Route path="appointments" element={<AdminAppointments />} />
                    <Route path="reception" element={<ReceptionBook />} />
                </Route>
            </Route>
            <Route path="/dashboard" element={<RoleHomeRedirect />} />
            <Route path="*" element={<NotFound />} />
        </Routes>
    );
}