import api from '../api/axios';
import { mockApi } from '../mocks/ops-admin.mock';

// change this to false when the backend is ready
const USE_MOCK = true;

// the backend always returns { success, data, message }, we only need data
const getData = (request) => request.then((res) => res.data.data);

// NOTE: ask Rafat to confirm these endpoints before switching USE_MOCK to false
const realApi = {
  getPatients: () => getData(api.get('/admin/patients')),

  getAppointments: () => getData(api.get('/admin/appointments')),
  updateAppointmentStatus: (id, status) =>
    getData(api.put(`/admin/appointments/${id}/status`, { status })),

  getBookedTimes: (doctorId, date) =>
    getData(api.get('/admin/appointments/booked-times', { params: { doctorId, date } })),
  createReceptionBooking: (data) => getData(api.post('/admin/reception/bookings', data)),
};

const service = USE_MOCK ? mockApi : realApi;

export const getPatients = service.getPatients;
export const getAppointments = service.getAppointments;
export const updateAppointmentStatus = service.updateAppointmentStatus;
export const getBookedTimes = service.getBookedTimes;
export const createReceptionBooking = service.createReceptionBooking;
