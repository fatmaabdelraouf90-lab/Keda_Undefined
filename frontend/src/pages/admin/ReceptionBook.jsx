import { useEffect, useState } from 'react';
import { getDoctors, getErrorMessage } from '../../services/admin-core.service';
import { getPatients, getBookedTimes, createReceptionBooking } from '../../services/ops-admin.service';

const dayCodes = ['SUN', 'MON', 'TUE', 'WED', 'THU', 'FRI', 'SAT'];

// "09:30" -> 570
function toMinutes(time) {
  const parts = time.split(':');
  return Number(parts[0]) * 60 + Number(parts[1]);
}

// 570 -> "09:30"
function toTime(minutes) {
  const h = String(Math.floor(minutes / 60)).padStart(2, '0');
  const m = String(minutes % 60).padStart(2, '0');
  return h + ':' + m;
}

// today as YYYY-MM-DD (local time)
function todayString() {
  const now = new Date();
  const m = String(now.getMonth() + 1).padStart(2, '0');
  const d = String(now.getDate()).padStart(2, '0');
  return now.getFullYear() + '-' + m + '-' + d;
}

// all time slots of a doctor schedule, like ["09:00", "09:30", ...]
function makeSlots(schedule) {
  const slots = [];
  const end = toMinutes(schedule.to);
  for (let t = toMinutes(schedule.from); t + schedule.slotMinutes <= end; t += schedule.slotMinutes) {
    slots.push(toTime(t));
  }
  return slots;
}

const emptyForm = {
  patientId: '',
  newName: '',
  newPhone: '',
  doctorId: '',
  date: '',
  time: '',
  reason: '',
};

