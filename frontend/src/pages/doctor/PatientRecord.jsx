import { useEffect, useState } from "react";
import { Link, useParams } from "react-router-dom";
import { getPatientRecord, getErrorMessage } from "../../services/doctor.service";
import Loader from "../../components/common/Loader";
import EmptyState from "../../components/common/EmptyState";

function InfoItem({ label, value }) {
  return (
    <div>
      <p className="text-xs uppercase tracking-wide text-[#7c867f]">{label}</p>
      <p className="mt-1 font-semibold text-charcoal">{value}</p>
    </div>
  );
}

export default function DoctorPatientRecord() {
  const { patientId } = useParams();
  const [patient, setPatient] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [forbidden, setForbidden] = useState(false);

  useEffect(() => {
    let ignore = false;
    setLoading(true);
    setError("");
    setForbidden(false);
    getPatientRecord(patientId)
      .then((res) => !ignore && setPatient(res))
      .catch((err) => {
        if (ignore) return;
        // 403 = the patient is not one of this doctor's patients
        if (err?.response?.status === 403) {
          setForbidden(true);
        } else if (err?.response?.status === 404) {
          setPatient(null);
        } else {
          setError(getErrorMessage(err, "Could not load the patient record. Please try again."));
        }
      })
      .finally(() => !ignore && setLoading(false));
    return () => {
      ignore = true;
    };
  }, [patientId]);

  if (loading) return <Loader label="Loading patient record..." />;

  if (forbidden) {
    return (
      <div className="space-y-4">
        <EmptyState
          title="Access denied"
          description="This patient is not one of your patients, so you cannot view their record."
        />
        <Link to="/doctor/appointments" className="text-sm font-semibold text-forest hover:underline">
          Back to appointments
        </Link>
      </div>
    );
  }

  if (error) return <div className="rounded-xl bg-[#fae9e7] p-3 text-sm text-[#b65e54]">{error}</div>;

  if (!patient) {
    return (
      <div className="space-y-4">
        <EmptyState title="Patient not found" description="This patient record does not exist or is not available." />
        <Link to="/doctor/appointments" className="text-sm font-semibold text-forest hover:underline">
          Back to appointments
        </Link>
      </div>
    );
  }

  const allergies = patient.allergies || [];
  const history = patient.history || [];

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <Link to="/doctor/appointments" className="text-sm font-semibold text-forest hover:underline">
            &larr; Back to appointments
          </Link>
          <h1 className="mt-2 text-2xl font-bold text-charcoal">{patient.name}</h1>
        </div>
        <Link to={`/doctor/prescription?patientId=${patientId}`} className="btn-primary">
          Write prescription
        </Link>
      </div>

      <div className="grid grid-cols-2 gap-6 rounded-2xl bg-white p-6 shadow-soft ring-1 ring-[#e6ebe4] md:grid-cols-4">
        <InfoItem label="Age" value={patient.age ?? "-"} />
        <InfoItem label="Gender" value={patient.gender || "-"} />
        <InfoItem label="Blood type" value={patient.bloodType || "-"} />
        <InfoItem label="Allergies" value={allergies.length ? allergies.join(", ") : "None recorded"} />
      </div>

      <div className="rounded-2xl bg-white shadow-soft ring-1 ring-[#e6ebe4]">
        <div className="border-b border-[#edf0ea] p-5">
          <h2 className="text-lg font-bold text-charcoal">Visit history</h2>
        </div>
        {history.length === 0 ? (
          <div className="p-6">
            <EmptyState title="No visits yet" description="Visits and diagnoses will appear here once recorded." />
          </div>
        ) : (
          <ul className="divide-y divide-[#edf0ea]">
            {history.map((h) => (
              <li key={h.id} className="p-5">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <p className="font-semibold text-charcoal">{h.diagnosis}</p>
                  <p className="text-sm text-[#78817b]">{h.date}</p>
                </div>
                {h.notes && <p className="mt-1 text-sm text-[#4d5952]">{h.notes}</p>}
                {(h.prescription || h.medicines || []).length > 0 && (
                  <p className="mt-2 text-sm text-[#4d5952]">
                    Medicines:{" "}
                    {(h.prescription || h.medicines)
                      .map((m) => `${m.drug || m.name} ${m.dose || ""}`.trim())
                      .join(", ")}
                  </p>
                )}
              </li>
            ))}
          </ul>
        )}
      </div>
    </div>
  );
}
