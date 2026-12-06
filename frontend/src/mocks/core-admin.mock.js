// fake data for the admin pages (used while the backend is not ready)

const wait = (ms = 300) => new Promise((resolve) => setTimeout(resolve, ms));

let departments = [
  { id: 1, name: 'Cardiology', description: 'Heart and blood vessels', icon: 'heart' },
  { id: 2, name: 'Pediatrics', description: 'Children and teenagers', icon: 'baby' },
  { id: 3, name: 'Orthopedics', description: 'Bones and joints', icon: 'bone' },
  { id: 4, name: 'Dermatology', description: 'Skin and hair', icon: 'skin' },
  { id: 5, name: 'Neurology', description: 'Brain and nerves', icon: 'brain' },
];

let doctors = [
  {
    id: 1, name: 'Dr. Ahmed Hassan', email: 'doctor1@hospital.com', phone: '01012345601',
    departmentId: 1, specialty: 'Heart surgery', bio: '', experienceYears: 12, fee: 400, photo: '',
    schedule: { days: ['SAT', 'MON', 'WED'], from: '09:00', to: '15:00', slotMinutes: 30 },
  },
  {
    id: 2, name: 'Dr. Sara Ibrahim', email: 'doctor2@hospital.com', phone: '01012345602',
    departmentId: 2, specialty: 'Child care', bio: '', experienceYears: 8, fee: 250, photo: '',
    schedule: { days: ['SUN', 'TUE', 'THU'], from: '10:00', to: '16:00', slotMinutes: 30 },
  },
  {
    id: 3, name: 'Dr. Omar Khaled', email: 'doctor3@hospital.com', phone: '01012345603',
    departmentId: 3, specialty: 'Sports injuries', bio: '', experienceYears: 15, fee: 450, photo: '',
    schedule: { days: ['SAT', 'SUN', 'TUE'], from: '12:00', to: '18:00', slotMinutes: 20 },
  },
  {
    id: 4, name: 'Dr. Mona Adel', email: 'doctor4@hospital.com', phone: '01012345604',
    departmentId: 4, specialty: 'Skin allergy', bio: '', experienceYears: 6, fee: 300, photo: '',
    schedule: { days: ['MON', 'WED', 'THU'], from: '09:00', to: '15:00', slotMinutes: 30 },
  },
  {
    id: 5, name: 'Dr. Youssef Nabil', email: 'doctor5@hospital.com', phone: '01012345605',
    departmentId: 5, specialty: 'Migraine', bio: '', experienceYears: 10, fee: 500, photo: '',
    schedule: { days: ['SUN', 'WED'], from: '09:00', to: '14:00', slotMinutes: 45 },
  },
  {
    id: 6, name: 'Dr. Heba Mostafa', email: 'doctor6@hospital.com', phone: '01012345606',
    departmentId: 1, specialty: 'Heart check-ups', bio: '', experienceYears: 7, fee: 350, photo: '',
    schedule: { days: ['TUE', 'THU', 'SAT'], from: '11:00', to: '17:00', slotMinutes: 30 },
  },
];

let nextDoctorId = 7;
let nextDepartmentId = 6;

// the backend sends departmentName with every doctor, so we add it here too
function addDepartmentName(doctor) {
  const dep = departments.find((d) => d.id === doctor.departmentId);
  return { ...doctor, departmentName: dep ? dep.name : '' };
}

function fail(message) {
  return Promise.reject(new Error(message));
}

export const mockApi = {
  async getStats() {
    await wait();
    return {
      doctors: doctors.length,
      patients: 10,
      appointments: 20,
      today: 5,
      appointmentsByDay: [
        { day: 'Sat', count: 9 },
        { day: 'Sun', count: 14 },
        { day: 'Mon', count: 11 },
        { day: 'Tue', count: 16 },
        { day: 'Wed', count: 12 },
        { day: 'Thu', count: 18 },
        { day: 'Fri', count: 7 },
      ],
      appointmentsByStatus: { PENDING: 6, CONFIRMED: 8, COMPLETED: 4, CANCELLED: 2 },
    };
  },

  async getDoctors() {
    await wait();
    return doctors.map(addDepartmentName);
  },

  async createDoctor(data) {
    await wait();
    const emailUsed = doctors.some((d) => d.email.toLowerCase() === data.email.toLowerCase());
    if (emailUsed) return fail('This email is already used');
    const doctor = { ...data, id: nextDoctorId++ };
    delete doctor.password;
    doctors.push(doctor);
    return addDepartmentName(doctor);
  },

  async updateDoctor(id, data) {
    await wait();
    const emailUsed = doctors.some((d) => d.id !== id && d.email.toLowerCase() === data.email.toLowerCase());
    if (emailUsed) return fail('This email is already used');
    const doctor = { ...data, id };
    delete doctor.password;
    doctors = doctors.map((d) => (d.id === id ? doctor : d));
    return addDepartmentName(doctor);
  },

  async deleteDoctor(id) {
    await wait();
    doctors = doctors.filter((d) => d.id !== id);
    return null;
  },

  async getDepartments() {
    await wait();
    return departments.map((dep) => ({
      ...dep,
      doctorsCount: doctors.filter((d) => d.departmentId === dep.id).length,
    }));
  },

  async createDepartment(data) {
    await wait();
    const nameUsed = departments.some((d) => d.name.toLowerCase() === data.name.toLowerCase());
    if (nameUsed) return fail('A department with this name already exists');
    const department = { ...data, id: nextDepartmentId++ };
    departments.push(department);
    return department;
  },

  async updateDepartment(id, data) {
    await wait();
    const nameUsed = departments.some((d) => d.id !== id && d.name.toLowerCase() === data.name.toLowerCase());
    if (nameUsed) return fail('A department with this name already exists');
    const department = { ...data, id };
    departments = departments.map((d) => (d.id === id ? department : d));
    return department;
  },

  async deleteDepartment(id) {
    await wait();
    const hasDoctors = doctors.some((d) => d.departmentId === id);
    if (hasDoctors) return fail('This department still has doctors');
    departments = departments.filter((d) => d.id !== id);
    return null;
  },
};
