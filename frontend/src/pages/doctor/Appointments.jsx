import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { getAppointments, updateAppointmentStatus, getErrorMessage } from "../../services/doctor.service";
import DataTable from "../../components/common/DataTable";
import StatusBadge from "../../components/common/StatusBadge";
import Select from "../../components/common/Select";
import Loader from "../../components/common/Loader";

// same four statuses as the backend (PENDING, CONFIRMED, COMPLETED, CANCELLED)
const STATUSES = ["Pending", "Confirmed", "Completed", "Cancelled"];

const FILTER_OPTIONS = [
  { value: "all", label: "All statuses" },
  ...STATUSES.map((s) => ({ value: s, label: s })),
];

const STATUS_OPTIONS = STATUSES.map((s) => ({ value: s, label: s }));

export default function DoctorAppointments() {
  const [filter, setFilter] = useState("all");
  const [rows, setRows] = useState([]);
  const [loading, setLoading] = useState(true);
  const [updatingId, setUpdatingId] = useState(null);
  const [error, setError] = useState("");

  useEffect(() => {
    let ignore = false;
    setLoading(true);
    setError("");
    getAppointments(filter)
      .then((list) => {
        if (ignore) return;
        const sorted = [...list].sort((a, b) => `${a.date} ${a.time}`.localeCompare(`${b.date} ${b.time}`));
        setRows(sorted);
      })
      .catch((err) => !ignore && setError(getErrorMessage(err, "Could not load appointments. Please try again.")))
      .finally(() => !ignore && setLoading(false));
    return () => {
      ignore = true;
    };
  }, [filter]);

  async function handleStatusChange(id, status) {
    setUpdatingId(id);
    setError("");
    try {
      await updateAppointmentStatus(id, status);
      // Update the row locally; if a filter is active, drop rows that no longer match it.
      setRows((prev) => {
        const next = prev.map((a) => (a.id === id ? { ...a, status } : a));
        return filter === "all" ? next : next.filter((a) => a.status === filter);
      });
    } catch (err) {
      setError(getErrorMessage(err, "Could not update the status. Please try again."));
    } finally {
      setUpdatingId(null);
    }
  }

  const columns = [
    { key: "date", label: "Date" },
    { key: "time", label: "Time" },
    { key: "patientName", label: "Patient", render: (a) => <span className="font-semibold text-charcoal">{a.patientName}</span> },
    { key: "reason", label: "Reason" },
    { key: "status", label: "Status", render: (a) => <StatusBadge status={a.status} /> },
    {
      key: "change",
      label: "Change status",
      render: (a) => (
        <Select
          name={`status-${a.id}`}
          aria-label={`Change status for ${a.patientName}`}
          value={a.status}
          options={STATUS_OPTIONS}
          disabled={updatingId === a.id}
          onChange={(e) => handleStatusChange(a.id, e.target.value)}
        />
      ),
    },
    {
      key: "record",
      label: "",
      render: (a) => (
        <div className="flex flex-wrap gap-3">
          <Link to={`/doctor/patients/${a.patientId}`} className="font-semibold text-forest hover:underline">
            View record
          </Link>
          {a.status !== "Cancelled" && (
            <Link to={`/doctor/prescription?appointmentId=${a.id}`} className="font-semibold text-forest hover:underline">
              Prescription
            </Link>
          )}
        </div>
      ),
    },
  ];

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <h1 className="text-2xl font-bold text-charcoal">Appointments</h1>
        <Select
          label="Filter by status"
          name="status-filter"
          className="w-56"
          value={filter}
          options={FILTER_OPTIONS}
          onChange={(e) => setFilter(e.target.value)}
        />
      </div>

      {error && <div className="rounded-xl bg-[#fae9e7] p-3 text-sm text-[#b65e54]">{error}</div>}

      <div className="rounded-2xl bg-white shadow-soft ring-1 ring-[#e6ebe4]">
        {loading ? (
          <Loader label="Loading appointments..." />
        ) : (
          <DataTable columns={columns} rows={rows} emptyMessage="No appointments match this filter." />
        )}
      </div>
    </div>
  );
}
