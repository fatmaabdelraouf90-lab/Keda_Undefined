import { useEffect, useState } from "react";
import { getSchedule, saveSchedule, getErrorMessage } from "../../services/doctor.service";
import Button from "../../components/common/Button";
import Loader from "../../components/common/Loader";

// The backend keeps ONE time range for all working days,
// so this page has day on/off switches + one "from" and one "to".
export default function DoctorSchedule() {
  const [days, setDays] = useState([]); // [{ day: "Sunday", active: true }, ...]
  const [from, setFrom] = useState("09:00");
  const [to, setTo] = useState("15:00");
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState(null); // { type: "success" | "error", text }

  // put the backend rows into the page's state
  function fill(rows) {
    setDays(rows.map((r) => ({ day: r.day, active: r.active })));
    if (rows.length > 0) {
      setFrom(rows[0].from || "09:00");
      setTo(rows[0].to || "15:00");
    }
  }

  useEffect(() => {
    let ignore = false;
    getSchedule()
      .then((rows) => !ignore && fill(rows))
      .catch((err) => !ignore && setMessage({ type: "error", text: getErrorMessage(err, "Could not load your schedule.") }))
      .finally(() => !ignore && setLoading(false));
    return () => {
      ignore = true;
    };
  }, []);

  function toggleDay(dayName) {
    setMessage(null);
    setDays((prev) => prev.map((d) => (d.day === dayName ? { ...d, active: !d.active } : d)));
  }

  // "HH:MM" strings compare correctly as text
  const invalidTime = from >= to;

  async function handleSave() {
    if (invalidTime) {
      setMessage({ type: "error", text: "End time must be after start time." });
      return;
    }
    setSaving(true);
    setMessage(null);
    try {
      // every active day gets the same hours
      const rows = await saveSchedule(days.map((d) => ({ day: d.day, active: d.active, from, to })));
      fill(rows);
      setMessage({ type: "success", text: "Schedule saved successfully." });
    } catch (err) {
      setMessage({ type: "error", text: getErrorMessage(err, "Could not save the schedule. Please try again.") });
    } finally {
      setSaving(false);
    }
  }

  if (loading) return <Loader label="Loading schedule..." />;

  const activeCount = days.filter((d) => d.active).length;

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <h1 className="text-2xl font-bold text-charcoal">Manage schedule</h1>
        <Button onClick={handleSave} disabled={saving || days.length === 0}>
          {saving ? "Saving..." : "Save schedule"}
        </Button>
      </div>

      {message && (
        <div
          className={`rounded-xl p-3 text-sm ${
            message.type === "success" ? "bg-[#e7f2e9] text-forest" : "bg-[#fae9e7] text-[#b65e54]"
          }`}
        >
          {message.text}
        </div>
      )}

      {/* working hours: one range for every working day */}
      <div className="space-y-3 rounded-2xl bg-white p-5 shadow-soft ring-1 ring-[#e6ebe4]">
        <h2 className="font-semibold text-charcoal">Working hours</h2>
        <p className="text-sm text-[#78817b]">These hours apply to every working day you select below.</p>
        <div className="flex flex-wrap items-center gap-3">
          <input
            type="time"
            aria-label="Start time"
            className="input-base w-36"
            value={from}
            onChange={(e) => {
              setMessage(null);
              setFrom(e.target.value);
            }}
          />
          <span className="text-[#78817b]">to</span>
          <input
            type="time"
            aria-label="End time"
            className="input-base w-36"
            value={to}
            onChange={(e) => {
              setMessage(null);
              setTo(e.target.value);
            }}
          />
          {invalidTime && <span className="text-xs text-red-600">End must be after start</span>}
        </div>
      </div>

      {/* working days */}
      <div className="divide-y divide-[#edf0ea] rounded-2xl bg-white shadow-soft ring-1 ring-[#e6ebe4]">
        {days.map((d) => (
          <label key={d.day} className="flex cursor-pointer items-center justify-between gap-4 p-5">
            <span className="flex items-center gap-3">
              <input
                type="checkbox"
                className="h-4 w-4 accent-forest"
                checked={d.active}
                onChange={() => toggleDay(d.day)}
              />
              <span className={`font-semibold ${d.active ? "text-charcoal" : "text-[#9aa39d]"}`}>{d.day}</span>
            </span>
            <span className="text-sm text-[#78817b]">{d.active ? `${from} – ${to}` : "Day off"}</span>
          </label>
        ))}
      </div>

      {activeCount === 0 && (
        <p className="text-sm text-[#b65e54]">No working days selected: patients won't be able to book you.</p>
      )}
    </div>
  );
}
