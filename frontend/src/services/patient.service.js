import api from '../api/axios';
import { USE_MOCK } from './public.service';
import {
  mockAppointments,
  mockDoctorBookedSlots,
  mockDoctors,
  mockMedicalRecords,
  mockPatientProfile,
  mockTimeSlots,
} from '../mocks/patient.mock';

const MOCK_DELAY_MS = 180;

const wait = (ms = MOCK_DELAY_MS) => new Promise((resolve) => setTimeout(resolve, ms));
const clone = (value) => JSON.parse(JSON.stringify(value));
const unwrap = (response) => response.data?.data ?? response.data;

function resolveTimeLabel(time) {
  const found = mockTimeSlots.find((slot) => slot.time === time);
  return found ? found.label : time;
}

function isSlotUnavailable(doctorId, date, time, excludeAppointmentId = null) {
  const takenByOthers = mockDoctorBookedSlots.some(
    (slot) => String(slot.doctorId) === String(doctorId) && slot.date === date && slot.time === time
  );
  if (takenByOthers) return true;

  return mockAppointments.some(
    (appt) =>
      appt.id !== excludeAppointmentId &&
      String(appt.doctorId) === String(doctorId) &&
      appt.date === date &&
      appt.time === time &&
      appt.status !== 'Cancelled'
  );
}

export async function getPatientProfile() {
  if (!USE_MOCK) {
    const res = await api.get('/patients/me');
    return unwrap(res);
  }
  await wait();
  return clone(mockPatientProfile);
}

export async function updatePatientProfile(payload) {
  if (!USE_MOCK) {
    const res = await api.put('/patients/me', payload);
    return unwrap(res);
  }
  await wait();

  const allowedKeys = [
    'name',
    'phone',
    'dateOfBirth',
    'gender',
    'bloodType',
    'address',
    'emergencyContactName',
    'emergencyContact',
    'allergies',
    'chronicConditions',
  ];

  allowedKeys.forEach((key) => {
    if (payload && key in payload && payload[key] !== undefined) {
      mockPatientProfile[key] =
        typeof payload[key] === 'string' ? payload[key].trim() : payload[key];
    }
  });

  return clone(mockPatientProfile);
}

export async function getMyAppointments(filters = {}) {
  if (!USE_MOCK) {
    const res = await api.get('/appointments/my', { params: filters });
    return unwrap(res);
  }
  await wait();

  const { status = 'All', search = '', timeframe = 'all' } = filters;
  const query = search.trim().toLowerCase();

  const filtered = mockAppointments
    .filter((appt) => {
      const matchesStatus =
        !status || status === 'All' || appt.status.toLowerCase() === status.toLowerCase();
      const matchesTimeframe =
        timeframe === 'upcoming'
          ? appt.status === 'Confirmed' || appt.status === 'Pending' || appt.status === 'Waiting'
          : timeframe === 'past'
          ? appt.status === 'Completed' || appt.status === 'Cancelled'
          : true;
      const matchesQuery =
        !query ||
        appt.doctorName.toLowerCase().includes(query) ||
        appt.departmentName.toLowerCase().includes(query) ||
        appt.reason.toLowerCase().includes(query);

      return matchesStatus && matchesTimeframe && matchesQuery;
    })
    .sort((a, b) => `${b.date} ${b.time}`.localeCompare(`${a.date} ${a.time}`));

  return clone(filtered);
}

export async function getAppointmentById(id) {
  if (!USE_MOCK) {
    const res = await api.get(`/appointments/${id}`);
    return unwrap(res);
  }
  await wait();

  const appointment = mockAppointments.find((item) => String(item.id) === String(id));
  if (!appointment) {
    throw new Error('Appointment not found.');
  }
  return clone(appointment);
}

export async function bookAppointment(payload) {
  if (!USE_MOCK) {
    const res = await api.post('/appointments', payload);
    return unwrap(res);
  }
  await wait();

  const { doctorId, date, time, reason } = payload || {};
  const doctor = mockDoctors.find((item) => String(item.id) === String(doctorId));
  if (!doctor) {
    throw new Error('Selected doctor was not found.');
  }
  if (!date || !time) {
    throw new Error('Please choose an appointment date and time slot.');
  }
  if (isSlotUnavailable(doctor.id, date, time)) {
    throw new Error('This time slot is no longer available. Please choose another slot.');
  }

  const nextId = mockAppointments.reduce((max, item) => Math.max(max, Number(item.id) || 0), 100) + 1;
  const queueNum = String(nextId - 75).padStart(3, '0');

  const created = {
    id: nextId,
    patientId: mockPatientProfile.id,
    patientName: mockPatientProfile.name,
    doctorId: doctor.id,
    doctorName: doctor.name,
    doctorSpecialty: doctor.specialty,
    departmentId: doctor.departmentId,
    departmentName: doctor.departmentName,
    clinicRoom: doctor.clinicRoom,
    date,
    time,
    timeLabel: resolveTimeLabel(time),
    status: 'Pending',
    reason: reason?.trim() || 'General consultation',
    createdBy: 'PATIENT',
    queueNumber: `Q-${queueNum}`,
    fee: doctor.fee,
  };

  mockAppointments.unshift(created);
  return clone(created);
}

