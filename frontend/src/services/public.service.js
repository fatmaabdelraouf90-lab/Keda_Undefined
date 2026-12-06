import api from '../api/axios';
import {
  mockAppointmentDates,
  mockAppointments,
  mockDepartments,
  mockDoctorBookedSlots,
  mockDoctors,
  mockTimeSlots,
} from '../mocks/patient.mock';

// Single Mock/API switching flag for the public and patient services layer.
export const USE_MOCK = true;

const MOCK_DELAY_MS = 180;

const wait = (ms = MOCK_DELAY_MS) => new Promise((resolve) => setTimeout(resolve, ms));
const clone = (value) => JSON.parse(JSON.stringify(value));
const unwrap = (response) => response.data?.data ?? response.data;

const DAY_CODES = ['SUN', 'MON', 'TUE', 'WED', 'THU', 'FRI', 'SAT'];

function getDayCode(dateStr) {
  const known = mockAppointmentDates.find((item) => item.date === dateStr);
  if (known) return known.dayCode;
  const parsed = new Date(`${dateStr}T00:00:00`);
  if (Number.isNaN(parsed.getTime())) return null;
  return DAY_CODES[parsed.getDay()];
}

function isSlotBooked(doctorId, date, time) {
  const bookedByOthers = mockDoctorBookedSlots.some(
    (slot) => String(slot.doctorId) === String(doctorId) && slot.date === date && slot.time === time
  );
  if (bookedByOthers) return true;

  return mockAppointments.some(
    (appt) =>
      String(appt.doctorId) === String(doctorId) &&
      appt.date === date &&
      appt.time === time &&
      appt.status !== 'Cancelled'
  );
}

function buildDoctorSlots(doctor, date) {
  const dayCode = getDayCode(date);
  if (!dayCode || !doctor.workDays.includes(dayCode)) {
    return [];
  }

  return mockTimeSlots
    .filter((slot) => slot.time >= doctor.startTime && slot.time < doctor.endTime)
    .map((slot) => ({
      time: slot.time,
      label: slot.label,
      available: !isSlotBooked(doctor.id, date, slot.time),
    }));
}

export async function getDepartments() {
  if (!USE_MOCK) {
    const res = await api.get('/departments');
    return unwrap(res);
  }
  await wait();
  return clone(mockDepartments);
}

export async function getDoctors(filters = {}) {
  if (!USE_MOCK) {
    const res = await api.get('/doctors', { params: filters });
    return unwrap(res);
  }
  await wait();

  const { search = '', departmentId = '', specialty = '' } = filters;
  const query = search.trim().toLowerCase();

  const list = mockDoctors.filter((doctor) => {
    const matchesDepartment =
      !departmentId || String(doctor.departmentId) === String(departmentId);
    const matchesSpecialty =
      !specialty || doctor.specialty.toLowerCase() === specialty.trim().toLowerCase();
    const matchesQuery =
      !query ||
      doctor.name.toLowerCase().includes(query) ||
      doctor.specialty.toLowerCase().includes(query) ||
      doctor.departmentName.toLowerCase().includes(query);

    return matchesDepartment && matchesSpecialty && matchesQuery;
  });

  return clone(list);
}

export async function getDoctorById(id) {
  if (!USE_MOCK) {
    const res = await api.get(`/doctors/${id}`);
    return unwrap(res);
  }
  await wait();

  const doctor = mockDoctors.find((item) => String(item.id) === String(id));
  if (!doctor) {
    throw new Error('Doctor not found.');
  }

  const department = mockDepartments.find((dept) => dept.id === doctor.departmentId) || null;
  return clone({ ...doctor, department });
}

export async function getDoctorAvailableDates(doctorId) {
  if (!USE_MOCK) {
    const res = await api.get(`/doctors/${doctorId}/available-dates`);
    return unwrap(res);
  }
  await wait();

  const doctor = mockDoctors.find((item) => String(item.id) === String(doctorId));
  if (!doctor) {
    throw new Error('Doctor not found.');
  }

  const dates = mockAppointmentDates
    .filter((entry) => doctor.workDays.includes(entry.dayCode))
    .map((entry) => {
      const slots = buildDoctorSlots(doctor, entry.date);
      const availableCount = slots.filter((slot) => slot.available).length;
      return {
        ...entry,
        availableCount,
      };
    });

  return clone(dates);
}

export async function getDoctorAvailableSlots(doctorId, date) {
  if (!USE_MOCK) {
    const res = await api.get(`/doctors/${doctorId}/slots`, { params: { date } });
    return unwrap(res);
  }
  await wait();

  if (!date) {
    return [];
  }

  const doctor = mockDoctors.find((item) => String(item.id) === String(doctorId));
  if (!doctor) {
    throw new Error('Doctor not found.');
  }

  return clone(buildDoctorSlots(doctor, date));
}
