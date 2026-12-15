
import api from '../api/axios';

// Return the actual API data, not the Axios response wrapper.
const getData = (res) => res.data.data;

// Patient profile
export async function getPatientProfile() {
  const res = await api.get('/patients/me');
  return getData(res);
}

export async function updatePatientProfile(payload) {
  const res = await api.put('/patients/me', payload);
  return getData(res);
}

// Patient appointments
export async function getMyAppointments(filters = {}) {
  const res = await api.get('/appointments/my', {
    params: {
      status: filters.status || 'All',
      timeframe: filters.timeframe || 'all',
      search: filters.search || '',
    },
  });

  return getData(res);
}

export async function getAppointmentById(id) {
  const res = await api.get(`/appointments/${id}`);
  return getData(res);
}

export async function bookAppointment(payload) {
  const res = await api.post('/appointments', {
    doctorId: payload.doctorId,
    date: payload.date,
    time: payload.time,
    reason: payload.reason || '',
  });

  return getData(res);
}

export async function cancelAppointment(id) {
  const res = await api.patch(`/appointments/${id}/cancel`);
  return getData(res);
}

export async function rescheduleAppointment(id, { date, time }) {
  const res = await api.patch(`/appointments/${id}/reschedule`, {
    date,
    time,
  });

  return getData(res);
}

// Medical records
export async function getMedicalRecords(filters = {}) {
  const res = await api.get('/patients/me/records', {
    params: {
      search: filters.search || '',
      department: filters.department || '',
    },
  });

  return getData(res);
}

export async function getMedicalRecordById(id) {
  const res = await api.get(`/patients/me/records/${id}`);
  return getData(res);
}

// Patient dashboard
export async function getPatientDashboard() {
  const res = await api.get('/patients/me/dashboard');
  return getData(res);
}
