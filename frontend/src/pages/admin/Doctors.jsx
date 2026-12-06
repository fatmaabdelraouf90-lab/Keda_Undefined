import { useEffect, useState } from 'react';
import AdminModal from '../../components/admin-core/AdminModal';
import {
  getDoctors,
  getDepartments,
  createDoctor,
  updateDoctor,
  deleteDoctor,
  getErrorMessage,
} from '../../services/admin-core.service';

const allDays = ['SAT', 'SUN', 'MON', 'TUE', 'WED', 'THU', 'FRI'];

const emptyForm = {
  name: '',
  email: '',
  password: '',
  phone: '',
  departmentId: '',
  specialty: '',
  bio: '',
  experienceYears: '',
  fee: '',
  photo: '',
  schedule: { days: ['SUN', 'MON', 'TUE'], from: '09:00', to: '15:00', slotMinutes: 30 },
};

function Doctors() {
  const [doctors, setDoctors] = useState([]);
  const [departments, setDepartments] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [message, setMessage] = useState('');

  const [search, setSearch] = useState('');
  const [departmentFilter, setDepartmentFilter] = useState('');

  const [showForm, setShowForm] = useState(false);
  const [editingId, setEditingId] = useState(null);
  const [form, setForm] = useState(emptyForm);
  const [errors, setErrors] = useState({});
  const [saving, setSaving] = useState(false);

  const [deleteTarget, setDeleteTarget] = useState(null);

  function loadData() {
    setLoading(true);
    setError('');
    Promise.all([getDoctors(), getDepartments()])
      .then(([doctorsData, departmentsData]) => {
        setDoctors(doctorsData);
        setDepartments(departmentsData);
      })
      .catch((err) => setError(getErrorMessage(err)))
      .finally(() => setLoading(false));
  }

  useEffect(() => {
    loadData();
  }, []);

  function showMessage(text) {
    setMessage(text);
    setTimeout(() => setMessage(''), 3000);
  }

  function openAdd() {
    setEditingId(null);
    setForm(emptyForm);
    setErrors({});
    setShowForm(true);
  }

  function openEdit(doctor) {
    setEditingId(doctor.id);
    // password stays empty when editing
    setForm({ ...emptyForm, ...doctor, password: '' });
    setErrors({});
    setShowForm(true);
  }

  function handleChange(e) {
    setForm({ ...form, [e.target.name]: e.target.value });
  }

  function handleScheduleChange(name, value) {
    setForm({ ...form, schedule: { ...form.schedule, [name]: value } });
  }

  function toggleDay(day) {
    const days = form.schedule.days;
    if (days.includes(day)) {
      handleScheduleChange('days', days.filter((d) => d !== day));
    } else {
      handleScheduleChange('days', [...days, day]);
    }
  }

  function validate() {
    const newErrors = {};

    if (form.name.trim() === '') newErrors.name = 'Name is required';

    if (!form.email.includes('@') || !form.email.includes('.')) {
      newErrors.email = 'Enter a valid email';
    }

    if (!editingId && form.password.length < 6) {
      newErrors.password = 'Password must be at least 6 characters';
    }
    if (editingId && form.password !== '' && form.password.length < 6) {
      newErrors.password = 'Password must be at least 6 characters';
    }

    if (form.departmentId === '') newErrors.departmentId = 'Choose a department';
    if (form.specialty.trim() === '') newErrors.specialty = 'Specialty is required';
    if (form.experienceYears === '' || Number(form.experienceYears) < 0) {
      newErrors.experienceYears = 'Enter the years of experience';
    }
    if (form.fee === '' || Number(form.fee) < 0) newErrors.fee = 'Enter the fee';
    if (form.schedule.days.length === 0) newErrors.days = 'Choose at least one day';
    if (form.schedule.from >= form.schedule.to) newErrors.time = 'End time must be after start time';

    return newErrors;
  }

  async function handleSubmit(e) {
    e.preventDefault();

    const newErrors = validate();
    setErrors(newErrors);
    if (Object.keys(newErrors).length > 0) return;

    const data = {
      ...form,
      departmentId: Number(form.departmentId),
      experienceYears: Number(form.experienceYears),
      fee: Number(form.fee),
      schedule: { ...form.schedule, slotMinutes: Number(form.schedule.slotMinutes) },
    };
    // do not send an empty password when editing
    if (data.password === '') delete data.password;

    setSaving(true);
    try {
      if (editingId) {
        await updateDoctor(editingId, data);
        showMessage('Doctor updated');
      } else {
        await createDoctor(data);
        showMessage('Doctor added');
      }
      setShowForm(false);
      loadData();
    } catch (err) {
      setErrors({ form: getErrorMessage(err) });
    }
    setSaving(false);
  }

  async function handleDelete() {
    try {
      await deleteDoctor(deleteTarget.id);
      showMessage('Doctor deleted');
      loadData();
    } catch (err) {
      showMessage(getErrorMessage(err));
    }
    setDeleteTarget(null);
  }

  // search and filter
  const visibleDoctors = doctors.filter((doctor) => {
    const text = search.toLowerCase();
    const matchesSearch =
      doctor.name.toLowerCase().includes(text) ||
      doctor.email.toLowerCase().includes(text) ||
      doctor.specialty.toLowerCase().includes(text);
    const matchesDepartment =
      departmentFilter === '' || String(doctor.departmentId) === departmentFilter;
    return matchesSearch && matchesDepartment;
  });

  const inputClass = 'w-full rounded border p-2 text-sm';
  const errorClass = 'mt-1 text-xs text-red-600';

  return (
    <div className="mx-auto max-w-6xl p-4 sm:p-6">
      <div className="mb-4 flex items-center justify-between">
        <h1 className="text-2xl font-semibold">Doctors</h1>
        <button onClick={openAdd} className="rounded bg-teal-700 px-4 py-2 text-white">
          Add doctor
        </button>
      </div>

      {message && <p className="mb-3 rounded bg-teal-50 p-2 text-sm text-teal-800">{message}</p>}

      <div className="mb-4 grid gap-3 sm:grid-cols-3">
        <input
          placeholder="Search by name, email or specialty"
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          className={`${inputClass} sm:col-span-2`}
        />
        <select
          value={departmentFilter}
          onChange={(e) => setDepartmentFilter(e.target.value)}
          className={inputClass}
        >
          <option value="">All departments</option>
          {departments.map((dep) => (
            <option key={dep.id} value={dep.id}>
              {dep.name}
            </option>
          ))}
        </select>
      </div>

      {loading && <p className="text-gray-500">Loading...</p>}

      {error && (
        <div>
          <p className="mb-3 text-red-600">{error}</p>
          <button onClick={loadData} className="rounded border px-4 py-2">
            Try again
          </button>
        </div>
      )}

      {!loading && !error && visibleDoctors.length === 0 && (
        <p className="text-gray-500">No doctors found.</p>
      )}

      {!loading && !error && visibleDoctors.length > 0 && (
        <div className="overflow-x-auto rounded-lg border bg-white">
          <table className="w-full min-w-[640px] text-left text-sm">
            <thead className="bg-gray-50 text-gray-600">
              <tr>
                <th className="p-3">Doctor</th>
                <th className="p-3">Department</th>
                <th className="p-3">Experience</th>
                <th className="p-3">Fee</th>
                <th className="p-3">Schedule</th>
                <th className="p-3"></th>
              </tr>
            </thead>
            <tbody>
              {visibleDoctors.map((doctor) => (
                <tr key={doctor.id} className="border-t">
                  <td className="p-3">
                    <p className="font-medium">{doctor.name}</p>
                    <p className="text-xs text-gray-500">{doctor.specialty}</p>
                    <p className="text-xs text-gray-500">{doctor.email}</p>
                  </td>
                  <td className="p-3">{doctor.departmentName}</td>
                  <td className="p-3">{doctor.experienceYears} years</td>
                  <td className="p-3">{doctor.fee} EGP</td>
                  <td className="p-3 text-xs">
                    {doctor.schedule.days.join(', ')}
                    <br />
                    {doctor.schedule.from} - {doctor.schedule.to}
                  </td>
                  <td className="whitespace-nowrap p-3">
                    <button onClick={() => openEdit(doctor)} className="mr-2 text-teal-700">
                      Edit
                    </button>
                    <button onClick={() => setDeleteTarget(doctor)} className="text-red-600">
                      Delete
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {showForm && (
        <AdminModal wide title={editingId ? 'Edit doctor' : 'Add doctor'} onClose={() => setShowForm(false)}>
          <form onSubmit={handleSubmit}>
            {errors.form && <p className="mb-3 rounded bg-red-50 p-2 text-sm text-red-600">{errors.form}</p>}

            <div className="grid gap-3 sm:grid-cols-2">
              <div>
                <label className="text-sm">Full name</label>
                <input name="name" value={form.name} onChange={handleChange} className={inputClass} />
                {errors.name && <p className={errorClass}>{errors.name}</p>}
              </div>

              <div>
                <label className="text-sm">Email</label>
                <input name="email" value={form.email} onChange={handleChange} className={inputClass} />
                {errors.email && <p className={errorClass}>{errors.email}</p>}
              </div>

              <div>
                <label className="text-sm">{editingId ? 'New password (optional)' : 'Password'}</label>
                <input
                  type="password"
                  name="password"
                  value={form.password}
                  onChange={handleChange}
                  className={inputClass}
                />
                {errors.password && <p className={errorClass}>{errors.password}</p>}
              </div>

              <div>
                <label className="text-sm">Phone</label>
                <input name="phone" value={form.phone} onChange={handleChange} className={inputClass} />
              </div>

              <div>
                <label className="text-sm">Department</label>
                <select
                  name="departmentId"
                  value={form.departmentId}
                  onChange={handleChange}
                  className={inputClass}
                >
                  <option value="">Choose department</option>
                  {departments.map((dep) => (
                    <option key={dep.id} value={dep.id}>
                      {dep.name}
                    </option>
                  ))}
                </select>
                {errors.departmentId && <p className={errorClass}>{errors.departmentId}</p>}
              </div>

              <div>
                <label className="text-sm">Specialty</label>
                <input name="specialty" value={form.specialty} onChange={handleChange} className={inputClass} />
                {errors.specialty && <p className={errorClass}>{errors.specialty}</p>}
              </div>

              <div>
                <label className="text-sm">Years of experience</label>
                <input
                  type="number"
                  name="experienceYears"
                  value={form.experienceYears}
                  onChange={handleChange}
                  className={inputClass}
                />
                {errors.experienceYears && <p className={errorClass}>{errors.experienceYears}</p>}
              </div>

              <div>
                <label className="text-sm">Fee (EGP)</label>
                <input type="number" name="fee" value={form.fee} onChange={handleChange} className={inputClass} />
                {errors.fee && <p className={errorClass}>{errors.fee}</p>}
              </div>

              <div className="sm:col-span-2">
                <label className="text-sm">Photo URL (optional)</label>
                <input name="photo" value={form.photo} onChange={handleChange} className={inputClass} />
              </div>

              <div className="sm:col-span-2">
                <label className="text-sm">Bio</label>
                <textarea name="bio" rows="2" value={form.bio} onChange={handleChange} className={inputClass} />
              </div>
            </div>

            <p className="mb-2 mt-4 text-sm font-medium">Weekly schedule</p>
            <div className="mb-2 flex flex-wrap gap-2">
              {allDays.map((day) => (
                <button
                  type="button"
                  key={day}
                  onClick={() => toggleDay(day)}
                  className={`rounded border px-3 py-1 text-sm ${
                    form.schedule.days.includes(day) ? 'bg-teal-700 text-white' : 'bg-white'
                  }`}
                >
                  {day}
                </button>
              ))}
            </div>
            {errors.days && <p className={errorClass}>{errors.days}</p>}

            <div className="mt-3 grid grid-cols-3 gap-3">
              <div>
                <label className="text-sm">From</label>
                <input
                  type="time"
                  value={form.schedule.from}
                  onChange={(e) => handleScheduleChange('from', e.target.value)}
                  className={inputClass}
                />
              </div>
              <div>
                <label className="text-sm">To</label>
                <input
                  type="time"
                  value={form.schedule.to}
                  onChange={(e) => handleScheduleChange('to', e.target.value)}
                  className={inputClass}
                />
              </div>
              <div>
                <label className="text-sm">Slot (minutes)</label>
                <select
                  value={form.schedule.slotMinutes}
                  onChange={(e) => handleScheduleChange('slotMinutes', e.target.value)}
                  className={inputClass}
                >
                  <option value="15">15</option>
                  <option value="20">20</option>
                  <option value="30">30</option>
                  <option value="45">45</option>
                  <option value="60">60</option>
                </select>
              </div>
            </div>
            {errors.time && <p className={errorClass}>{errors.time}</p>}

            <div className="mt-5 flex justify-end gap-2">
              <button type="button" onClick={() => setShowForm(false)} className="rounded border px-4 py-2">
                Cancel
              </button>
              <button type="submit" disabled={saving} className="rounded bg-teal-700 px-4 py-2 text-white">
                {saving ? 'Saving...' : 'Save'}
              </button>
            </div>
          </form>
        </AdminModal>
      )}

      {deleteTarget && (
        <AdminModal title="Delete doctor" onClose={() => setDeleteTarget(null)}>
          <p className="mb-4 text-sm">
            Are you sure you want to delete {deleteTarget.name}? Their account will be deleted too.
          </p>
          <div className="flex justify-end gap-2">
            <button onClick={() => setDeleteTarget(null)} className="rounded border px-4 py-2">
              Cancel
            </button>
            <button onClick={handleDelete} className="rounded bg-red-600 px-4 py-2 text-white">
              Delete
            </button>
          </div>
        </AdminModal>
      )}
    </div>
  );
}

export default Doctors;
