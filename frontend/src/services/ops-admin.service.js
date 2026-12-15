import api from '../api/axios';

// the backend always returns { success, data, message }, we only need data
const getData = (request) => request.then((res) => res.data.data);

// ---------- patients ----------
export const getPatients = () => getData(api.get('/admin/patients'));

export const updatePatient = (id, data) => getData(api.put(`/admin/patients/${id}`, data));

// disable / enable the patient account
export const setPatientActive = (id, active) =>
  getData(api.patch(`/admin/patients/${id}`, { active }));

// ---------- appointments ----------
// filters (all optional): { date: '2026-12-08', doctorId: 1, status: 'PENDING' }
export const getAppointments = (filters = {}) => {
  const params = {};
  if (filters.date) params.date = filters.date;
  if (filters.doctorId) params.doctorId = filters.doctorId;
  if (filters.status && filters.status !== 'ALL') params.status = filters.status;
  return getData(api.get('/admin/appointments', { params }));
};

export const updateAppointmentStatus = (id, status) =>
  getData(api.put(`/admin/appointments/${id}/status`, { status }));

// ---------- reception ----------
export const getBookedTimes = (doctorId, date) =>
  getData(api.get('/admin/appointments/booked-times', { params: { doctorId, date } }));

export const createReceptionBooking = (data) =>
  getData(api.post('/admin/reception/bookings', data));
