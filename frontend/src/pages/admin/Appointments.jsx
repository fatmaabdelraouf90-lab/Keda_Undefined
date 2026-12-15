import { useEffect, useState } from 'react';
import AdminModal from '../../components/admin-core/AdminModal';
import StatusBadge from '../../components/common/StatusBadge';
import { getErrorMessage } from '../../services/admin-core.service';
import { getAppointments, updateAppointmentStatus } from '../../services/ops-admin.service';

const statuses = ['PENDING', 'CONFIRMED', 'COMPLETED', 'CANCELLED'];

// the backend sends PENDING, the badge wants Pending
function statusLabel(status) {
  return status.charAt(0) + status.slice(1).toLowerCase();
}

function Appointments() {
  const [appointments, setAppointments] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [message, setMessage] = useState('');

  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('ALL');
  const [dateFilter, setDateFilter] = useState('');
  const [doctorFilter, setDoctorFilter] = useState('');
  // doctors seen so far, so the dropdown keeps its options while a filter is on
  const [doctorOptions, setDoctorOptions] = useState([]);

  const [cancelTarget, setCancelTarget] = useState(null);
  const [busyId, setBusyId] = useState(null);

  // status, date and doctor are filtered by the backend
  function loadAppointments() {
    setLoading(true);
    setError('');
    getAppointments({ status: statusFilter, date: dateFilter, doctorId: doctorFilter })
      .then((data) => {
        setAppointments(data);
        setDoctorOptions((old) => {
          const map = new Map(old.map((d) => [d.id, d]));
          data.forEach((a) => map.set(a.doctorId, { id: a.doctorId, name: a.doctorName }));
          return [...map.values()].sort((x, y) => x.name.localeCompare(y.name));
        });
      })
      .catch((err) => setError(getErrorMessage(err)))
      .finally(() => setLoading(false));
  }

  useEffect(() => {
    loadAppointments();
  }, [statusFilter, dateFilter, doctorFilter]);

  // show a message for a few seconds
  function showMessage(text) {
    setMessage(text);
    setTimeout(() => setMessage(''), 3000);
  }

  async function changeStatus(appointment, newStatus) {
    setBusyId(appointment.id);
    try {
      await updateAppointmentStatus(appointment.id, newStatus);
      showMessage('Appointment ' + newStatus.toLowerCase());
      loadAppointments();
    } catch (err) {
      showMessage(getErrorMessage(err));
    }
    setBusyId(null);
  }

  async function handleCancel() {
    await changeStatus(cancelTarget, 'CANCELLED');
    setCancelTarget(null);
  }

  const text = search.trim().toLowerCase();
  const filtered = appointments
    .filter(
      (a) =>
        a.patientName.toLowerCase().includes(text) || a.doctorName.toLowerCase().includes(text)
    )
    // newest date first
    .sort((a, b) => (b.date + b.time).localeCompare(a.date + a.time));

  return (
    <div className="mx-auto max-w-6xl p-4 sm:p-6">
      <h1 className="mb-4 text-2xl font-semibold">Appointments</h1>

      <div className="mb-4 grid gap-2 sm:grid-cols-4">
        <input
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          placeholder="Search patient or doctor"
          className="rounded border p-2"
        />
        <select
          value={statusFilter}
          onChange={(e) => setStatusFilter(e.target.value)}
          className="rounded border p-2"
        >
          <option value="ALL">All statuses</option>
          {statuses.map((s) => (
            <option key={s} value={s}>
              {statusLabel(s)}
            </option>
          ))}
        </select>
        <select
          value={doctorFilter}
          onChange={(e) => setDoctorFilter(e.target.value)}
          className="rounded border p-2"
        >
          <option value="">All doctors</option>
          {doctorOptions.map((d) => (
            <option key={d.id} value={d.id}>
              {d.name}
            </option>
          ))}
        </select>
        <input
          type="date"
          value={dateFilter}
          onChange={(e) => setDateFilter(e.target.value)}
          className="rounded border p-2"
        />
      </div>

      {message && <p className="mb-3 rounded bg-teal-50 p-2 text-sm text-teal-800">{message}</p>}

      {loading && <p className="text-gray-500">Loading...</p>}

      {error && (
        <div>
          <p className="mb-3 text-red-600">{error}</p>
          <button onClick={loadAppointments} className="rounded border px-4 py-2">
            Try again
          </button>
        </div>
      )}

      {!loading && !error && filtered.length === 0 && (
        <p className="text-gray-500">No appointments found.</p>
      )}

      {!loading && !error && filtered.length > 0 && (
        <div className="overflow-x-auto rounded-lg border bg-white">
          <table className="w-full text-left text-sm">
            <thead className="bg-gray-50 text-xs uppercase text-gray-500">
              <tr>
                <th className="px-4 py-3">Patient</th>
                <th className="px-4 py-3">Doctor</th>
                <th className="px-4 py-3">Date</th>
                <th className="px-4 py-3">Time</th>
                <th className="px-4 py-3">Status</th>
                <th className="px-4 py-3">Booked by</th>
                <th className="px-4 py-3">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y">
              {filtered.map((a) => (
                <tr key={a.id}>
                  <td className="whitespace-nowrap px-4 py-3 font-medium">{a.patientName}</td>
                  <td className="whitespace-nowrap px-4 py-3">
                    {a.doctorName}
                    <span className="block text-xs text-gray-500">{a.departmentName}</span>
                  </td>
                  <td className="whitespace-nowrap px-4 py-3">{a.date}</td>
                  <td className="px-4 py-3">{a.time}</td>
                  <td className="px-4 py-3">
                    <StatusBadge status={statusLabel(a.status)} />
                  </td>
                  <td className="px-4 py-3">{a.createdBy === 'ADMIN' ? 'Reception' : 'Patient'}</td>
                  <td className="whitespace-nowrap px-4 py-3">
                    {a.status === 'PENDING' && (
                      <button
                        disabled={busyId === a.id}
                        onClick={() => changeStatus(a, 'CONFIRMED')}
                        className="mr-2 rounded border px-3 py-1"
                      >
                        Confirm
                      </button>
                    )}
                    {a.status === 'CONFIRMED' && (
                      <button
                        disabled={busyId === a.id}
                        onClick={() => changeStatus(a, 'COMPLETED')}
                        className="mr-2 rounded border px-3 py-1"
                      >
                        Complete
                      </button>
                    )}
                    {(a.status === 'PENDING' || a.status === 'CONFIRMED') && (
                      <button
                        disabled={busyId === a.id}
                        onClick={() => setCancelTarget(a)}
                        className="rounded px-3 py-1 text-red-600"
                      >
                        Cancel
                      </button>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {cancelTarget && (
        <AdminModal title="Cancel appointment" onClose={() => setCancelTarget(null)}>
          <p className="mb-4 text-sm">
            Cancel the appointment of {cancelTarget.patientName} with {cancelTarget.doctorName} on{' '}
            {cancelTarget.date} at {cancelTarget.time}?
          </p>
          <div className="flex justify-end gap-2">
            <button onClick={() => setCancelTarget(null)} className="rounded border px-4 py-2">
              Keep it
            </button>
            <button onClick={handleCancel} className="rounded bg-red-600 px-4 py-2 text-white">
              Cancel appointment
            </button>
          </div>
        </AdminModal>
      )}
    </div>
  );
}

export default Appointments;
