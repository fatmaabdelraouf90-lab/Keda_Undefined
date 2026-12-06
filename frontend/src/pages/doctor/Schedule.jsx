import { useEffect, useState } from "react";
import { getSchedule, saveSchedule } from "../../services/doctor.service";
import Button from "../../components/common/Button";
import Loader from "../../components/common/Loader";

export default function DoctorSchedule() {
  const [days, setDays] = useState([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState(null); // { type: "success" | "error", text }

  useEffect(() => {
    let ignore = false;
    getSchedule()
      .then((res) => !ignore && setDays(res))
      .catch(() => !ignore && setMessage({ type: "error", text: "Could not load your schedule." }))
      .finally(() => !ignore && setLoading(false));
    return () => {
      ignore = true;
    };
  }, []);

  function updateDay(dayName, changes) {
    setMessage(null);
    setDays((prev) => prev.map((d) => (d.day === dayName ? { ...d, ...changes } : d)));
  }

  // "HH:MM" strings compare correctly as text.
  const invalidDays = days.filter((d) => d.active && d.from >= d.to).map((d) => d.day);

  async function handleSave() {
    if (invalidDays.length) {
      setMessage({ type: "error", text: `End time must be after start time (${invalidDays.join(", ")}).` });
      return;
    }
    setSaving(true);
    setMessage(null);
    try {
      const saved = await saveSchedule(days);
      setDays(saved);
      setMessage({ type: "success", text: "Schedule saved successfully." });
    } catch {
      setMessage({ type: "error", text: "Could not save the schedule. Please try again." });
    } finally {
      setSaving(false);
    }
  }

  if (loading) return <Loader label="Loading schedule..." />;

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <h1 className="text-2xl font-bold text-charcoal">Manage schedule</h1>
        <Button onClick={handleSave} disabled={saving}>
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

      <div className="divide-y divide-[#edf0ea] rounded-2xl bg-white shadow-soft ring-1 ring-[#e6ebe4]">
        {days.map((d) => {
          const invalid = invalidDays.includes(d.day);
          return (
            <div key={d.day} className="flex flex-wrap items-center gap-4 p-5">
              <label className="flex w-48 items-center gap-3">
                <input
                  type="checkbox"
                  className="h-4 w-4 accent-forest"
                  checked={d.active}
                  onChange={(e) => updateDay(d.day, { active: e.target.checked })}
                />
                <span className={`font-semibold ${d.active ? "text-charcoal" : "text-[#9aa39d]"}`}>{d.day}</span>
              </label>

              {d.active ? (
                <div className="flex flex-wrap items-center gap-3">
                  <input
                    type="time"
                    aria-label={`${d.day} start time`}
                    className="input-base w-36"
                    value={d.from}
                    onChange={(e) => updateDay(d.day, { from: e.target.value })}
                  />
                  <span className="text-[#78817b]">to</span>
                  <input
                    type="time"
                    aria-label={`${d.day} end time`}
                    className="input-base w-36"
                    value={d.to}
                    onChange={(e) => updateDay(d.day, { to: e.target.value })}
                  />
                  {invalid && <span className="text-xs text-red-600">End must be after start</span>}
                </div>
              ) : (
                <span className="text-sm text-[#9aa39d]">Day off</span>
              )}
            </div>
          );
        })}
      </div>
    </div>
  );
}