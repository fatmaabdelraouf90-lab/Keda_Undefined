import api from '../api/axios';
import { mockApi } from '../mocks/core-admin.mock';

// change this to false when the backend is ready
const USE_MOCK = false;

// the backend always returns { success, data, message }, we only need data
const getData = (request) => request.then((res) => res.data.data);

const realApi = {
  getStats: () => getData(api.get('/admin/stats')),

  getDoctors: () => getData(api.get('/admin/doctors')),
  createDoctor: (data) => getData(api.post('/admin/doctors', data)),
  updateDoctor: (id, data) => getData(api.put(`/admin/doctors/${id}`, data)),
  deleteDoctor: (id) =>
    api.delete(`/admin/doctors/${id}`).then((res) => ({
      data: res.data.data,
      message: res.data.message,
    })),

  getDepartments: () => getData(api.get('/admin/departments')),
  createDepartment: (data) => getData(api.post('/admin/departments', data)),
  updateDepartment: (id, data) => getData(api.put(`/admin/departments/${id}`, data)),
  deleteDepartment: (id) => getData(api.delete(`/admin/departments/${id}`)),
};

const service = USE_MOCK ? mockApi : realApi;

export const getStats = service.getStats;
export const getDoctors = service.getDoctors;
export const createDoctor = service.createDoctor;
export const updateDoctor = service.updateDoctor;
export const deleteDoctor = service.deleteDoctor;
// departments always use the real API
export const getDepartments = realApi.getDepartments;
export const createDepartment = realApi.createDepartment;
export const updateDepartment = realApi.updateDepartment;
export const deleteDepartment = realApi.deleteDepartment;

// get a readable message from an error
export function getErrorMessage(err) {
  if (err.response && err.response.data && err.response.data.message) {
    return err.response.data.message;
  }
  return err.message || 'Something went wrong';
}
