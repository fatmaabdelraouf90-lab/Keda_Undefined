import { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  Activity,
  AlertCircle,
  ArrowRight,
  CalendarCheck,
  CalendarDays,
  CalendarPlus,
  Clock3,
  Droplets,
  FileText,
  MapPin,
  Phone,
  Pill,
  RefreshCw,
  User,
} from 'lucide-react';
import Button from '../../components/common/Button';
import EmptyState from '../../components/common/EmptyState';
import Loader from '../../components/common/Loader';
import StatusBadge from '../../components/common/StatusBadge';
import { getPatientDashboard } from '../../services/patient.service';

function formatDate(dateStr) {
  if (!dateStr) return '—';
  const parsed = new Date(`${dateStr}T00:00:00`);
  if (Number.isNaN(parsed.getTime())) return dateStr;
  return parsed.toLocaleDateString('en-US', {
    weekday: 'short',
    month: 'short',
    day: 'numeric',
    year: 'numeric',
  });
}

export default function PatientDashboardPage() {
  const [dashboard, setDashboard] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const loadDashboard = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const data = await getPatientDashboard();
      setDashboard(data);
    } catch (err) {
      setError(err?.message || 'Unable to load your dashboard right now.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadDashboard();
  }, [loadDashboard]);

  if (loading) {
    return <Loader label="Loading patient dashboard..." />;
  }

  if (error) {
    return (
      <div className="soft-card p-8 text-center">
        <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-2xl bg-red-50 text-red-600">
          <AlertCircle size={24} />
        </div>
        <h2 className="mt-4 text-lg font-bold text-charcoal">Could not load dashboard</h2>
        <p className="muted mt-1">{error}</p>
        <div className="mt-5 flex justify-center">
          <Button onClick={loadDashboard}>
            <RefreshCw size={16} /> Try again
          </Button>
        </div>
      </div>
    );
  }

  const profile = dashboard?.profile || {};
  const stats = dashboard?.stats || { upcomingCount: 0, completedCount: 0, recordsCount: 0 };
  const nextAppointment = dashboard?.nextAppointment || null;
  const upcomingAppointments = dashboard?.upcomingAppointments || [];
  const recentRecords = dashboard?.recentRecords || [];

  const statCards = [
    {
      label: 'Upcoming appointments',
      value: stats.upcomingCount,
      hint: nextAppointment ? `Next: ${formatDate(nextAppointment.date)}` : 'No visits scheduled',
      icon: CalendarDays,
      accent: 'bg-[#eaf1e9] text-forest',
    },
    {
      label: 'Completed visits',
      value: stats.completedCount,
      hint: 'Past consultations attended',
      icon: CalendarCheck,
      accent: 'bg-[#f8e9e4] text-[#bd7866]',
    },
    {
      label: 'Medical records',
      value: stats.recordsCount,
      hint: 'Diagnoses & prescriptions',
      icon: FileText,
      accent: 'bg-[#e9edf3] text-[#54758a]',
    },
  ];

  return (
    <div className="space-y-6">
      <header className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
        <div>
          <p className="text-xs font-bold uppercase tracking-[.18em] text-terracotta">
            Patient portal
          </p>
          <h1 className="mt-1 text-2xl font-extrabold text-charcoal sm:text-3xl">
            Welcome, {profile.name || 'Patient'}
          </h1>
          <p className="muted mt-1">
            Review your upcoming visits, health summary, and recent clinical records.
          </p>
        </div>

        <div className="flex flex-wrap gap-3">
          <Link to="/patient/appointments">
            <Button variant="secondary">
              <CalendarDays size={16} /> View Appointments
            </Button>
          </Link>
          <Link to="/patient/book">
            <Button>
              <CalendarPlus size={16} /> Book Appointment
            </Button>
          </Link>
        </div>
      </header>

      <section className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
        {statCards.map(({ label, value, hint, icon: Icon, accent }) => (
          <div key={label} className="soft-card p-5">
            <div className="flex items-center justify-between">
              <p className="text-sm font-medium text-[#78817b]">{label}</p>
              <span className={`rounded-xl p-2.5 ${accent}`}>
                <Icon size={19} />
              </span>
            </div>
            <p className="mt-3 text-3xl font-extrabold text-charcoal">{value}</p>
            <p className="mt-1.5 text-xs text-[#89938b]">{hint}</p>
          </div>
        ))}
      </section>

      <section className="grid gap-6 lg:grid-cols-[1.35fr_.65fr]">
        <div className="soft-card p-6">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <p className="text-xs font-bold uppercase tracking-[.16em] text-terracotta">
                Up next
              </p>
              <h2 className="mt-1 text-lg font-bold text-charcoal">Next upcoming appointment</h2>
            </div>
            {nextAppointment && <StatusBadge status={nextAppointment.status} />}
          </div>

          {nextAppointment ? (
            <div className="mt-5 rounded-2xl border border-[#edf0ea] bg-[#fbfcfa] p-5">
              <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
                <div>
                  <p className="text-xl font-bold text-charcoal">{nextAppointment.doctorName}</p>
                  <p className="mt-0.5 text-sm font-medium text-forest">
                    {nextAppointment.departmentName} · {nextAppointment.doctorSpecialty}
                  </p>
                  {nextAppointment.reason && (
                    <p className="mt-2 text-xs text-[#78817b]">{nextAppointment.reason}</p>
                  )}
                </div>

                {nextAppointment.queueNumber && (
                  <div className="rounded-2xl bg-[#315b50] px-4 py-3 text-white sm:text-right">
                    <p className="text-[10px] font-bold uppercase tracking-wider text-white/70">
                      Queue number
                    </p>
                    <p className="mt-0.5 text-2xl font-extrabold">{nextAppointment.queueNumber}</p>
                  </div>
                )}
              </div>

              <div className="mt-5 grid gap-3 border-t border-[#e8ece4] pt-4 text-sm text-[#4d5952] sm:grid-cols-3">
                <div className="flex items-center gap-2">
                  <CalendarDays size={16} className="shrink-0 text-forest" />
                  <span>{formatDate(nextAppointment.date)}</span>
                </div>
                <div className="flex items-center gap-2">
                  <Clock3 size={16} className="shrink-0 text-forest" />
                  <span>{nextAppointment.timeLabel || nextAppointment.time}</span>
                </div>
                <div className="flex items-center gap-2">
                  <MapPin size={16} className="shrink-0 text-forest" />
                  <span>{nextAppointment.clinicRoom || nextAppointment.departmentName}</span>
                </div>
              </div>

              <div className="mt-5 flex flex-wrap gap-3">
                <Link
                  to="/patient/queue"
                  className="inline-flex items-center gap-1.5 rounded-xl bg-[#eaf1e9] px-4 py-2 text-xs font-bold text-forest hover:bg-[#dce8da]"
                >
                  <Activity size={14} /> Track Live Queue
                </Link>
                <Link
                  to="/patient/appointments"
                  className="inline-flex items-center gap-1.5 rounded-xl border border-[#dce4dc] bg-white px-4 py-2 text-xs font-bold text-charcoal hover:bg-[#f5f7f2]"
                >
                  Manage Appointment <ArrowRight size={14} />
                </Link>
              </div>
            </div>
          ) : (
            <div className="mt-5">
              <EmptyState
                title="No upcoming appointments"
                description="You don't have any scheduled visits right now. Book a consultation with one of our specialists."
              />
              <div className="mt-4 flex justify-center">
                <Link to="/patient/book">
                  <Button>
                    <CalendarPlus size={16} /> Book an Appointment
                  </Button>
                </Link>
              </div>
            </div>
          )}
        </div>

        <aside className="soft-card p-6">
          <div className="flex items-center justify-between">
            <h2 className="text-lg font-bold text-charcoal">Patient details</h2>
            <Link
              to="/patient/profile"
              className="text-xs font-bold text-forest hover:underline"
            >
              Edit profile
            </Link>
          </div>

          <div className="mt-5 flex items-center gap-3.5 rounded-2xl bg-[#f5f7f2] p-4">
            <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl bg-[#315b50] text-lg font-bold text-white">
              {profile.name?.[0] || 'P'}
            </div>
            <div className="min-w-0">
              <p className="truncate font-bold text-charcoal">{profile.name || '—'}</p>
              <p className="truncate text-xs text-[#78817b]">{profile.email || '—'}</p>
            </div>
          </div>

          <dl className="mt-5 space-y-3.5 text-sm">
            <div className="flex items-center justify-between gap-2">
              <dt className="flex items-center gap-2 text-[#78817b]">
                <Phone size={15} className="text-forest" /> Phone
              </dt>
              <dd className="font-semibold text-charcoal">{profile.phone || 'Not set'}</dd>
            </div>
            <div className="flex items-center justify-between gap-2">
              <dt className="flex items-center gap-2 text-[#78817b]">
                <Droplets size={15} className="text-terracotta" /> Blood type
              </dt>
              <dd className="rounded-full bg-[#fae9e7] px-2.5 py-0.5 text-xs font-bold text-[#9b4f45]">
                {profile.bloodType || '—'}
              </dd>
            </div>
            <div className="flex items-center justify-between gap-2">
              <dt className="flex items-center gap-2 text-[#78817b]">
                <User size={15} className="text-forest" /> Gender
              </dt>
              <dd className="font-semibold capitalize text-charcoal">
                {profile.gender ? profile.gender.toLowerCase() : '—'}
              </dd>
            </div>
            <div className="border-t border-[#edf0ea] pt-3">
              <dt className="text-xs font-semibold uppercase tracking-wider text-[#89938b]">
                Allergies
              </dt>
              <dd className="mt-1 text-sm font-medium text-charcoal">
                {profile.allergies || 'None reported'}
              </dd>
            </div>
          </dl>
        </aside>
      </section>

      <section className="grid gap-6 lg:grid-cols-2">
        <div className="soft-card p-6">
          <div className="flex items-center justify-between gap-2">
            <h2 className="text-lg font-bold text-charcoal">Upcoming appointments</h2>
            <Link
              to="/patient/appointments"
              className="inline-flex items-center gap-1 text-xs font-bold text-forest hover:underline"
            >
              View all <ArrowRight size={14} />
            </Link>
          </div>

          {upcomingAppointments.length === 0 ? (
            <div className="mt-5">
              <EmptyState
                title="No scheduled visits"
                description="Your upcoming appointments will appear here once booked."
              />
            </div>
          ) : (
            <div className="mt-4 divide-y divide-[#edf0ea]">
              {upcomingAppointments.map((appt) => (
                <div
                  key={appt.id}
                  className="flex flex-wrap items-center justify-between gap-3 py-4 first:pt-2 last:pb-0"
                >
                  <div>
                    <p className="font-bold text-charcoal">{appt.doctorName}</p>
                    <p className="text-xs text-[#78817b]">
                      {appt.departmentName} · {formatDate(appt.date)} at{' '}
                      {appt.timeLabel || appt.time}
                    </p>
                  </div>
                  <StatusBadge status={appt.status} />
                </div>
              ))}
            </div>
          )}
        </div>

        <div className="soft-card p-6">
          <div className="flex items-center justify-between gap-2">
            <h2 className="text-lg font-bold text-charcoal">Recent medical records</h2>
            <Link
              to="/patient/records"
              className="inline-flex items-center gap-1 text-xs font-bold text-forest hover:underline"
            >
              All records <ArrowRight size={14} />
            </Link>
          </div>

          {recentRecords.length === 0 ? (
            <div className="mt-5">
              <EmptyState
                title="No medical records yet"
                description="Visit summaries and prescriptions will appear here after your consultations."
              />
            </div>
          ) : (
            <div className="mt-4 divide-y divide-[#edf0ea]">
              {recentRecords.map((record) => (
                <div
                  key={record.id}
                  className="flex flex-col gap-2 py-4 first:pt-2 last:pb-0 sm:flex-row sm:items-center sm:justify-between"
                >
                  <div>
                    <p className="font-bold text-charcoal">{record.diagnosis}</p>
                    <p className="text-xs text-[#78817b]">
                      {record.doctorName} · {record.departmentName} · {formatDate(record.visitDate)}
                    </p>
                  </div>
                  <span className="inline-flex w-fit items-center gap-1.5 rounded-full bg-[#eaf1e9] px-3 py-1 text-xs font-semibold text-forest">
                    <Pill size={13} /> {record.prescription?.length || 0} prescribed
                  </span>
                </div>
              ))}
            </div>
          )}
        </div>
      </section>
    </div>
  );
}
