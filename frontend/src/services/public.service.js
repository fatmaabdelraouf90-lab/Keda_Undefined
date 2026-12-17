import api from '../api/axios';

// the backend answers { success, data, message }: return data.data
const unwrap = (response) => response.data?.data ?? response.data;

export async function getDepartments() {
  const res = await api.get('/departments');
  return unwrap(res);
}

export async function getDoctors(filters = {}) {
  const res = await api.get('/doctors', { params: filters });
  return unwrap(res);
}

export async function getDoctorById(id) {
  const res = await api.get(`/doctors/${id}`);
  return unwrap(res);
}

export async function getDoctorAvailableDates(doctorId) {
  const res = await api.get(`/doctors/${doctorId}/available-dates`);
  return unwrap(res);
}

export async function getDoctorAvailableSlots(doctorId, date) {
  if (!date) return [];
  const res = await api.get(`/doctors/${doctorId}/slots`, { params: { date } });
  return unwrap(res);
}