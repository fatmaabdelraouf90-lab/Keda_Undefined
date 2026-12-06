// fake data for the admin Patients / Appointments / Reception pages
// (used while the backend is not ready)
import { mockApi as coreMock } from './core-admin.mock';

const wait = (ms = 300) => new Promise((resolve) => setTimeout(resolve, ms));

function fail(message) {
  return Promise.reject(new Error(message));
}

let patients = [
  { id: 1, name: 'Sarah Ahmed', email: 'patient@medicare.com', phone: '01011112221', dateOfBirth: '1995-03-12', gender: 'FEMALE', bloodType: 'A+', address: 'Cairo' },
  { id: 2, name: 'Omar Hassan', email: 'omar@example.com', phone: '01011112222', dateOfBirth: '1988-07-01', gender: 'MALE', bloodType: 'O+', address: 'Giza' },
  { id: 3, name: 'Nour Mahmoud', email: 'nour@example.com', phone: '01011112223', dateOfBirth: '2000-11-25', gender: 'FEMALE', bloodType: 'B+', address: 'Alexandria' },
  { id: 4, name: 'Khaled Samir', email: 'khaled@example.com', phone: '01011112224', dateOfBirth: '1979-01-30', gender: 'MALE', bloodType: 'AB-', address: 'Mansoura' },
  { id: 5, name: 'Mariam Adel', email: 'mariam@example.com', phone: '01011112225', dateOfBirth: '2003-05-17', gender: 'FEMALE', bloodType: 'O-', address: 'Tanta' },
  { id: 6, name: 'Youssef Ali', email: 'youssef@example.com', phone: '01011112226', dateOfBirth: '1992-09-09', gender: 'MALE', bloodType: 'A-', address: 'Cairo' },
  { id: 7, name: 'Hana Ibrahim', email: 'hana@example.com', phone: '01011112227', dateOfBirth: '1998-12-02', gender: 'FEMALE', bloodType: 'B-', address: 'Giza' },
  { id: 8, name: 'Tarek Fathy', email: 'tarek@example.com', phone: '01011112228', dateOfBirth: '1985-04-21', gender: 'MALE', bloodType: 'O+', address: 'Aswan' },
];

let appointments = [
  { id: 1, patientId: 1, patientName: 'Sarah Ahmed', doctorId: 1, doctorName: 'Dr. Ahmed Hassan', departmentName: 'Cardiology', date: '2026-12-07', time: '10:00', status: 'CONFIRMED', reason: 'Chest pain check', createdBy: 'PATIENT' },
  { id: 2, patientId: 2, patientName: 'Omar Hassan', doctorId: 3, doctorName: 'Dr. Omar Khaled', departmentName: 'Orthopedics', date: '2026-12-07', time: '12:20', status: 'PENDING', reason: 'Knee pain', createdBy: 'PATIENT' },
  { id: 3, patientId: 3, patientName: 'Nour Mahmoud', doctorId: 4, doctorName: 'Dr. Mona Adel', departmentName: 'Dermatology', date: '2026-12-07', time: '09:30', status: 'COMPLETED', reason: 'Skin allergy', createdBy: 'ADMIN' },
  { id: 4, patientId: 4, patientName: 'Khaled Samir', doctorId: 5, doctorName: 'Dr. Youssef Nabil', departmentName: 'Neurology', date: '2026-12-09', time: '09:45', status: 'PENDING', reason: 'Headache', createdBy: 'PATIENT' },
  { id: 5, patientId: 5, patientName: 'Mariam Adel', doctorId: 2, doctorName: 'Dr. Sara Ibrahim', departmentName: 'Pediatrics', date: '2026-12-08', time: '10:30', status: 'CONFIRMED', reason: 'Vaccination', createdBy: 'ADMIN' },
  { id: 6, patientId: 6, patientName: 'Youssef Ali', doctorId: 6, doctorName: 'Dr. Heba Mostafa', departmentName: 'Cardiology', date: '2026-12-10', time: '11:30', status: 'CANCELLED', reason: 'Follow up', createdBy: 'PATIENT' },
  { id: 7, patientId: 7, patientName: 'Hana Ibrahim', doctorId: 1, doctorName: 'Dr. Ahmed Hassan', departmentName: 'Cardiology', date: '2026-12-09', time: '10:30', status: 'CONFIRMED', reason: 'Blood pressure', createdBy: 'PATIENT' },
  { id: 8, patientId: 1, patientName: 'Sarah Ahmed', doctorId: 5, doctorName: 'Dr. Youssef Nabil', departmentName: 'Neurology', date: '2026-12-10', time: '11:15', status: 'PENDING', reason: 'Migraine', createdBy: 'PATIENT' },
  { id: 9, patientId: 8, patientName: 'Tarek Fathy', doctorId: 3, doctorName: 'Dr. Omar Khaled', departmentName: 'Orthopedics', date: '2026-11-30', time: '13:00', status: 'COMPLETED', reason: 'Shoulder pain', createdBy: 'PATIENT' },
  { id: 10, patientId: 2, patientName: 'Omar Hassan', doctorId: 4, doctorName: 'Dr. Mona Adel', departmentName: 'Dermatology', date: '2026-12-02', time: '10:00', status: 'COMPLETED', reason: 'Rash', createdBy: 'ADMIN' },
];

let nextPatientId = 9;
let nextAppointmentId = 11;

export const mockApi = {
  async getPatients() {
    await wait();
    return patients.map((p) => ({ ...p }));
  },

  async getAppointments() {
    await wait();
    return appointments.map((a) => ({ ...a }));
  },

  async updateAppointmentStatus(id, status) {
    await wait();
    const found = appointments.find((a) => a.id === id);
    if (!found) return fail('Appointment not found');
    appointments = appointments.map((a) => (a.id === id ? { ...a, status } : a));
    return { ...found, status };
  },

  // times (like "10:00") that are already taken for this doctor on this date
  async getBookedTimes(doctorId, date) {
    await wait(150);
    return appointments
      .filter((a) => a.doctorId === doctorId && a.date === date && a.status !== 'CANCELLED')
      .map((a) => a.time);
  },

  // data: { patientId } OR { newPatient: { name, phone } }, doctorId, date, time, reason
  async createReceptionBooking(data) {
    await wait();

    const alreadyBooked = appointments.some(
      (a) => a.doctorId === data.doctorId && a.date === data.date && a.time === data.time && a.status !== 'CANCELLED'
    );
    if (alreadyBooked) return fail('This time was just booked, please choose another time');

    const allDoctors = await coreMock.getDoctors();
    const doctor = allDoctors.find((d) => d.id === data.doctorId);
    if (!doctor) return fail('Doctor not found');

    let patient;
    if (data.newPatient) {
      patient = {
        id: nextPatientId++,
        name: data.newPatient.name,
        email: '',
        phone: data.newPatient.phone,
        dateOfBirth: '',
        gender: '',
        bloodType: '',
        address: '',
      };
      patients.push(patient);
    } else {
      patient = patients.find((p) => p.id === data.patientId);
      if (!patient) return fail('Patient not found');
    }

    const appointment = {
      id: nextAppointmentId++,
      patientId: patient.id,
      patientName: patient.name,
      doctorId: doctor.id,
      doctorName: doctor.name,
      departmentName: doctor.departmentName,
      date: data.date,
      time: data.time,
      status: 'CONFIRMED',
      reason: data.reason || '',
      createdBy: 'ADMIN',
    };
    appointments.push(appointment);
    return { ...appointment };
  },
};
