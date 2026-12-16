import api from "../api/axios";
import * as mock from "../mocks/doctor.mock";

// ===== change this line only to switch between mock and the real API =====
const USE_MOCK = false;
// ==========================================================================

const wait = (data, ms = 300) =>
  new Promise((resolve) => setTimeout(() => resolve(structuredClone(data)), ms));

// local copy so edits stay while moving between pages (mock mode only)
let appointmentsDb = structuredClone(mock.appointments);

// the pages show "Pending", the backend uses "PENDING"
const toLabel = (status) =>
  status ? status.charAt(0).toUpperCase() + status.slice(1).toLowerCase() : status;
const toApiStatus = (status) => status.toUpperCase();
const fixAppointment = (a) => ({ ...a, status: toLabel(a.status) });

// the backend answers { success, data, message }, so every real call returns data.data

export async function getDashboard() {
  if (USE_MOCK) {
    const today = new Date().toISOString().slice(0, 10);
    const todayList = appointmentsDb.filter((a) => a.date === today);
    return wait({
      stats: {
        total: todayList.length,
        pending: todayList.filter((a) => a.status === "Pending").length,
        completed: todayList.filter((a) => a.status === "Completed").length,
        cancelled: todayList.filter((a) => a.status === "Cancelled").length,
      },
      todayAppointments: todayList,
    });
  }
  const { data } = await api.get("/doctor/dashboard");
  const result = data.data;
  return { ...result, todayAppointments: (result.todayAppointments || []).map(fixAppointment) };
}

export async function getAppointments(status = "all") {
  if (USE_MOCK) {
    const list = status === "all" ? appointmentsDb : appointmentsDb.filter((a) => a.status === status);
    return wait(list);
  }
  const apiStatus = status === "all" ? "all" : toApiStatus(status);
  const { data } = await api.get("/doctor/appointments", { params: { status: apiStatus } });
  return (data.data || []).map(fixAppointment);
}

export async function updateAppointmentStatus(id, status) {
  if (USE_MOCK) {
    appointmentsDb = appointmentsDb.map((a) => (a.id === id ? { ...a, status } : a));
    return wait(appointmentsDb.find((a) => a.id === id));
  }
  const { data } = await api.patch(`/doctor/appointments/${id}/status`, { status: toApiStatus(status) });
  return fixAppointment(data.data);
}

export async function getPatientRecord(patientId) {
  if (USE_MOCK) return wait(mock.patientRecords[patientId] ?? null);
  const { data } = await api.get(`/doctor/patients/${patientId}`);
  return data.data;
}

export async function getPatientsList() {
  if (USE_MOCK) {
    return wait(Object.values(mock.patientRecords).map((p) => ({ id: p.id, name: p.name })));
  }
  const { data } = await api.get("/doctor/patients");
  return data.data;
}

export async function savePrescription(payload) {
  // payload: { appointmentId, patientId, diagnosis, notes, medicines: [{ name, dose, frequency, duration }] }
  if (USE_MOCK) return wait({ ok: true, id: Date.now(), ...payload });
  const { data } = await api.post("/doctor/records", payload);
  return data.data;
}

export async function getSchedule() {
  // [{ day: "Sunday", active: true, from: "09:00", to: "15:00" }, ... 7 days]
  const { data } = await api.get("/doctor/schedule");
  return data.data;
}

export async function saveSchedule(days) {
  const { data } = await api.put("/doctor/schedule", days);
  return data.data;
}

export async function getProfile() {
  const { data } = await api.get("/doctor/profile");
  return data.data;
}

export async function updateProfile(payload) {
  const { data } = await api.put("/doctor/profile", payload);
  return data.data;
}

// the message the backend sent, or a general one
export function getErrorMessage(err, fallback = "Something went wrong. Please try again.") {
  return err?.response?.data?.message || fallback;
}
