import { useEffect, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import {
  AlertCircle,
  ArrowLeft,
  Banknote,
  Briefcase,
  CalendarDays,
  CheckCircle2,
  Clock3,
  Stethoscope,
  Phone,
} from 'lucide-react';
import Button from '../../components/common/Button';
import EmptyState from '../../components/common/EmptyState';
import Loader from '../../components/common/Loader';
import api from '../../api/axios';

const unwrap = (res) => res.data?.data ?? res.data;

const apiMessage = (err, fallback) =>
  err?.response?.data?.message ||
  (err?.response ? fallback : 'Cannot reach the server. Make sure the backend is running.');

function initials(name = '') {
  return name
    .replace('Dr. ', '')
    .split(' ')
    .map((w) => w[0])
    .join('')
    .slice(0, 2);
}

export default function DoctorDetails() {
  const { id } = useParams();
  const navigate = useNavigate();

  const [doctor, setDoctor] = useState(null);
  const [dates, setDates] = useState([]);
  const [selectedDate, setSelectedDate] = useState('');
  const [slots, setSlots] = useState([]);
  const [selectedTime, setSelectedTime] = useState('');

  const [loading, setLoading] = useState(true);
  const [slotsLoading, setSlotsLoading] = useState(false);
  const [error, setError] = useState('');
  const [slotsError, setSlotsError] = useState('');

  useEffect(() => {
    let active = true;

    async function loadDoctorDetails() {
      setLoading(true);
      setError('');
      setDoctor(null);
      setDates([]);
      setSelectedDate('');
      setSlots([]);
      setSelectedTime('');

      try {
        const [doctorRes, datesRes] = await Promise.all([
          api.get(`/doctors/${id}`),
          api.get(`/doctors/${id}/available-dates`),
        ]);
        if (!active) return;

        const doctorData = unwrap(doctorRes);
        const availableDates = unwrap(datesRes) || [];
        setDoctor(doctorData);
        setDates(availableDates);

        const firstAvailable =
          availableDates.find((d) => d.availableCount > 0)?.date || availableDates[0]?.date || '';
        setSelectedDate(firstAvailable);
      } catch (err) {
        if (!active) return;
        setError(apiMessage(err, 'Unable to load doctor profile.'));
      } finally {
        if (active) setLoading(false);
      }
    }

    loadDoctorDetails();
    return () => {
      active = false;
    };
  }, [id]);

  useEffect(() => {
    if (!doctor || !selectedDate) {
      setSlots([]);
      return;
    }

    let active = true;

    async function loadSlots() {
      setSlotsLoading(true);
      setSlotsError('');
      setSelectedTime('');

      try {
        const res = await api.get(`/doctors/${doctor.id}/slots`, { params: { date: selectedDate } });
        if (!active) return;
        setSlots(unwrap(res) || []);
      } catch (err) {
        if (!active) return;
        setSlots([]);
        setSlotsError(apiMessage(err, 'Unable to load available time slots.'));
      } finally {
        if (active) setSlotsLoading(false);
      }
    }

    loadSlots();
    return () => {
      active = false;
    };
  }, [doctor, selectedDate]);

  const handleBookAppointment = () => {
    if (!doctor) return;
    const params = new URLSearchParams({ doctorId: String(doctor.id) });
    if (selectedDate) params.set('date', selectedDate);
    if (selectedTime) params.set('time', selectedTime);

    navigate(`/patient/book?${params.toString()}`, {
      state: {
        doctorId: doctor.id,
        date: selectedDate || undefined,
        time: selectedTime || undefined,
      },
    });
  };

  if (loading) {
    return (
      <div className="mx-auto max-w-7xl px-5 py-14 lg:px-8">
        <Loader label="Loading doctor profile..." />
      </div>
    );
  }

  if (error || !doctor) {
    return (
      <div className="mx-auto max-w-3xl px-5 py-14 lg:px-8">
        <EmptyState
          title="Doctor not found"
          description={
            error ||
            'We could not find a specialist matching this ID. Please browse our available doctors.'
          }
        />
        <div className="mt-6 flex justify-center">
          <Link to="/doctors">
            <Button variant="secondary">
              <ArrowLeft size={16} /> Back to Doctors
            </Button>
          </Link>
        </div>
      </div>
    );
  }

  const departmentLabel = doctor.departmentName;
  const availableSlotCount = slots.filter((slot) => slot.available).length;

  return (
    <div className="mx-auto max-w-7xl px-5 py-10 lg:px-8 lg:py-14">
      <Link
        to="/doctors"
        className="inline-flex items-center gap-2 text-sm font-semibold text-forest hover:underline"
      >
        <ArrowLeft size={16} /> Back to all doctors
      </Link>

      <div className="mt-6 grid gap-8 lg:grid-cols-[1.15fr_.85fr] lg:items-start">
        <div className="space-y-6">
          <section className="soft-card overflow-hidden p-6 sm:p-8">
            <div className="flex flex-col gap-6 sm:flex-row sm:items-start">
              {doctor.photo ? (
                <img
                  src={doctor.photo}
                  alt={doctor.name}
                  className="h-56 w-full rounded-2xl object-cover object-top sm:h-48 sm:w-44 sm:shrink-0"
                />
              ) : (
                <div className="flex h-56 w-full items-center justify-center rounded-2xl bg-[#eaf1e9] text-6xl font-bold text-forest sm:h-48 sm:w-44 sm:shrink-0">
                  {initials(doctor.name)}
                </div>
              )}

              <div className="flex-1">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="inline-flex items-center gap-1.5 rounded-full bg-[#eaf1e9] px-3 py-1 text-xs font-bold text-forest">
                    <Stethoscope size={13} /> {departmentLabel}
                  </span>
                </div>

                <h1 className="mt-3 text-2xl font-extrabold text-charcoal sm:text-3xl">
                  {doctor.name}
                </h1>
                <p className="mt-1 text-sm font-semibold text-terracotta">{doctor.specialty}</p>

                <div className="mt-5 grid gap-3 text-sm text-[#536059] sm:grid-cols-2">
                  <div className="flex items-center gap-2.5">
                    <Briefcase size={16} className="shrink-0 text-forest" />
                    <span>{doctor.experienceYears} years experience</span>
                  </div>
                  <div className="flex items-center gap-2.5">
                    <Banknote size={16} className="shrink-0 text-forest" />
                    <span>{doctor.fee} EGP consultation fee</span>
                  </div>
                  {doctor.phone && (
                    <div className="flex items-center gap-2.5">
                      <Phone size={16} className="shrink-0 text-forest" />
                      <span>{doctor.phone}</span>
                    </div>
                  )}
                </div>
              </div>
            </div>
          </section>

          <section className="soft-card p-6 sm:p-8">
            <h2 className="text-lg font-bold text-charcoal">About {doctor.name}</h2>
            <p className="muted mt-3 leading-7">{doctor.bio}</p>

            <div className="mt-6 grid gap-4 border-t border-[#edf0ea] pt-6 sm:grid-cols-2">
              <div className="rounded-2xl bg-[#f7f8f4] p-4">
                <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-forest">
                  <Stethoscope size={16} /> Department
                </div>
                <p className="mt-2 text-sm font-semibold text-charcoal">{departmentLabel}</p>
              </div>

              <div className="rounded-2xl bg-[#f7f8f4] p-4">
                <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-forest">
                  <Clock3 size={16} /> Clinic Hours
                </div>
                <p className="mt-2 text-sm font-semibold text-charcoal">
                  {doctor.workDays?.join(', ')} · {doctor.startTime} – {doctor.endTime}
                </p>
              </div>
            </div>
          </section>
        </div>

        <aside className="soft-card p-6 sm:p-8">
          <div className="flex items-center justify-between gap-2">
            <div>
              <p className="text-xs font-bold uppercase tracking-[.18em] text-terracotta">
                Schedule
              </p>
              <h2 className="mt-1 text-xl font-bold text-charcoal">Available Appointments</h2>
            </div>
            <span className="rounded-xl bg-[#eaf1e9] p-2.5 text-forest">
              <CalendarDays size={20} />
            </span>
          </div>

          <div className="mt-6">
            <p className="field-label">1. Select a date</p>
            {dates.length === 0 ? (
              <p className="rounded-xl bg-[#f7f8f4] p-4 text-sm text-[#78817b]">
                No upcoming appointment dates are currently scheduled.
              </p>
            ) : (
              <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-3 lg:grid-cols-2">
                {dates.map((item) => {
                  const isSelected = selectedDate === item.date;
                  return (
                    <button
                      key={item.date}
                      type="button"
                      onClick={() => setSelectedDate(item.date)}
                      className={`rounded-xl border px-3 py-2.5 text-left transition ${
                        isSelected
                          ? 'border-forest bg-[#eaf1e9] text-forest ring-2 ring-[#315b50]/15'
                          : 'border-[#e4e7df] bg-white text-charcoal hover:border-forest/50 hover:bg-[#fbfcfa]'
                      }`}
                    >
                      <span className="block text-sm font-bold">{item.label}</span>
                      <span className="mt-0.5 block text-xs text-[#78817b]">
                        {item.availableCount} slots open
                      </span>
                    </button>
                  );
                })}
              </div>
            )}
          </div>

          {selectedDate && (
            <div className="mt-6">
              <div className="mb-2 flex items-center justify-between">
                <p className="field-label mb-0">2. Available time slots</p>
                {!slotsLoading && (
                  <span className="text-xs text-[#78817b]">
                    {availableSlotCount} of {slots.length} available
                  </span>
                )}
              </div>

              {slotsLoading ? (
                <Loader label="Checking available slots..." />
              ) : slotsError ? (
                <div className="flex items-center gap-2 rounded-xl bg-red-50 p-3 text-sm text-red-700">
                  <AlertCircle size={16} />
                  <span>{slotsError}</span>
                </div>
              ) : slots.length === 0 ? (
                <p className="rounded-xl bg-[#f7f8f4] p-4 text-sm text-[#78817b]">
                  No slots available for this date.
                </p>
              ) : (
                <div className="grid grid-cols-3 gap-2">
                  {slots.map((slot) => {
                    const isSelected = selectedTime === slot.time;
                    return (
                      <button
                        key={slot.time}
                        type="button"
                        disabled={!slot.available}
                        onClick={() => setSelectedTime(slot.time)}
                        className={`rounded-xl border px-2.5 py-2.5 text-xs font-semibold transition ${
                          !slot.available
                            ? 'cursor-not-allowed border-[#eceee8] bg-[#f4f5f1] text-[#b0b7b2] line-through'
                            : isSelected
                            ? 'border-forest bg-forest text-white shadow-sm'
                            : 'border-[#dce4dc] bg-white text-charcoal hover:border-forest hover:bg-[#f2f6f1]'
                        }`}
                      >
                        {slot.label}
                      </button>
                    );
                  })}
                </div>
              )}
            </div>
          )}

          {selectedDate && selectedTime && (
            <div className="mt-5 flex items-center gap-2 rounded-xl bg-[#edf5ec] px-3.5 py-2.5 text-xs font-semibold text-forest">
              <CheckCircle2 size={16} className="shrink-0" />
              <span>
                Selected: {dates.find((d) => d.date === selectedDate)?.label || selectedDate} at{' '}
                {slots.find((s) => s.time === selectedTime)?.label || selectedTime}
              </span>
            </div>
          )}

          <div className="mt-6 border-t border-[#edf0ea] pt-6">
            <Button onClick={handleBookAppointment} className="w-full" disabled={!selectedTime}>
              <CalendarDays size={17} /> Book Appointment
            </Button>
           <p className="mt-3 text-center text-xs text-[#89938b]">
  {selectedTime
    ? 'You can review and confirm your booking details on the next step.'
    : 'Please select a date and time to continue.'}
</p>
          </div>
        </aside>
      </div>
    </div>
  );
}