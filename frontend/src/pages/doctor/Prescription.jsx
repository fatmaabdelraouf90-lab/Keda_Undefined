import { useEffect, useState } from "react";
import { useSearchParams } from "react-router-dom";
import { getPatientsList, savePrescription } from "../../services/doctor.service";
import Button from "../../components/common/Button";
import Input from "../../components/common/Input";
import Select from "../../components/common/Select";
import Loader from "../../components/common/Loader";

let nextRowId = 1;
const newMedicine = () => ({ rowId: nextRowId++, name: "", dose: "", frequency: "", duration: "" });

export default function DoctorPrescription() {
  const [searchParams] = useSearchParams();
  const [patients, setPatients] = useState([]);
  const [loading, setLoading] = useState(true);
  const [patientId, setPatientId] = useState(searchParams.get("patientId") || "");
  const [diagnosis, setDiagnosis] = useState("");
  const [notes, setNotes] = useState("");
  const [medicines, setMedicines] = useState(() => [newMedicine()]);
  const [errors, setErrors] = useState({});
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState(null); // { type: "success" | "error", text }

  useEffect(() => {
    let ignore = false;
    getPatientsList()
      .then((list) => !ignore && setPatients(list))
      .catch(() => !ignore && setMessage({ type: "error", text: "Could not load patients." }))
      .finally(() => !ignore && setLoading(false));
    return () => {
      ignore = true;
    };
  }, []);

  function updateMedicine(rowId, field, value) {
    setMedicines((prev) => prev.map((m) => (m.rowId === rowId ? { ...m, [field]: value } : m)));
  }

  function addMedicine() {
    setMedicines((prev) => [...prev, newMedicine()]);
  }

  function removeMedicine(rowId) {
    setMedicines((prev) => (prev.length === 1 ? prev : prev.filter((m) => m.rowId !== rowId)));
  }

  function validate() {
    const next = {};
    if (!patientId) next.patientId = "Please select a patient.";
    if (!diagnosis.trim()) next.diagnosis = "Diagnosis is required.";
    if (medicines.some((m) => !m.name.trim() || !m.dose.trim())) {
      next.medicines = "Each medicine needs at least a name and a dose.";
    }
    setErrors(next);
    return Object.keys(next).length === 0;
  }

  async function handleSubmit(e) {
    e.preventDefault();
    setMessage(null);
    if (!validate()) return;
    setSaving(true);
    try {
      await savePrescription({
        patientId: Number(patientId),
        diagnosis: diagnosis.trim(),
        notes: notes.trim(),
        medicines: medicines.map(({ name, dose, frequency, duration }) => ({
          name: name.trim(),
          dose: dose.trim(),
          frequency: frequency.trim(),
          duration: duration.trim(),
        })),
      });
      setMessage({ type: "success", text: "Prescription saved successfully." });
      setDiagnosis("");
      setNotes("");
      setMedicines([newMedicine()]);
    } catch {
      setMessage({ type: "error", text: "Could not save the prescription. Please try again." });
    } finally {
      setSaving(false);
    }
  }

  if (loading) return <Loader label="Loading..." />;

  const patientOptions = [
    { value: "", label: "Select a patient" },
    ...patients.map((p) => ({ value: String(p.id), label: p.name })),
  ];

  return (
    <form onSubmit={handleSubmit} className="space-y-6">
      <h1 className="text-2xl font-bold text-charcoal">Diagnosis & prescription</h1>

      {message && (
        <div
          className={`rounded-xl p-3 text-sm ${
            message.type === "success" ? "bg-[#e7f2e9] text-forest" : "bg-[#fae9e7] text-[#b65e54]"
          }`}
        >
          {message.text}
        </div>
      )}

      <div className="space-y-4 rounded-2xl bg-white p-6 shadow-soft ring-1 ring-[#e6ebe4]">
        <div>
          <Select
            label="Patient"
            name="patientId"
            value={patientId}
            options={patientOptions}
            onChange={(e) => setPatientId(e.target.value)}
          />
          {errors.patientId && <p className="mt-1.5 text-xs text-red-600">{errors.patientId}</p>}
        </div>

        <Input
          label="Diagnosis"
          name="diagnosis"
          value={diagnosis}
          error={errors.diagnosis}
          onChange={(e) => setDiagnosis(e.target.value)}
          placeholder="e.g. Hypertension"
        />

        <div>
          <label className="field-label" htmlFor="notes">
            Notes
          </label>
          <textarea
            id="notes"
            name="notes"
            rows={3}
            className="input-base"
            value={notes}
            onChange={(e) => setNotes(e.target.value)}
            placeholder="Additional notes for the patient (optional)"
          />
        </div>
      </div>

      <div className="space-y-4 rounded-2xl bg-white p-6 shadow-soft ring-1 ring-[#e6ebe4]">
        <div className="flex items-center justify-between">
          <h2 className="text-lg font-bold text-charcoal">Medicines</h2>
          <Button variant="secondary" onClick={addMedicine}>
            + Add medicine
          </Button>
        </div>

        {errors.medicines && <p className="text-xs text-red-600">{errors.medicines}</p>}

        <div className="space-y-3">
          {medicines.map((m, index) => (
            <div key={m.rowId} className="grid gap-3 rounded-xl bg-[#f7f8f4] p-4 md:grid-cols-[2fr_1fr_1fr_1fr_auto] md:items-end">
              <Input
                label={`Medicine ${index + 1}`}
                name={`name-${m.rowId}`}
                value={m.name}
                onChange={(e) => updateMedicine(m.rowId, "name", e.target.value)}
                placeholder="Name"
              />
              <Input
                label="Dose"
                name={`dose-${m.rowId}`}
                value={m.dose}
                onChange={(e) => updateMedicine(m.rowId, "dose", e.target.value)}
                placeholder="500 mg"
              />
              <Input
                label="Frequency"
                name={`frequency-${m.rowId}`}
                value={m.frequency}
                onChange={(e) => updateMedicine(m.rowId, "frequency", e.target.value)}
                placeholder="2x daily"
              />
              <Input
                label="Duration"
                name={`duration-${m.rowId}`}
                value={m.duration}
                onChange={(e) => updateMedicine(m.rowId, "duration", e.target.value)}
                placeholder="7 days"
              />
              <Button
                variant="ghost"
                onClick={() => removeMedicine(m.rowId)}
                disabled={medicines.length === 1}
                aria-label={`Remove medicine ${index + 1}`}
              >
                Remove
              </Button>
            </div>
          ))}
        </div>
      </div>

      <div className="flex justify-end">
        <Button type="submit" disabled={saving}>
          {saving ? "Saving..." : "Save prescription"}
        </Button>
      </div>
    </form>
  );
}