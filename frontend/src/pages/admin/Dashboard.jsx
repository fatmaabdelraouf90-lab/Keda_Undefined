import { useEffect, useState } from 'react';
import { BarChart, Bar, XAxis, YAxis, Tooltip, CartesianGrid, ResponsiveContainer } from 'recharts';
import { getStats, getErrorMessage } from '../../services/admin-core.service';

function Dashboard() {
  const [stats, setStats] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  function loadStats() {
    setLoading(true);
    setError('');
    getStats()
      .then((data) => setStats(data))
      .catch((err) => setError(getErrorMessage(err)))
      .finally(() => setLoading(false));
  }

  useEffect(() => {
    loadStats();
  }, []);

  if (loading) {
    return <p className="p-6 text-gray-500">Loading...</p>;
  }

  if (error) {
    return (
      <div className="p-6">
        <p className="mb-3 text-red-600">{error}</p>
        <button onClick={loadStats} className="rounded border px-4 py-2">
          Try again
        </button>
      </div>
    );
  }

  const cards = [
    { label: 'Doctors', value: stats.doctors },
    { label: 'Patients', value: stats.patients },
    { label: 'All appointments', value: stats.appointments },
    { label: 'Today', value: stats.today },
  ];

  const statuses = [
    { key: 'PENDING', label: 'Pending', color: 'bg-yellow-400' },
    { key: 'CONFIRMED', label: 'Confirmed', color: 'bg-teal-600' },
    { key: 'COMPLETED', label: 'Completed', color: 'bg-gray-500' },
    { key: 'CANCELLED', label: 'Cancelled', color: 'bg-red-500' },
  ];

  let totalAppointments = 0;
  statuses.forEach((s) => {
    totalAppointments += stats.appointmentsByStatus[s.key] || 0;
  });

  return (
    <div className="mx-auto max-w-6xl p-4 sm:p-6">
      <h1 className="mb-4 text-2xl font-semibold">Admin Dashboard</h1>

      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        {cards.map((card) => (
          <div key={card.label} className="rounded-lg border bg-white p-4">
            <p className="text-sm text-gray-500">{card.label}</p>
            <p className="mt-1 text-3xl font-semibold">{card.value}</p>
          </div>
        ))}
      </div>

      <div className="mt-6 grid gap-4 lg:grid-cols-3">
        <div className="rounded-lg border bg-white p-4 lg:col-span-2">
          <h2 className="mb-3 font-medium">Appointments this week</h2>
          <div className="h-64">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={stats.appointmentsByDay}>
                <CartesianGrid strokeDasharray="3 3" vertical={false} />
                <XAxis dataKey="day" />
                <YAxis allowDecimals={false} />
                <Tooltip />
                <Bar dataKey="count" fill="#0f766e" />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className="rounded-lg border bg-white p-4">
          <h2 className="mb-3 font-medium">Appointments by status</h2>
          {statuses.map((s) => {
            const count = stats.appointmentsByStatus[s.key] || 0;
            const percent = totalAppointments ? (count / totalAppointments) * 100 : 0;
            return (
              <div key={s.key} className="mb-3">
                <div className="flex justify-between text-sm">
                  <span>{s.label}</span>
                  <span>{count}</span>
                </div>
                <div className="h-2 rounded bg-gray-100">
                  <div className={`h-2 rounded ${s.color}`} style={{ width: `${percent}%` }}></div>
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}

export default Dashboard;
