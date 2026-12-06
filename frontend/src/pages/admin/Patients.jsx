import { useEffect, useState } from 'react';
import AdminModal from '../../components/admin-core/AdminModal';
import StatusBadge from '../../components/common/StatusBadge';
import { getErrorMessage } from '../../services/admin-core.service';
import { getPatients, getAppointments } from '../../services/ops-admin.service';

// the backend sends PENDING, the badge wants Pending
function statusLabel(status) {
  return status.charAt(0) + status.slice(1).toLowerCase();
}

function Patients() {
  const [patients, setPatients] = useState([]);
  const [appointments, setAppointments] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [search, setSearch] = useState('');
  const [selected, setSelected] = useState(null);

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
                <th className="px-4 py-3"></th>
              </tr>
            </thead>
            <tbody className="divide-y">
              {filtered.map((p) => (
                <tr key={p.id}>
                  <td className="whitespace-nowrap px-4 py-3 font-medium">{p.name}</td>
                  <td className="whitespace-nowrap px-4 py-3">{p.email || '-'}</td>
                  <td className="whitespace-nowrap px-4 py-3">{p.phone || '-'}</td>
                  <td className="px-4 py-3">{p.gender || '-'}</td>
                  <td className="px-4 py-3">{p.bloodType || '-'}</td>
                  <td className="px-4 py-3 text-right">
                    <button onClick={() => setSelected(p)} className="rounded border px-3 py-1">
                      View
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {selected && (
        <AdminModal title={selected.name} wide onClose={() => setSelected(null)}>
          <div className="mb-4 grid gap-2 text-sm sm:grid-cols-2">
            <p><span className="text-gray-500">Email:</span> {selected.email || '-'}</p>
            <p><span className="text-gray-500">Phone:</span> {selected.phone || '-'}</p>
            <p><span className="text-gray-500">Birth date:</span> {selected.dateOfBirth || '-'}</p>
            <p><span className="text-gray-500">Gender:</span> {selected.gender || '-'}</p>
            <p><span className="text-gray-500">Blood type:</span> {selected.bloodType || '-'}</p>
            <p><span className="text-gray-500">Address:</span> {selected.address || '-'}</p>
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
    </div>
  );
}

export default Patients;