export async function cancelAppointment(id) {
  if (!USE_MOCK) {
    const res = await api.patch(`/appointments/${id}/cancel`);
    return unwrap(res);
  }
  await wait();

  const appointment = mockAppointments.find((item) => String(item.id) === String(id));
  if (!appointment) {
    throw new Error('Appointment not found.');
  }
  if (appointment.status === 'Completed' || appointment.status === 'Cancelled') {
    throw new Error(`Cannot cancel an appointment that is already ${appointment.status.toLowerCase()}.`);
  }

  appointment.status = 'Cancelled';
  appointment.queueNumber = null;
  return clone(appointment);
}

export async function rescheduleAppointment(id, { date, time }) {
  if (!USE_MOCK) {
    const res = await api.patch(`/appointments/${id}/reschedule`, { date, time });
    return unwrap(res);
  }
  await wait();

  const appointment = mockAppointments.find((item) => String(item.id) === String(id));
  if (!appointment) {
    throw new Error('Appointment not found.');
  }
  if (appointment.status === 'Completed' || appointment.status === 'Cancelled') {
    throw new Error(`Cannot reschedule a ${appointment.status.toLowerCase()} appointment.`);
  }
  if (!date || !time) {
    throw new Error('Please choose a new date and time slot.');
  }
  if (isSlotUnavailable(appointment.doctorId, date, time, appointment.id)) {
    throw new Error('Selected slot is already booked. Please choose another time.');
  }

  appointment.date = date;
  appointment.time = time;
  appointment.timeLabel = resolveTimeLabel(time);
  appointment.status = 'Pending';
  return clone(appointment);
}

export async function getMedicalRecords(filters = {}) {
  if (!USE_MOCK) {
    const res = await api.get('/patients/me/records', { params: filters });
    return unwrap(res);
  }
  await wait();

  const { search = '', department = '' } = filters;
  const query = search.trim().toLowerCase();

  const filtered = mockMedicalRecords
    .filter((record) => {
      const matchesDept =
        !department || record.departmentName.toLowerCase() === department.toLowerCase();
      const matchesQuery =
        !query ||
        record.diagnosis.toLowerCase().includes(query) ||
        record.doctorName.toLowerCase().includes(query) ||
        record.departmentName.toLowerCase().includes(query) ||
        record.prescription.some((p) => p.drug.toLowerCase().includes(query));

      return matchesDept && matchesQuery;
    })
    .sort((a, b) => b.visitDate.localeCompare(a.visitDate));

  return clone(filtered);
}

export async function getMedicalRecordById(id) {
  if (!USE_MOCK) {
    const res = await api.get(`/patients/me/records/${id}`);
    return unwrap(res);
  }
  await wait();

  const record = mockMedicalRecords.find((item) => String(item.id) === String(id));
  if (!record) {
    throw new Error('Medical record not found.');
  }
  return clone(record);
}

export async function getPatientDashboard() {
  if (!USE_MOCK) {
    const res = await api.get('/patients/me/dashboard');
    return unwrap(res);
  }
  await wait();

  const upcoming = mockAppointments
    .filter(
      (appt) =>
        appt.status === 'Confirmed' || appt.status === 'Pending' || appt.status === 'Waiting'
    )
    .sort((a, b) => `${a.date} ${a.time}`.localeCompare(`${b.date} ${b.time}`));

  const completed = mockAppointments.filter((appt) => appt.status === 'Completed');
  const recentRecords = [...mockMedicalRecords].sort((a, b) =>
    b.visitDate.localeCompare(a.visitDate)
  );

  return clone({
    profile: mockPatientProfile,
    stats: {
      upcomingCount: upcoming.length,
      completedCount: completed.length,
      recordsCount: mockMedicalRecords.length,
    },
    nextAppointment: upcoming[0] || null,
    upcomingAppointments: upcoming.slice(0, 3),
    recentRecords: recentRecords.slice(0, 3),
  });
}