function ReceptionBook() {
  const [doctors, setDoctors] = useState([]);
  const [patients, setPatients] = useState([]);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState('');

  const [form, setForm] = useState(emptyForm);
  const [errors, setErrors] = useState({});
  const [saving, setSaving] = useState(false);
  const [submitError, setSubmitError] = useState('');
  const [booked, setBooked] = useState(null);

  const [slots, setSlots] = useState([]);
  const [slotsMessage, setSlotsMessage] = useState('');

  function loadData() {
    setLoading(true);
    setLoadError('');
    Promise.all([getDoctors(), getPatients()])
      .then(([doctorsData, patientsData]) => {
        setDoctors(doctorsData);
        setPatients(patientsData);
      })
      .catch((err) => setLoadError(getErrorMessage(err)))
      .finally(() => setLoading(false));
  }

  useEffect(() => {
    loadData();
  }, []);

  // when the doctor or the date changes, find the free times
  useEffect(() => {
    setForm((old) => ({ ...old, time: '' }));
    setSlots([]);
    setSlotsMessage('');

    if (form.doctorId === '' || form.date === '') return;

    const doctor = doctors.find((d) => String(d.id) === form.doctorId);
    if (!doctor) return;

    const dayCode = dayCodes[new Date(form.date + 'T00:00:00').getDay()];
    if (!doctor.schedule.days.includes(dayCode)) {
      setSlotsMessage(doctor.name + ' does not work on this day. Working days: ' + doctor.schedule.days.join(', '));
      return;
    }

    let ignore = false;
    getBookedTimes(doctor.id, form.date)
      .then((bookedTimes) => {
        if (ignore) return;
        const free = makeSlots(doctor.schedule).filter((t) => !bookedTimes.includes(t));
        setSlots(free);
        if (free.length === 0) setSlotsMessage('No free times on this day');
      })
      .catch((err) => {
        if (!ignore) setSlotsMessage(getErrorMessage(err));
      });

    return () => {
      ignore = true;
    };
  }, [form.doctorId, form.date, doctors]);

  function handleChange(e) {
    setForm({ ...form, [e.target.name]: e.target.value });
  }

  function validate() {
    const newErrors = {};
    if (form.patientId === '') newErrors.patientId = 'Please choose a patient';
    if (form.patientId === 'new') {
      if (form.newName.trim() === '') newErrors.newName = 'Please enter the patient name';
      if (!/^01[0-9]{9}$/.test(form.newPhone.trim())) newErrors.newPhone = 'Enter a valid phone like 01012345678';
    }
    if (form.doctorId === '') newErrors.doctorId = 'Please choose a doctor';
    if (form.date === '') newErrors.date = 'Please choose a date';
    else if (form.date < todayString()) newErrors.date = 'The date cannot be in the past';
    if (form.time === '') newErrors.time = 'Please choose a time';
    return newErrors;
  }

  async function handleSubmit(e) {
    e.preventDefault();
    setSubmitError('');

    const newErrors = validate();
    setErrors(newErrors);
    if (Object.keys(newErrors).length > 0) return;

    const data = {
      doctorId: Number(form.doctorId),
      date: form.date,
      time: form.time,
      reason: form.reason.trim(),
    };
    if (form.patientId === 'new') {
      data.newPatient = { name: form.newName.trim(), phone: form.newPhone.trim() };
    } else {
      data.patientId = Number(form.patientId);
    }

    setSaving(true);
    try {
      const result = await createReceptionBooking(data);
      setBooked(result);
      setForm(emptyForm);
      loadData(); // refresh patients (a new one may have been added)
    } catch (err) {
      setSubmitError(getErrorMessage(err));
    }
    setSaving(false);
  }

  if (loading) {
    return <p className="p-6 text-gray-500">Loading...</p>;
  }

  if (loadError) {
    return (
      <div className="p-6">
        <p className="mb-3 text-red-600">{loadError}</p>
        <button onClick={loadData} className="rounded border px-4 py-2">
          Try again
        </button>
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-2xl p-4 sm:p-6">
      <h1 className="mb-1 text-2xl font-semibold">Reception booking</h1>
      <p className="mb-4 text-sm text-gray-500">Book an appointment for a patient who is at the hospital.</p>

      {booked && (
        <div className="mb-4 rounded border border-teal-200 bg-teal-50 p-3 text-sm text-teal-900">
          <p className="font-medium">Appointment booked and confirmed</p>
          <p>
            {booked.patientName} with {booked.doctorName} on {booked.date} at {booked.time}
          </p>
        </div>
      )}

      <form onSubmit={handleSubmit} className="rounded-lg border bg-white p-4">
        <label className="mb-1 block text-sm">Patient</label>
        <select name="patientId" value={form.patientId} onChange={handleChange} className="mb-1 w-full rounded border p-2">
          <option value="">Choose a patient</option>
          <option value="new">+ New patient</option>
          {patients.map((p) => (
            <option key={p.id} value={p.id}>
              {p.name} - {p.phone}
            </option>
          ))}
        </select>
        {errors.patientId && <p className="mb-2 text-sm text-red-600">{errors.patientId}</p>}

        {form.patientId === 'new' && (
          <div className="mb-2 mt-2 grid gap-2 sm:grid-cols-2">
            <div>
              <input
                name="newName"
                value={form.newName}
                onChange={handleChange}
                placeholder="Full name"
                className="w-full rounded border p-2"
              />
              {errors.newName && <p className="text-sm text-red-600">{errors.newName}</p>}
            </div>
            <div>
              <input
                name="newPhone"
                value={form.newPhone}
                onChange={handleChange}
                placeholder="Phone"
                className="w-full rounded border p-2"
              />
              {errors.newPhone && <p className="text-sm text-red-600">{errors.newPhone}</p>}
            </div>
          </div>
        )}

        <label className="mb-1 mt-3 block text-sm">Doctor</label>
        <select name="doctorId" value={form.doctorId} onChange={handleChange} className="mb-1 w-full rounded border p-2">
          <option value="">Choose a doctor</option>
          {doctors.map((d) => (
            <option key={d.id} value={d.id}>
              {d.name} - {d.departmentName}
            </option>
          ))}
        </select>
        {errors.doctorId && <p className="mb-2 text-sm text-red-600">{errors.doctorId}</p>}

        <label className="mb-1 mt-3 block text-sm">Date</label>
        <input
          type="date"
          name="date"
          min={todayString()}
          value={form.date}
          onChange={handleChange}
          className="mb-1 w-full rounded border p-2"
        />
        {errors.date && <p className="mb-2 text-sm text-red-600">{errors.date}</p>}

        <label className="mb-1 mt-3 block text-sm">Time</label>
        {slotsMessage && <p className="mb-2 text-sm text-orange-600">{slotsMessage}</p>}
        {form.doctorId === '' || form.date === '' ? (
          <p className="mb-2 text-sm text-gray-500">Choose a doctor and a date to see the free times.</p>
        ) : (
          <div className="mb-1 flex flex-wrap gap-2">
            {slots.map((t) => (
              <button
                key={t}
                type="button"
                onClick={() => setForm({ ...form, time: t })}
                className={`rounded border px-3 py-1 text-sm ${form.time === t ? 'bg-teal-700 text-white' : ''}`}
              >
                {t}
              </button>
            ))}
          </div>
        )}
        {errors.time && <p className="mb-2 text-sm text-red-600">{errors.time}</p>}

        <label className="mb-1 mt-3 block text-sm">Reason (optional)</label>
        <textarea
          name="reason"
          rows="2"
          value={form.reason}
          onChange={handleChange}
          className="mb-4 w-full rounded border p-2"
        />

        {submitError && <p className="mb-3 text-sm text-red-600">{submitError}</p>}

        <button type="submit" disabled={saving} className="rounded bg-teal-700 px-4 py-2 text-white">
          {saving ? 'Booking...' : 'Book appointment'}
        </button>
      </form>
    </div>
  );
}

export default ReceptionBook;
