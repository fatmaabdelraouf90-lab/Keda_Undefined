// Mock data for the doctor pages.
// Status values must match StatusBadge: Pending | Confirmed | Waiting | In Consultation | Completed | Cancelled
const today = new Date().toISOString().slice(0, 10);

export const doctorProfile = {
  id: 1,
  name: "Dr. Ahmed Hassan",
  specialty: "Cardiology",
  email: "doctor@medicare.com",
  phone: "01000000000",
  bio: "Consultant cardiologist with 12 years of experience.",
};

export const appointments = [
  { id: 1, patientId: 101, patientName: "Mohamed Ali", age: 34, date: today, time: "09:00", reason: "New consultation", status: "Confirmed" },
  { id: 2, patientId: 102, patientName: "Sara Mahmoud", age: 28, date: today, time: "09:30", reason: "Follow-up", status: "Pending" },
  { id: 3, patientId: 103, patientName: "Khaled Ibrahim", age: 52, date: today, time: "10:00", reason: "Blood pressure check", status: "Completed" },
  { id: 4, patientId: 104, patientName: "Mona Hassan", age: 41, date: today, time: "10:30", reason: "Chest pain", status: "Cancelled" },
  { id: 5, patientId: 105, patientName: "Youssef Ahmed", age: 19, date: "2099-01-01", time: "11:00", reason: "Routine check-up", status: "Pending" },
];

export const patientRecords = {
  101: {
    id: 101, name: "Mohamed Ali", age: 34, gender: "Male", bloodType: "O+",
    allergies: ["Penicillin"],
    history: [
      { id: 1, date: "2026-10-12", diagnosis: "Throat infection", notes: "Antibiotic course for 7 days" },
      { id: 2, date: "2026-08-03", diagnosis: "General fatigue", notes: "Blood tests and vitamins" },
    ],
  },
  102: { id: 102, name: "Sara Mahmoud", age: 28, gender: "Female", bloodType: "A+", allergies: [], history: [] },
  103: { id: 103, name: "Khaled Ibrahim", age: 52, gender: "Male", bloodType: "B+", allergies: [], history: [] },
  104: { id: 104, name: "Mona Hassan", age: 41, gender: "Female", bloodType: "AB+", allergies: [], history: [] },
  105: { id: 105, name: "Youssef Ahmed", age: 19, gender: "Male", bloodType: "O-", allergies: [], history: [] },
};

export const schedule = [
  { day: "Saturday", active: true, from: "09:00", to: "15:00" },
  { day: "Sunday", active: true, from: "09:00", to: "15:00" },
  { day: "Monday", active: true, from: "10:00", to: "16:00" },
  { day: "Tuesday", active: false, from: "09:00", to: "15:00" },
  { day: "Wednesday", active: true, from: "09:00", to: "15:00" },
  { day: "Thursday", active: true, from: "09:00", to: "13:00" },
  { day: "Friday", active: false, from: "09:00", to: "15:00" },
];