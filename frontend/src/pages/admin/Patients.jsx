import { useEffect, useState } from 'react';
import AdminModal from '../../components/admin-core/AdminModal';
import StatusBadge from '../../components/common/StatusBadge';
import { getErrorMessage } from '../../services/admin-core.service';
import {
  getPatients,
  getAppointments,
  updatePatient,
  setPatientActive,
} from '../../services/ops-admin.service';

// the backend sends PENDING, the badge wants Pending
function statusLabel(status) {
  return status.charAt(0) + status.slice(1).toLowerCase();
}

const emptyForm = {
  name: '',
  email: '',
  phone: '',
  dateOfBirth: '',
  gender: '',
  bloodType: '',
  address: '',
  emergencyContactName: '',
  emergencyContact: '',
  allergies: '',
  chronicConditions: '',
};

const genders = ['MALE', 'FEMALE'];
const bloodTypes = ['A+', 'A-', 'B+', 'B-', 'AB+', 'AB-', 'O+', 'O-'];

function formFromPatient(p) {
  const form = {};
  Object.keys(emptyForm).forEach((key) => {
    form[key] = p[key] || '';
  });
  return form;
}

function Patients() {
  const [patients, setPatients] = useState([]);
  const [appointments, setAppointments] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [message, setMessage] = useState('');
  const [search, setSearch] = useState('');
  const [selected, setSelected] = useState(null);

  const [editTarget, setEditTarget] = useState(null);
  const [form, setForm] = useState(emptyForm);
  const [formError, setFormError] = useState('');
  const [saving, setSaving] = useState(false);

  const [toggleTarget, setToggleTarget] = useState(null);
  const [toggling, setToggling] = useState(false);

  function loadData() {
    setLoading(true);
    setError('');
    Promise.all([getPatients(), getAppointments()])
      .then(([patientsData, appointmentsData]) => {
        setPatients(patientsData);
        setAppointments(appointmentsData);
      })
      .catch((err) => setError(getErrorMessage(err)))
      .finally(() => setLoading(false));
  }

  useEffect(() => {
    loadData();
  }, []);

  // reload the patients from the backend (no loading flash), so the table always shows the saved data
  async function refreshPatients() {
    try {
      const fresh = await getPatients();
      setPatients(fresh);
      setSelected((old) => (old ? fresh.find((p) => p.id === old.id) || null : old));
    } catch (err) {
      showMessage(getErrorMessage(err));
    }
  }

  // show a message for a few seconds
  function showMessage(text) {
    setMessage(text);
    setTimeout(() => setMessage(''), 3000);
  }

  // ---------- edit ----------
  function openEdit(patient) {
    setEditTarget(patient);
    setForm(formFromPatient(patient));
    setFormError('');
  }

  function handleChange(e) {
    setForm({ ...form, [e.target.name]: e.target.value });
  }

  async function handleSave(e) {
    e.preventDefault();
    if (form.name.trim() === '') return setFormError('Name is required');
    if (form.email.trim() === '') return setFormError('Email is required');

    setSaving(true);
    setFormError('');
    try {
      const payload = {};
      Object.keys(form).forEach((key) => {
        // empty date must not be sent, the backend can't parse ''
        if (key === 'dateOfBirth' && form[key] === '') return;
        payload[key] = typeof form[key] === 'string' ? form[key].trim() : form[key];
      });
      await updatePatient(editTarget.id, payload);
      await refreshPatients();
      setEditTarget(null);
      showMessage('Patient updated');
    } catch (err) {
      setFormError(getErrorMessage(err));
    }
    setSaving(false);
  }

  // ---------- disable / enable ----------
  async function handleToggle() {
    const newActive = !toggleTarget.active;
    setToggling(true);
    try {
      await setPatientActive(toggleTarget.id, newActive);
      await refreshPatients();
      showMessage(newActive ? 'Account enabled' : 'Account disabled');
    } catch (err) {
      showMessage(getErrorMessage(err));
    }
    setToggling(false);
    setToggleTarget(null);
  }

  const text = search.trim().toLowerCase();
  const filtered = patients.filter(
    (p) =>
      p.name.toLowerCase().includes(text) ||
      (p.email || '').toLowerCase().includes(text) ||
      (p.phone || '').includes(text)
  );

  const selectedAppointments = selected
    ? appointments.filter((a) => a.patientId === selected.id)
    : [];

  return (
    <div className="mx-auto max-w-6xl p-4 sm:p-6">
      <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
        <h1 className="text-2xl font-semibold">Patients</h1>
        <input
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          placeholder="Search by name, email or phone"
          className="w-full rounded border p-2 sm:w-72"
        />
      </div>

      {message && <p className="mb-3 rounded bg-teal-50 p-2 text-sm text-teal-800">{message}</p>}

      {loading && <p className="text-gray-500">Loading...</p>}

      {error && (
        <div>
          <p className="mb-3 text-red-600">{error}</p>
          <button onClick={loadData} className="rounded border px-4 py-2">
            Try again
          </button>
        </div>
      )}

      {!loading && !error && filtered.length === 0 && (
        <p className="text-gray-500">No patients found.</p>
      )}

      {!loading && !error && filtered.length > 0 && (
        <div className="overflow-x-auto rounded-lg border bg-white">
          <table className="w-full text-left text-sm">
            <thead className="bg-gray-50 text-xs uppercase text-gray-500">
              <tr>
                <th className="px-4 py-3">Name</th>
                <th className="px-4 py-3">Email</th>
                <th className="px-4 py-3">Phone</th>
                <th className="px-4 py-3">Gender</th>
                <th className="px-4 py-3">Blood</th>
                <th className="px-4 py-3">Account</th>
                <th className="px-4 py-3"></th>
              </tr>
            </thead>
            <tbody className="divide-y">
              {filtered.map((p) => (
                <tr key={p.id} className={p.active ? '' : 'bg-gray-50 text-gray-400'}>
                  <td className="whitespace-nowrap px-4 py-3 font-medium">{p.name}</td>
                  <td className="whitespace-nowrap px-4 py-3">{p.email || '-'}</td>
                  <td className="whitespace-nowrap px-4 py-3">{p.phone || '-'}</td>
                  <td className="px-4 py-3">{p.gender || '-'}</td>
                  <td className="px-4 py-3">{p.bloodType || '-'}</td>
                  <td className="px-4 py-3">{p.active ? 'Active' : 'Disabled'}</td>
                  <td className="whitespace-nowrap px-4 py-3 text-right">
                    <button onClick={() => setSelected(p)} className="mr-2 rounded border px-3 py-1">
                      View
                    </button>
                    <button onClick={() => openEdit(p)} className="mr-2 rounded border px-3 py-1">
                      Edit
                    </button>
                    <button
                      onClick={() => setToggleTarget(p)}
                      className={`rounded px-3 py-1 ${p.active ? 'text-red-600' : 'text-teal-700'}`}
                    >
                      {p.active ? 'Disable' : 'Enable'}
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {/* view */}
      {selected && (
        <AdminModal title={selected.name} wide onClose={() => setSelected(null)}>
          <div className="mb-4 grid gap-2 text-sm sm:grid-cols-2">
            <p><span className="text-gray-500">Email:</span> {selected.email || '-'}</p>
            <p><span className="text-gray-500">Phone:</span> {selected.phone || '-'}</p>
            <p><span className="text-gray-500">Birth date:</span> {selected.dateOfBirth || '-'}</p>
            <p><span className="text-gray-500">Gender:</span> {selected.gender || '-'}</p>
            <p><span className="text-gray-500">Blood type:</span> {selected.bloodType || '-'}</p>
            <p><span className="text-gray-500">Address:</span> {selected.address || '-'}</p>
            <p><span className="text-gray-500">Allergies:</span> {selected.allergies || '-'}</p>
            <p><span className="text-gray-500">Chronic conditions:</span> {selected.chronicConditions || '-'}</p>
            <p><span className="text-gray-500">Emergency contact:</span> {selected.emergencyContactName || '-'} {selected.emergencyContact || ''}</p>
            <p><span className="text-gray-500">Account:</span> {selected.active ? 'Active' : 'Disabled'}</p>
          </div>

          <h3 className="mb-2 font-medium">Appointments ({selectedAppointments.length})</h3>
          {selectedAppointments.length === 0 && (
            <p className="text-sm text-gray-500">No appointments yet.</p>
          )}
          {selectedAppointments.map((a) => (
            <div key={a.id} className="mb-2 flex items-center justify-between rounded border p-3 text-sm">
              <div>
                <p className="font-medium">{a.doctorName}</p>
                <p className="text-xs text-gray-500">
                  {a.departmentName} - {a.date} at {a.time}
                </p>
              </div>
              <StatusBadge status={statusLabel(a.status)} />
            </div>
          ))}
        </AdminModal>
      )}

      {/* edit */}
      {editTarget && (
        <AdminModal title={`Edit ${editTarget.name}`} wide onClose={() => setEditTarget(null)}>
          <div className="grid gap-3 text-sm sm:grid-cols-2">
            <label>
              Name
              <input name="name" value={form.name} onChange={handleChange} className="mt-1 w-full rounded border p-2" />
            </label>
            <label>
              Email
              <input name="email" type="email" value={form.email} onChange={handleChange} className="mt-1 w-full rounded border p-2" />
            </label>
            <label>
              Phone
              <input name="phone" value={form.phone} onChange={handleChange} className="mt-1 w-full rounded border p-2" />
            </label>
            <label>
              Birth date
              <input name="dateOfBirth" type="date" value={form.dateOfBirth} onChange={handleChange} className="mt-1 w-full rounded border p-2" />
            </label>
            <label>
              Gender
              <select name="gender" value={form.gender} onChange={handleChange} className="mt-1 w-full rounded border p-2">
                <option value="">Not set</option>
                {genders.map((g) => (
                  <option key={g} value={g}>{g.charAt(0) + g.slice(1).toLowerCase()}</option>
                ))}
              </select>
            </label>
            <label>
              Blood type
              <select name="bloodType" value={form.bloodType} onChange={handleChange} className="mt-1 w-full rounded border p-2">
                <option value="">Not set</option>
                {bloodTypes.map((b) => (
                  <option key={b} value={b}>{b}</option>
                ))}
              </select>
            </label>
            <label className="sm:col-span-2">
              Address
              <input name="address" value={form.address} onChange={handleChange} className="mt-1 w-full rounded border p-2" />
            </label>
            <label>
              Emergency contact name
              <input name="emergencyContactName" value={form.emergencyContactName} onChange={handleChange} className="mt-1 w-full rounded border p-2" />
            </label>
            <label>
              Emergency contact phone
              <input name="emergencyContact" value={form.emergencyContact} onChange={handleChange} className="mt-1 w-full rounded border p-2" />
            </label>
            <label>
              Allergies
              <input name="allergies" value={form.allergies} onChange={handleChange} className="mt-1 w-full rounded border p-2" />
            </label>
            <label>
              Chronic conditions
              <input name="chronicConditions" value={form.chronicConditions} onChange={handleChange} className="mt-1 w-full rounded border p-2" />
            </label>
          </div>

          {formError && <p className="mt-3 text-sm text-red-600">{formError}</p>}

          <div className="mt-4 flex justify-end gap-2">
            <button onClick={() => setEditTarget(null)} className="rounded border px-4 py-2">
              Cancel
            </button>
            <button
              onClick={handleSave}
              disabled={saving}
              className="rounded bg-teal-700 px-4 py-2 text-white disabled:opacity-60"
            >
              {saving ? 'Saving...' : 'Save changes'}
            </button>
          </div>
        </AdminModal>
      )}

      {/* disable / enable */}
      {toggleTarget && (
        <AdminModal
          title={toggleTarget.active ? 'Disable account' : 'Enable account'}
          onClose={() => setToggleTarget(null)}
        >
          <p className="mb-4 text-sm">
            {toggleTarget.active
              ? `Disable the account of ${toggleTarget.name}? They will not be able to sign in.`
              : `Enable the account of ${toggleTarget.name}?`}
          </p>
          <div className="flex justify-end gap-2">
            <button onClick={() => setToggleTarget(null)} className="rounded border px-4 py-2">
              Cancel
            </button>
            <button
              onClick={handleToggle}
              disabled={toggling}
              className={`rounded px-4 py-2 text-white disabled:opacity-60 ${toggleTarget.active ? 'bg-red-600' : 'bg-teal-700'
                }`}
            >
              {toggling ? 'Please wait...' : toggleTarget.active ? 'Disable' : 'Enable'}
            </button>
          </div>
        </AdminModal>
      )}
    </div>
  );
}

export default Patients;
