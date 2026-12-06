import api from "../api/axios";
import * as mock from "../mocks/doctor.mock";

// ===== غيّري السطر ده بس للتبديل بين mock والـ API =====
const USE_MOCK = true;
// =========================================================

const wait = (data, ms = 300) =>
  new Promise((resolve) => setTimeout(() => resolve(structuredClone(data)), ms));

// نسخة محلية عشان التعديلات تفضل شغالة وانتي بتتنقلي بين الصفحات
let appointmentsDb = structuredClone(mock.appointments);
let scheduleDb = structuredClone(mock.schedule);
let profileDb = structuredClone(mock.doctorProfile);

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
  return data;
}

export async function getAppointments(status = "all") {
  if (USE_MOCK) {
    const list = status === "all" ? appointmentsDb : appointmentsDb.filter((a) => a.status === status);
    return wait(list);
  }
  const { data } = await api.get("/doctor/appointments", { params: { status } });
  return data;
}

export async function updateAppointmentStatus(id, status) {
  if (USE_MOCK) {
    appointmentsDb = appointmentsDb.map((a) => (a.id === id ? { ...a, status } : a));
    return wait(appointmentsDb.find((a) => a.id === id));
  }
  const { data } = await api.patch(`/doctor/appointments/${id}/status`, { status });
  return data;
}

export async function getPatientRecord(patientId) {
  if (USE_MOCK) return wait(mock.patientRecords[patientId] ?? null);
  const { data } = await api.get(`/doctor/patients/${patientId}`);
  return data;
}

export async function savePrescription(payload) {
  // payload: { patientId, diagnosis, notes, medicines: [{ name, dose, frequency, duration }] }
  if (USE_MOCK) return wait({ ok: true, id: Date.now(), ...payload });
  const { data } = await api.post("/doctor/prescriptions", payload);
  return data;
}

export async function getSchedule() {
  if (USE_MOCK) return wait(scheduleDb);
  const { data } = await api.get("/doctor/schedule");
  return data;
}

export async function saveSchedule(newSchedule) {
  if (USE_MOCK) {
    scheduleDb = structuredClone(newSchedule);
    return wait(scheduleDb);
  }
  const { data } = await api.put("/doctor/schedule", newSchedule);
  return data;
}

export async function getProfile() {
  if (USE_MOCK) return wait(profileDb);
  const { data } = await api.get("/doctor/profile");
  return data;
}

export async function updateProfile(payload) {
  if (USE_MOCK) {
    profileDb = { ...profileDb, ...payload };
    return wait(profileDb);
  }
  const { data } = await api.put("/doctor/profile", payload);
  return data;
}
export async function getPatientsList() {
  if (USE_MOCK) {
    return wait(Object.values(mock.patientRecords).map((p) => ({ id: p.id, name: p.name })));
  }
  const { data } = await api.get("/doctor/patients");
  return data;
}