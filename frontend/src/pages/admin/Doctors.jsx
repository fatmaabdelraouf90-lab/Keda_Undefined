import { useCallback, useEffect, useMemo, useState } from 'react';
import {
  AlertCircle,
  CheckCircle2,
  Info,
  Pencil,
  Plus,
  RefreshCw,
  Search,
  Trash2,
  X,
} from 'lucide-react';
import AdminModal from '../../components/admin-core/AdminModal';
import Button from '../../components/common/Button';
import DataTable from '../../components/common/DataTable';
import EmptyState from '../../components/common/EmptyState';
import Input from '../../components/common/Input';
import Loader from '../../components/common/Loader';
import Select from '../../components/common/Select';
import {
  getDoctors,
  getDepartments,
  createDoctor,
  updateDoctor,
  deleteDoctor,
  getErrorMessage,
} from '../../services/admin-core.service';

const ALL_DAYS = ['SAT', 'SUN', 'MON', 'TUE', 'WED', 'THU', 'FRI'];
const SLOT_OPTIONS = [
  { value: '15', label: '15 min' },
  { value: '20', label: '20 min' },
  { value: '30', label: '30 min' },
  { value: '45', label: '45 min' },
  { value: '60', label: '60 min' },
];

const EMPTY_FORM = {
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

function normalizeSchedule(doctor) {
  const days = Array.isArray(doctor?.schedule?.days)
    ? doctor.schedule.days
    : Array.isArray(doctor?.workDays)
      ? doctor.workDays
      : ['SUN', 'MON', 'TUE'];
  const rawFrom = doctor?.schedule?.from ?? doctor?.startTime ?? '09:00';
  const rawTo = doctor?.schedule?.to ?? doctor?.endTime ?? '15:00';
  const slotMinutes = Number(doctor?.schedule?.slotMinutes ?? doctor?.slotMinutes ?? 30);

  return {
    days: [...days],
    from: String(rawFrom).slice(0, 5),
    to: String(rawTo).slice(0, 5),
    slotMinutes: slotMinutes > 0 ? slotMinutes : 30,
  };
}

function DoctorAvatar({ name, photo }) {
  const [imgFailed, setImgFailed] = useState(false);
  const initial = (name || 'D').trim().charAt(0).toUpperCase();

  if (photo && !imgFailed) {
    return (
      <img
        src={photo}
        alt={name || 'Doctor'}
        onError={() => setImgFailed(true)}
        className="h-10 w-10 shrink-0 rounded-full object-cover object-top ring-1 ring-[#e4e7df]"
      />
    );
  }

  return (
    <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-[#e7eee5] text-sm font-bold text-forest">
      {initial}
    </span>
  );
}

function Doctors() {
  const [doctors, setDoctors] = useState([]);
  const [departments, setDepartments] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState(null); // { type: 'success' | 'warning' | 'error', text: string }

  const [search, setSearch] = useState('');
  const [departmentFilter, setDepartmentFilter] = useState('');

  const [showForm, setShowForm] = useState(false);
  const [editingId, setEditingId] = useState(null);
  const [form, setForm] = useState(EMPTY_FORM);
  const [errors, setErrors] = useState({});
  const [saving, setSaving] = useState(false);

  const [deleteTarget, setDeleteTarget] = useState(null);
  const [deleting, setDeleting] = useState(false);

  const loadData = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const [doctorsData, departmentsData] = await Promise.all([
        getDoctors(),
        getDepartments(),
      ]);
      setDoctors(Array.isArray(doctorsData) ? doctorsData : []);
      setDepartments(Array.isArray(departmentsData) ? departmentsData : []);
    } catch (err) {
      setError(getErrorMessage(err));
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadData();
  }, [loadData]);

  function showNotice(text, type = 'success') {
    setNotice({ text, type });
  }

  function openAdd() {
    setEditingId(null);
    setForm({
      ...EMPTY_FORM,
      schedule: { ...EMPTY_FORM.schedule, days: [...EMPTY_FORM.schedule.days] },
    });
    setErrors({});
    setShowForm(true);
  }

  function openEdit(doctor) {
    setEditingId(doctor.id);
    setForm({
      name: doctor.name ?? '',
      email: doctor.email ?? '',
      password: '',
      phone: doctor.phone ?? '',
      departmentId: doctor.departmentId != null ? String(doctor.departmentId) : '',
      specialty: doctor.specialty ?? '',
      bio: doctor.bio ?? '',
      experienceYears: doctor.experienceYears != null ? String(doctor.experienceYears) : '',
      fee: doctor.fee != null ? String(doctor.fee) : '',
      photo: doctor.photo ?? '',
      schedule: normalizeSchedule(doctor),
    });
    setErrors({});
    setShowForm(true);
  }

  function handleChange(e) {
    const { name, value } = e.target;
    setForm((prev) => ({ ...prev, [name]: value }));
  }

  function handleScheduleChange(name, value) {
    setForm((prev) => ({
      ...prev,
      schedule: { ...prev.schedule, [name]: value },
    }));
  }

  function toggleDay(day) {
    setForm((prev) => {
      const days = prev.schedule.days;
      const nextDays = days.includes(day)
        ? days.filter((d) => d !== day)
        : [...days, day];
      return {
        ...prev,
        schedule: { ...prev.schedule, days: nextDays },
      };
    });
  }

  function validate() {
    const newErrors = {};

    if (!form.name.trim()) newErrors.name = 'Name is required';

    const email = form.email.trim();
    if (!email || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
      newErrors.email = 'Enter a valid email address';
    }

    if (!editingId && form.password.length < 6) {
      newErrors.password = 'Password must be at least 6 characters';
    }
    if (editingId && form.password !== '' && form.password.length < 6) {
      newErrors.password = 'Password must be at least 6 characters';
    }

    if (!form.departmentId) newErrors.departmentId = 'Choose a department';
    if (!form.specialty.trim()) newErrors.specialty = 'Specialty is required';

    if (form.experienceYears === '' || Number(form.experienceYears) < 0 || Number.isNaN(Number(form.experienceYears))) {
      newErrors.experienceYears = 'Enter valid years of experience (0 or more)';
    }

    if (form.fee === '' || Number(form.fee) < 0 || Number.isNaN(Number(form.fee))) {
      newErrors.fee = 'Enter a valid consultation fee (0 or more)';
    }

    if (!form.schedule.days.length) newErrors.days = 'Choose at least one working day';

    if (!form.schedule.from || !form.schedule.to || form.schedule.from >= form.schedule.to) {
      newErrors.time = 'End time must be after start time';
    }

    return newErrors;
  }

  async function handleSubmit(e) {
    e.preventDefault();

    const newErrors = validate();
    setErrors(newErrors);
    if (Object.keys(newErrors).length > 0) return;

    const payload = {
      name: form.name.trim(),
      email: form.email.trim(),
      phone: form.phone.trim(),
      departmentId: Number(form.departmentId),
      specialty: form.specialty.trim(),
      bio: form.bio.trim(),
      experienceYears: Number(form.experienceYears),
      fee: Number(form.fee),
      photo: form.photo.trim(),
      schedule: {
        days: form.schedule.days,
        from: form.schedule.from,
        to: form.schedule.to,
        slotMinutes: Number(form.schedule.slotMinutes),
      },
    };

    if (form.password.trim() !== '') {
      payload.password = form.password;
    }

    setSaving(true);
    try {
      if (editingId) {
        await updateDoctor(editingId, payload);
        showNotice('Doctor updated successfully', 'success');
      } else {
        await createDoctor(payload);
        showNotice('Doctor added successfully', 'success');
      }
      setShowForm(false);
      await loadData();
    } catch (err) {
      setErrors({ form: getErrorMessage(err) });
    } finally {
      setSaving(false);
    }
  }

  async function handleDelete() {
    if (!deleteTarget) return;
    setDeleting(true);
    try {
      const result = await deleteDoctor(deleteTarget.id);
      const backendMessage =
        result && typeof result === 'object' ? result.message : '';
      const displayMessage = backendMessage || 'Doctor deleted';
      const isDeactivated = /disabled|deactivated/i.test(displayMessage);

      showNotice(displayMessage, isDeactivated ? 'warning' : 'success');
      setDeleteTarget(null);
      await loadData();
    } catch (err) {
      showNotice(getErrorMessage(err), 'error');
      setDeleteTarget(null);
    } finally {
      setDeleting(false);
    }
  }

  const visibleDoctors = useMemo(() => {
    const query = search.trim().toLowerCase();
    return doctors.filter((doctor) => {
      const name = (doctor.name ?? '').toLowerCase();
      const email = (doctor.email ?? '').toLowerCase();
      const specialty = (doctor.specialty ?? '').toLowerCase();
      const deptName = (doctor.departmentName ?? '').toLowerCase();

      const matchesSearch =
        !query ||
        name.includes(query) ||
        email.includes(query) ||
        specialty.includes(query) ||
        deptName.includes(query);

      const matchesDepartment =
        departmentFilter === '' ||
        String(doctor.departmentId ?? '') === departmentFilter;

      return matchesSearch && matchesDepartment;
    });
  }, [doctors, search, departmentFilter]);

  const departmentOptions = useMemo(
    () => [
      { value: '', label: 'All departments' },
      ...departments.map((dep) => ({
        value: String(dep.id),
        label: dep.name,
      })),
    ],
    [departments]
  );

  const formDepartmentOptions = useMemo(
    () => [
      { value: '', label: 'Choose department' },
      ...departments.map((dep) => ({
        value: String(dep.id),
        label: dep.name,
      })),
    ],
    [departments]
  );

  const columns = [
    {
      key: 'doctor',
      label: 'Doctor',
      render: (doctor) => (
        <div className="flex items-center gap-3">
          <DoctorAvatar name={doctor.name} photo={doctor.photo} />
          <div className="min-w-0">
            <p className="font-semibold text-charcoal">{doctor.name || 'Unnamed Doctor'}</p>
            <p className="text-xs font-medium text-terracotta">
              {doctor.specialty || 'No specialty'}
            </p>
            <p className="text-xs text-[#78817b]">{doctor.email || '—'}</p>
          </div>
        </div>
      ),
    },
    {
      key: 'departmentName',
      label: 'Department',
      render: (doctor) => (
        <span className="font-medium text-charcoal">
          {doctor.departmentName || 'Unassigned'}
        </span>
      ),
    },
    {
      key: 'experienceYears',
      label: 'Experience',
      render: (doctor) =>
        doctor.experienceYears != null ? `${doctor.experienceYears} years` : '—',
    },
    {
      key: 'fee',
      label: 'Price',
      render: (doctor) => (
        <span className="font-semibold text-charcoal">
          {doctor.fee != null ? `${doctor.fee} EGP` : '—'}
        </span>
      ),
    },
    {
      key: 'schedule',
      label: 'Schedule',
      render: (doctor) => {
        const sched = normalizeSchedule(doctor);
        return (
          <div className="text-xs leading-5">
            <p className="font-medium text-charcoal">
              {sched.days.length ? sched.days.join(', ') : 'No days set'}
            </p>
            <p className="text-[#78817b]">
              {sched.from} – {sched.to} · {sched.slotMinutes}m
            </p>
          </div>
        );
      },
    },
    {
      key: 'active',
      label: 'Status',
      render: (doctor) => {
        const isActive = doctor.active !== false;
        return (
          <span
            className={`inline-flex rounded-full px-3 py-1 text-xs font-semibold ${
              isActive
                ? 'bg-[#e7f2e9] text-[#315b50]'
                : 'bg-[#fae9e7] text-[#b65e54]'
            }`}
          >
            {isActive ? 'Active' : 'Inactive'}
          </span>
        );
      },
    },
    {
      key: 'actions',
      label: 'Actions',
      render: (doctor) => {
        const isInactive = doctor.active === false;
        return (
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => openEdit(doctor)}
              className="inline-flex items-center gap-1 rounded-lg px-2.5 py-1.5 text-xs font-semibold text-forest transition hover:bg-[#eef3ed]"
            >
              <Pencil size={14} /> Edit
            </button>
            <button
              type="button"
              disabled={isInactive}
              onClick={() => setDeleteTarget(doctor)}
              title={isInactive ? 'Account is already disabled' : 'Delete or disable doctor'}
              className="inline-flex items-center gap-1 rounded-lg px-2.5 py-1.5 text-xs font-semibold text-[#b65e54] transition hover:bg-[#fae9e7] disabled:cursor-not-allowed disabled:opacity-40"
            >
              <Trash2 size={14} /> {isInactive ? 'Disabled' : 'Delete'}
            </button>
          </div>
        );
      },
    },
  ];

  const errorClass = 'mt-1.5 text-xs text-red-600';

  const noticeStyles = {
    success: 'border-[#cfe2d4] bg-[#eef6f0] text-forest',
    warning: 'border-[#f1d9a7] bg-[#fff8e6] text-[#8a631b]',
    error: 'border-[#f2c6c0] bg-[#fdf0ee] text-[#b65e54]',
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <p className="text-xs font-bold uppercase tracking-[.18em] text-terracotta">
            Administration
          </p>
          <h1 className="section-title mt-1">Doctors Management</h1>
        </div>
        <Button onClick={openAdd}>
          <Plus size={17} /> Add doctor
        </Button>
      </div>

      {notice && (
        <div
          role="status"
          className={`flex items-center justify-between gap-3 rounded-2xl border px-4 py-3 text-sm font-medium ${noticeStyles[notice.type]}`}
        >
          <div className="flex items-center gap-2.5">
            {notice.type === 'warning' ? (
              <Info size={18} className="shrink-0" />
            ) : notice.type === 'error' ? (
              <AlertCircle size={18} className="shrink-0" />
            ) : (
              <CheckCircle2 size={18} className="shrink-0" />
            )}
            <span>{notice.text}</span>
          </div>
          <button
            type="button"
            onClick={() => setNotice(null)}
            aria-label="Dismiss notification"
            className="rounded-lg p-1 opacity-70 hover:opacity-100"
          >
            <X size={16} />
          </button>
        </div>
      )}

      <div className="soft-card p-4">
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
          <div className="relative sm:col-span-2">
            <Search
              size={17}
              className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-[#89938b]"
            />
            <input
              placeholder="Search by name, email, specialty, or department..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="input-base pl-10"
            />
          </div>
          <Select
            value={departmentFilter}
            onChange={(e) => setDepartmentFilter(e.target.value)}
            options={departmentOptions}
            aria-label="Filter by department"
          />
        </div>
      </div>

      {loading && <Loader label="Loading doctors..." />}

      {!loading && error && (
        <div className="soft-card flex flex-col items-start gap-4 p-6">
          <div className="flex items-center gap-3 text-[#b65e54]">
            <AlertCircle size={20} />
            <p className="text-sm font-semibold">{error}</p>
          </div>
          <Button variant="secondary" onClick={loadData}>
            <RefreshCw size={16} /> Try again
          </Button>
        </div>
      )}

      {!loading && !error && doctors.length === 0 && (
        <EmptyState
          title="No doctors registered yet"
          description="Add your first specialist to make them available for scheduling and appointments."
        />
      )}

      {!loading && !error && doctors.length > 0 && visibleDoctors.length === 0 && (
        <EmptyState
          title="No doctors match your filters"
          description="Try clearing your search text or selecting another department."
        />
      )}

      {!loading && !error && visibleDoctors.length > 0 && (
        <div className="soft-card overflow-hidden">
          <DataTable columns={columns} rows={visibleDoctors} />
        </div>
      )}

      {showForm && (
        <AdminModal
          wide
          title={editingId ? 'Edit doctor' : 'Add doctor'}
          onClose={() => !saving && setShowForm(false)}
        >
          <form onSubmit={handleSubmit} noValidate>
            {errors.form && (
              <div className="mb-4 flex items-center gap-2 rounded-xl bg-red-50 p-3 text-sm text-red-700">
                <AlertCircle size={16} className="shrink-0" />
                <span>{errors.form}</span>
              </div>
            )}

            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <Input
                label="Full name"
                name="name"
                value={form.name}
                onChange={handleChange}
                placeholder="Dr. Ahmed Hassan"
                error={errors.name}
              />

              <Input
                label="Email"
                type="email"
                name="email"
                value={form.email}
                onChange={handleChange}
                placeholder="doctor@hospital.com"
                error={errors.email}
              />

              <Input
                label={editingId ? 'New password (optional)' : 'Password'}
                type="password"
                name="password"
                value={form.password}
                onChange={handleChange}
                placeholder={editingId ? 'Leave blank to keep current' : 'Minimum 6 characters'}
                error={errors.password}
              />

              <Input
                label="Phone"
                name="phone"
                value={form.phone}
                onChange={handleChange}
                placeholder="01012345678"
              />

              <div>
                <Select
                  label="Department"
                  name="departmentId"
                  value={form.departmentId}
                  onChange={handleChange}
                  options={formDepartmentOptions}
                />
                {errors.departmentId && <p className={errorClass}>{errors.departmentId}</p>}
              </div>

              <Input
                label="Specialty"
                name="specialty"
                value={form.specialty}
                onChange={handleChange}
                placeholder="Cardiologist"
                error={errors.specialty}
              />

              <Input
                label="Years of experience"
                type="number"
                min="0"
                name="experienceYears"
                value={form.experienceYears}
                onChange={handleChange}
                error={errors.experienceYears}
              />

              <Input
                label="Price / Fee (EGP)"
                type="number"
                min="0"
                step="0.01"
                name="fee"
                value={form.fee}
                onChange={handleChange}
                error={errors.fee}
              />

              <div className="sm:col-span-2">
                <Input
                  label="Photo URL (optional)"
                  name="photo"
                  value={form.photo}
                  onChange={handleChange}
                  placeholder="https://..."
                />
              </div>

              <div className="sm:col-span-2">
                <label className="field-label" htmlFor="doctor-bio">
                  Bio (optional)
                </label>
                <textarea
                  id="doctor-bio"
                  name="bio"
                  rows="2"
                  value={form.bio}
                  onChange={handleChange}
                  className="input-base"
                  placeholder="Short professional summary..."
                />
              </div>
            </div>

            <div className="mt-5 border-t border-[#edf0ea] pt-4">
              <p className="field-label">Weekly schedule</p>
              <div className="flex flex-wrap gap-2">
                {ALL_DAYS.map((day) => {
                  const selected = form.schedule.days.includes(day);
                  return (
                    <button
                      type="button"
                      key={day}
                      onClick={() => toggleDay(day)}
                      className={`rounded-xl border px-3.5 py-2 text-xs font-semibold transition ${
                        selected
                          ? 'border-forest bg-forest text-white'
                          : 'border-[#e4e7df] bg-white text-charcoal hover:bg-[#f2f6f1]'
                      }`}
                    >
                      {day}
                    </button>
                  );
                })}
              </div>
              {errors.days && <p className={errorClass}>{errors.days}</p>}

              <div className="mt-4 grid grid-cols-1 gap-3 sm:grid-cols-3">
                <Input
                  label="From"
                  type="time"
                  value={form.schedule.from}
                  onChange={(e) => handleScheduleChange('from', e.target.value)}
                />
                <Input
                  label="To"
                  type="time"
                  value={form.schedule.to}
                  onChange={(e) => handleScheduleChange('to', e.target.value)}
                />
                <Select
                  label="Slot duration"
                  value={String(form.schedule.slotMinutes)}
                  onChange={(e) => handleScheduleChange('slotMinutes', e.target.value)}
                  options={SLOT_OPTIONS}
                />
              </div>
              {errors.time && <p className={errorClass}>{errors.time}</p>}
            </div>

            <div className="mt-6 flex justify-end gap-3 border-t border-[#edf0ea] pt-4">
              <Button
                variant="secondary"
                onClick={() => setShowForm(false)}
                disabled={saving}
              >
                Cancel
              </Button>
              <Button type="submit" disabled={saving}>
                {saving ? 'Saving...' : editingId ? 'Save changes' : 'Add doctor'}
              </Button>
            </div>
          </form>
        </AdminModal>
      )}

      {deleteTarget && (
        <AdminModal
          title="Delete doctor"
          onClose={() => !deleting && setDeleteTarget(null)}
        >
          <p className="text-sm leading-6 text-[#4d5952]">
            Are you sure you want to delete{' '}
            <span className="font-semibold text-charcoal">{deleteTarget.name}</span>?
          </p>
          <p className="mt-2 rounded-xl bg-[#fff8e6] p-3 text-xs leading-5 text-[#8a631b]">
            If this doctor already has appointments, their account will be disabled instead of permanently deleted.
          </p>
          <div className="mt-5 flex justify-end gap-3">
            <Button
              variant="secondary"
              onClick={() => setDeleteTarget(null)}
              disabled={deleting}
            >
              Cancel
            </Button>
            <button
              type="button"
              onClick={handleDelete}
              disabled={deleting}
              className="inline-flex items-center justify-center rounded-xl bg-[#b65e54] px-5 py-3 text-sm font-semibold text-white transition hover:bg-[#9c4c43] disabled:opacity-50"
            >
              {deleting ? 'Processing...' : 'Confirm delete'}
            </button>
          </div>
        </AdminModal>
      )}
    </div>
  );
}

export default Doctors;
