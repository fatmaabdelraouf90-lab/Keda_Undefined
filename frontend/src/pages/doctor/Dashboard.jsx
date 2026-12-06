import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { getDashboard } from "../../services/doctor.service";
import DataTable from "../../components/common/DataTable";
import StatusBadge from "../../components/common/StatusBadge";
import Loader from "../../components/common/Loader";

const STAT_CARDS = [
  { key: "total", label: "Today's appointments", color: "text-charcoal" },
  { key: "pending", label: "Pending", color: "text-[#98752b]" },
  { key: "completed", label: "Completed", color: "text-forest" },
  { key: "cancelled", label: "Cancelled", color: "text-[#b65e54]" },
];

const QUICK_LINKS = [
  { to: "/doctor/appointments", label: "All appointments" },
  { to: "/doctor/prescription", label: "Write prescription" },
  { to: "/doctor/schedule", label: "Manage schedule" },
  { to: "/doctor/profile", label: "My profile" },
];

const COLUMNS = [
  { key: "time", label: "Time" },
  { key: "patientName", label: "Patient", render: (a) => <span className="font-semibold text-charcoal">{a.patientName}</span> },
  { key: "reason", label: "Reason" },
  { key: "status", label: "Status", render: (a) => <StatusBadge status={a.status} /> },
  {
    key: "record",
    label: "",
    render: (a) => (
      <Link to={`/doctor/patients/${a.patientId}`} className="font-semibold text-forest hover:underline">
        View record
      </Link>
    ),
  },
];

export default function DoctorDashboardPage() {
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    let ignore = false;
    getDashboard()
      .then((res) => !ignore && setData(res))
      .catch(() => !ignore && setError("Could not load the dashboard. Please try again."))
      .finally(() => !ignore && setLoading(false));
    return () => {
      ignore = true;
    };
  }, []);

  if (loading) return <Loader label="Loading dashboard..." />;
  if (error) return <div className="p-6 text-sm text-red-600">{error}</div>;

  const { stats, todayAppointments } = data;

  return (
    <div className="space-y-6">
      <h1 className="text-2xl font-bold text-charcoal">Overview</h1>

      <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
        {STAT_CARDS.map((card) => (
          <div key={card.key} className="rounded-2xl bg-white p-5 shadow-soft ring-1 ring-[#e6ebe4]">
            <p className="text-sm text-[#78817b]">{card.label}</p>
            <p className={`mt-1 text-3xl font-bold ${card.color}`}>{stats[card.key]}</p>
          </div>
        ))}
      </div>

      <div className="flex flex-wrap gap-3">
        {QUICK_LINKS.map((l) => (
          <Link
            key={l.to}
            to={l.to}
            className="rounded-xl bg-white px-4 py-2 text-sm font-semibold text-forest ring-1 ring-[#e6ebe4] hover:bg-[#eef3ed]"
          >
            {l.label}
          </Link>
        ))}
      </div>

      <div className="rounded-2xl bg-white shadow-soft ring-1 ring-[#e6ebe4]">
        <div className="flex items-center justify-between border-b border-[#edf0ea] p-5">
          <h2 className="text-lg font-bold text-charcoal">Today's appointments</h2>
          <Link to="/doctor/appointments" className="text-sm font-semibold text-forest hover:underline">
            View all
          </Link>
        </div>
        <DataTable columns={COLUMNS} rows={todayAppointments} emptyMessage="No appointments today." />
      </div>
    </div>
  );
}