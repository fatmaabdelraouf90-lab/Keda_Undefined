
import { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  AlertCircle,
  CalendarClock,
  CalendarDays,
  CalendarPlus,
  CheckCircle2,
  Clock3,
  RefreshCw,
  Search,
  XCircle,
} from 'lucide-react';

import Button from '../../components/common/Button';
import DataTable from '../../components/common/DataTable';
import EmptyState from '../../components/common/EmptyState';
import Loader from '../../components/common/Loader';
import Modal from '../../components/common/Modal';
import StatusBadge from '../../components/common/StatusBadge';

import {
  cancelAppointment,
  getMyAppointments,
  rescheduleAppointment,
} from '../../services/patient.service';

import {
  getDoctorAvailableDates,
  getDoctorAvailableSlots,
} from '../../services/public.service';

const STATUS_FILTERS = [
  { label: 'All', value: 'All' },
  { label: 'Pending', value: 'PENDING' },
  { label: 'Confirmed', value: 'CONFIRMED' },
  { label: 'Completed', value: 'COMPLETED' },
  { label: 'Cancelled', value: 'CANCELLED' },
];

const CANCELLABLE_STATUSES = new Set(['PENDING', 'CONFIRMED']);

function normalizeStatus(status) {
  return String(status || '').toUpperCase();
}

function canModifyAppointment(appointment) {
  const status = normalizeStatus(appointment.status);

  const appointmentDateTime = new Date(
    `${appointment.date}T${appointment.time}`
  );

  const hasValidDateTime = !Number.isNaN(appointmentDateTime.getTime());
  const isUpcoming = hasValidDateTime && appointmentDateTime >= new Date();

  return isUpcoming && CANCELLABLE_STATUSES.has(status);
}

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

function getErrorMessage(error, fallback) {
  return (
    error?.response?.data?.message ||
    error?.response?.data?.error ||
    error?.message ||
    fallback
  );
}

export default function MyAppointments() {
  const [appointments, setAppointments] = useState([]);
  const [statusFilter, setStatusFilter] = useState('All');
  const [timeframe, setTimeframe] = useState('all');
  const [searchQuery, setSearchQuery] = useState('');

  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [feedback, setFeedback] = useState(null);

  // Cancel modal
  const [cancelTarget, setCancelTarget] = useState(null);
  const [cancelling, setCancelling] = useState(false);
  const [cancelError, setCancelError] = useState('');

  // Reschedule modal
  const [rescheduleTarget, setRescheduleTarget] = useState(null);
  const [availableDates, setAvailableDates] = useState([]);
  const [rescheduleDate, setRescheduleDate] = useState('');
  const [availableSlots, setAvailableSlots] = useState([]);
  const [rescheduleTime, setRescheduleTime] = useState('');
  const [datesLoading, setDatesLoading] = useState(false);
  const [slotsLoading, setSlotsLoading] = useState(false);
  const [rescheduleError, setRescheduleError] = useState('');
  const [rescheduling, setRescheduling] = useState(false);

  const loadAppointments = useCallback(async () => {
    setLoading(true);
    setError('');

    try {
      const data = await getMyAppointments({
        status: statusFilter,
        timeframe,
        search: searchQuery.trim(),
      });

      setAppointments(Array.isArray(data) ? data : []);
    } catch (err) {
      setError(
        getErrorMessage(err, 'Unable to load your appointments.')
      );
    } finally {
      setLoading(false);
    }
  }, [statusFilter, timeframe, searchQuery]);

  useEffect(() => {
    loadAppointments();
  }, [loadAppointments]);

  // Cancel appointment
  const openCancelModal = (appointment) => {
    setCancelTarget(appointment);
    setCancelError('');
  };

  const closeCancelModal = () => {
    if (cancelling) return;

    setCancelTarget(null);
    setCancelError('');
  };

  const handleConfirmCancel = async () => {
    if (!cancelTarget) return;

    setCancelling(true);
    setCancelError('');
    setFeedback(null);

    try {
      const updated = await cancelAppointment(cancelTarget.id);

      setCancelTarget(null);

      setFeedback({
        type: 'success',
        message: `Appointment with ${updated?.doctorName || cancelTarget.doctorName} on ${formatDate(updated?.date || cancelTarget.date)} was cancelled.`,
      });

      await loadAppointments();
    } catch (err) {
      setCancelError(
        getErrorMessage(err, 'Could not cancel this appointment.')
      );
    } finally {
      setCancelling(false);
    }
  };

  // Open reschedule modal
  const openRescheduleModal = async (appointment) => {
    setRescheduleTarget(appointment);
    setAvailableDates([]);
    setRescheduleDate('');
    setAvailableSlots([]);
    setRescheduleTime('');
    setRescheduleError('');
    setDatesLoading(true);

    try {
      const dates = await getDoctorAvailableDates(appointment.doctorId);

      const openDates = (dates || []).filter(
        (item) => Number(item.availableCount) > 0
      );

      setAvailableDates(openDates);

      const firstOpenDate = openDates[0]?.date || '';

      setRescheduleDate(firstOpenDate);
    } catch (err) {
      setRescheduleError(
        getErrorMessage(
          err,
          'Unable to load available dates for this doctor.'
        )
      );
    } finally {
      setDatesLoading(false);
    }
  };

  const closeRescheduleModal = () => {
    if (rescheduling) return;

    setRescheduleTarget(null);
    setAvailableDates([]);
    setRescheduleDate('');
    setAvailableSlots([]);
    setRescheduleTime('');
    setRescheduleError('');
  };

  // Load slots after selecting a date
  useEffect(() => {
    if (!rescheduleTarget || !rescheduleDate) {
      setAvailableSlots([]);
      setRescheduleTime('');
      return;
    }

    let active = true;

    async function fetchSlots() {
      setSlotsLoading(true);
      setRescheduleError('');
      setRescheduleTime('');

      try {
        const slots = await getDoctorAvailableSlots(
          rescheduleTarget.doctorId,
          rescheduleDate
        );

        if (!active) return;

        setAvailableSlots(slots || []);
      } catch (err) {
        if (!active) return;

        setAvailableSlots([]);

        setRescheduleError(
          getErrorMessage(err, 'Unable to load time slots.')
        );
      } finally {
        if (active) setSlotsLoading(false);
      }
    }

    fetchSlots();

    return () => {
      active = false;
    };
  }, [rescheduleTarget, rescheduleDate]);

  // Confirm reschedule
  const handleConfirmReschedule = async (e) => {
    e.preventDefault();

    if (!rescheduleTarget) return;

    const selectedSlot = availableSlots.find(
      (slot) =>
        slot.time === rescheduleTime && slot.available
    );

    if (!rescheduleDate || !selectedSlot) {
      setRescheduleError(
        'Please choose an available date and time slot.'
      );
      return;
    }

    setRescheduling(true);
    setRescheduleError('');
    setFeedback(null);

    try {
      const updated = await rescheduleAppointment(
        rescheduleTarget.id,
        {
          date: rescheduleDate,
          time: rescheduleTime,
        }
      );

      setRescheduleTarget(null);

      setFeedback({
        type: 'success',
        message: `Appointment rescheduled to ${formatDate(updated?.date || rescheduleDate)} at ${updated?.timeLabel || updated?.time || rescheduleTime}.`,
      });

      await loadAppointments();
    } catch (err) {
      setRescheduleError(
        getErrorMessage(err, 'Could not reschedule this appointment.')
      );
    } finally {
      setRescheduling(false);
    }
  };

  const clearFilters = () => {
    setStatusFilter('All');
    setTimeframe('all');
    setSearchQuery('');
  };

  const columns = [
    {
      key: 'doctor',
      label: 'Doctor & Department',
      render: (row) => (
        <div>
          <p className="font-bold text-charcoal">
            {row.doctorName || 'Doctor'}
          </p>

          <p className="text-xs text-[#78817b]">
            {row.departmentName || 'Department'}
            {row.doctorSpecialty
              ? ` · ${row.doctorSpecialty}`
              : ''}
          </p>
        </div>
      ),
    },
    {
      key: 'schedule',
      label: 'Date & Time',
      render: (row) => (
        <div>
          <p className="font-semibold text-charcoal">
            {formatDate(row.date)}
          </p>

          <p className="text-xs text-[#78817b]">
            {row.timeLabel || row.time || '—'}
          </p>
        </div>
      ),
    },
    {
      key: 'reason',
      label: 'Reason',
      render: (row) => (
        <span className="block max-w-xs whitespace-normal text-xs leading-5 text-[#4d5952]">
          {row.reason || '—'}
        </span>
      ),
    },
    {
      key: 'status',
      label: 'Status',
      render: (row) => (
        <StatusBadge status={normalizeStatus(row.status)} />
      ),
    },
    {
      key: 'actions',
      label: 'Actions',
      render: (row) => {
        const canModify = canModifyAppointment(row);

        if (!canModify) {
          return (
            <span className="text-xs text-[#9aa39c]">
              No actions
            </span>
          );
        }

        return (
          <div className="flex items-center gap-2">
            <Button
              variant="secondary"
              className="px-3 py-1.5 text-xs"
              onClick={() => openRescheduleModal(row)}
            >
              <CalendarClock size={14} /> Reschedule
            </Button>

            <Button
              variant="ghost"
              className="px-3 py-1.5 text-xs text-[#b65e54] hover:bg-[#fae9e7]"
              onClick={() => openCancelModal(row)}
            >
              <XCircle size={14} /> Cancel
            </Button>
          </div>
        );
      },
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
            My appointments
          </h1>

          <p className="muted mt-1">
            View your consultations, reschedule visits, or cancel bookings.
          </p>
        </div>

        <Link to="/patient/book">
          <Button>
            <CalendarPlus size={16} /> Book Appointment
          </Button>
        </Link>
      </header>

      {/* Feedback */}
      {feedback && (
        <div
          className={`flex items-center justify-between gap-3 rounded-2xl border p-4 text-sm font-medium ${
            feedback.type === 'success'
              ? 'border-[#cfe0cd] bg-[#edf5ec] text-forest'
              : 'border-red-200 bg-red-50 text-red-700'
          }`}
        >
          <span className="flex items-center gap-2">
            <CheckCircle2 size={18} className="shrink-0" />
            {feedback.message}
          </span>

          <button
            type="button"
            onClick={() => setFeedback(null)}
            className="text-xs font-bold underline"
          >
            Dismiss
          </button>
        </div>
      )}

      {/* Filters */}
      <section className="soft-card space-y-4 p-5">
        <div className="flex flex-wrap gap-2">
          {STATUS_FILTERS.map((status) => {
            const active = statusFilter === status.value;

            return (
              <button
                key={status.value}
                type="button"
                onClick={() => setStatusFilter(status.value)}
                className={`rounded-xl px-3.5 py-2 text-xs font-bold transition ${
                  active
                    ? 'bg-forest text-white'
                    : 'bg-[#f4f6f1] text-[#5c6861] hover:bg-[#eaf1e9] hover:text-forest'
                }`}
              >
                {status.label}
              </button>
            );
          })}
        </div>

        <div className="flex flex-col gap-3 sm:flex-row">
          <div className="flex flex-wrap gap-2">
            {[
              { label: 'All dates', value: 'all' },
              { label: 'Upcoming', value: 'upcoming' },
              { label: 'Past', value: 'past' },
            ].map((item) => (
              <button
                key={item.value}
                type="button"
                onClick={() => setTimeframe(item.value)}
                className={`rounded-xl px-3.5 py-2 text-xs font-bold transition ${
                  timeframe === item.value
                    ? 'bg-[#eaf1e9] text-forest ring-1 ring-forest/20'
                    : 'bg-[#f4f6f1] text-[#5c6861] hover:bg-[#eaf1e9]'
                }`}
              >
                {item.label}
              </button>
            ))}
          </div>

          <div className="relative w-full sm:ml-auto sm:max-w-xs">
            <Search
              size={16}
              className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-[#89938b]"
            />

            <input
              type="search"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search appointments..."
              aria-label="Search appointments"
              className="input-base py-2.5 pl-10"
            />
          </div>
        </div>
      </section>

      {/* Appointment list */}
      {loading ? (
        <div className="soft-card p-6">
          <Loader label="Loading your appointments..." />
        </div>
      ) : error ? (
        <div className="soft-card p-8 text-center">
          <AlertCircle size={26} className="mx-auto text-red-600" />

          <h2 className="mt-4 text-lg font-bold text-charcoal">
            Could not load appointments
          </h2>

          <p className="muted mt-1">{error}</p>

          <div className="mt-5 flex justify-center">
            <Button onClick={loadAppointments}>
              <RefreshCw size={16} /> Try again
            </Button>
          </div>
        </div>
      ) : appointments.length === 0 ? (
        <div className="soft-card p-6">
          <EmptyState
            title="No appointments found"
            description={
              statusFilter !== 'All' ||
              timeframe !== 'all' ||
              searchQuery.trim()
                ? 'No appointments match your current filters.'
                : 'You have not booked any appointments yet.'
            }
          />

          <div className="mt-5 flex flex-wrap justify-center gap-3">
            {(statusFilter !== 'All' ||
              timeframe !== 'all' ||
              searchQuery.trim()) && (
              <Button variant="secondary" onClick={clearFilters}>
                Clear filters
              </Button>
            )}

            <Link to="/patient/book">
              <Button>
                <CalendarPlus size={16} /> Book an Appointment
              </Button>
            </Link>
          </div>
        </div>
      ) : (
        <>
          <div className="soft-card hidden overflow-hidden md:block">
            <DataTable columns={columns} rows={appointments} />
          </div>

          {/* Mobile cards */}
          <div className="space-y-4 md:hidden">
            {appointments.map((row) => {
              const canModify = canModifyAppointment(row);

              return (
                <article key={row.id} className="soft-card p-5">
                  <div className="flex items-start justify-between gap-3">
                    <div>
                      <p className="font-bold text-charcoal">
                        {row.doctorName || 'Doctor'}
                      </p>

                      <p className="text-xs font-medium text-forest">
                        {row.departmentName || 'Department'}
                        {row.doctorSpecialty
                          ? ` · ${row.doctorSpecialty}`
                          : ''}
                      </p>
                    </div>

                    <StatusBadge status={normalizeStatus(row.status)} />
                  </div>

                  <div className="mt-4 space-y-2 text-xs text-[#536059]">
                    <p className="flex items-center gap-2">
                      <CalendarDays size={14} className="text-forest" />
                      <span>{formatDate(row.date)}</span>
                    </p>

                    <p className="flex items-center gap-2">
                      <Clock3 size={14} className="text-forest" />
                      <span>{row.timeLabel || row.time || '—'}</span>
                    </p>

                    {row.reason && (
                      <p className="rounded-xl bg-[#f7f8f4] p-3 text-[#4d5952]">
                        {row.reason}
                      </p>
                    )}
                  </div>

                  {canModify ? (
                    <div className="mt-4 flex flex-wrap gap-2 border-t border-[#edf0ea] pt-4">
                      <Button
                        variant="secondary"
                        className="flex-1 px-3 py-2 text-xs"
                        onClick={() => openRescheduleModal(row)}
                      >
                        <CalendarClock size={14} /> Reschedule
                      </Button>

                      <Button
                        variant="ghost"
                        className="flex-1 px-3 py-2 text-xs text-[#b65e54] hover:bg-[#fae9e7]"
                        onClick={() => openCancelModal(row)}
                      >
                        <XCircle size={14} /> Cancel
                      </Button>
                    </div>
                  ) : (
                    <div className="mt-4 border-t border-[#edf0ea] pt-4">
                      <span className="text-xs text-[#9aa39c]">
                        No actions
                      </span>
                    </div>
                  )}
                </article>
              );
            })}
          </div>
        </>
      )}

      {/* Cancel modal */}
      <Modal
        open={!!cancelTarget}
        onClose={closeCancelModal}
        title="Cancel appointment"
      >
        {cancelTarget && (
          <div className="space-y-4">
            <p className="text-sm leading-6 text-[#536059]">
              Are you sure you want to cancel your appointment with{' '}
              <span className="font-bold text-charcoal">
                {cancelTarget.doctorName}
              </span>{' '}
              on{' '}
              <span className="font-bold text-charcoal">
                {formatDate(cancelTarget.date)}
              </span>{' '}
              at{' '}
              <span className="font-bold text-charcoal">
                {cancelTarget.timeLabel || cancelTarget.time}
              </span>
              ?
            </p>

            {cancelError && (
              <p className="rounded-xl bg-red-50 p-3 text-xs font-medium text-red-700">
                {cancelError}
              </p>
            )}

            <div className="flex flex-wrap justify-end gap-3 pt-2">
              <Button
                variant="secondary"
                onClick={closeCancelModal}
                disabled={cancelling}
              >
                Keep Appointment
              </Button>

              <Button
                onClick={handleConfirmCancel}
                disabled={cancelling}
                className="bg-[#b65e54] hover:bg-[#9c4c43]"
              >
                {cancelling ? 'Cancelling...' : 'Yes, Cancel Appointment'}
              </Button>
            </div>
          </div>
        )}
      </Modal>

      {/* Reschedule modal */}
      <Modal
        open={!!rescheduleTarget}
        onClose={closeRescheduleModal}
        title="Reschedule appointment"
      >
        {rescheduleTarget && (
          <form onSubmit={handleConfirmReschedule} className="space-y-5">
            <div className="rounded-2xl bg-[#f7f8f4] p-3.5 text-sm">
              <p className="font-bold text-charcoal">
                {rescheduleTarget.doctorName}
              </p>

              <p className="text-xs text-[#78817b]">
                Current: {formatDate(rescheduleTarget.date)} at{' '}
                {rescheduleTarget.timeLabel || rescheduleTarget.time}
              </p>
            </div>

            {datesLoading ? (
              <Loader label="Loading available dates..." />
            ) : availableDates.length === 0 ? (
              <p className="rounded-xl bg-[#f7f8f4] p-4 text-sm text-[#78817b]">
                No available dates for this doctor.
              </p>
            ) : (
              <div>
                <p className="field-label">Select a new date</p>

                <div className="grid grid-cols-2 gap-2">
                  {availableDates.map((item) => {
                    const selected = rescheduleDate === item.date;

                    return (
                      <button
                        key={item.date}
                        type="button"
                        onClick={() => {
                          setRescheduleDate(item.date);
                          setRescheduleError('');
                        }}
                        className={`rounded-xl border px-3 py-2 text-left text-xs transition ${
                          selected
                            ? 'border-forest bg-[#eaf1e9] text-forest ring-2 ring-[#315b50]/15'
                            : 'border-[#e4e7df] bg-white text-charcoal hover:border-forest/50'
                        }`}
                      >
                        <span className="block font-bold">
                          {item.label || item.date}
                        </span>

                        <span className="text-[#78817b]">
                          {item.availableCount} open
                        </span>
                      </button>
                    );
                  })}
                </div>
              </div>
            )}

            {rescheduleDate && (
              <div>
                <p className="field-label">Select a new time slot</p>

                {slotsLoading ? (
                  <Loader label="Loading time slots..." />
                ) : availableSlots.length === 0 ? (
                  <p className="rounded-xl bg-[#f7f8f4] p-4 text-sm text-[#78817b]">
                    No slots available on this date.
                  </p>
                ) : (
                  <div className="grid grid-cols-3 gap-2">
                    {availableSlots.map((slot) => {
                      const selected = rescheduleTime === slot.time;

                      return (
                        <button
                          key={slot.time}
                          type="button"
                          disabled={!slot.available}
                          onClick={() => {
                            setRescheduleTime(slot.time);
                            setRescheduleError('');
                          }}
                          className={`rounded-xl border px-2.5 py-2 text-xs font-semibold transition ${
                            !slot.available
                              ? 'cursor-not-allowed border-[#eceee8] bg-[#f4f5f1] text-[#b0b7b2] line-through'
                              : selected
                              ? 'border-forest bg-forest text-white'
                              : 'border-[#dce4dc] bg-white text-charcoal hover:border-forest'
                          }`}
                        >
                          {slot.label || slot.time}
                        </button>
                      );
                    })}
                  </div>
                )}
              </div>
            )}

            {rescheduleError && (
              <p className="rounded-xl bg-red-50 p-3 text-xs font-medium text-red-700">
                {rescheduleError}
              </p>
            )}

            <div className="flex flex-wrap justify-end gap-3 pt-2">
              <Button
                variant="secondary"
                onClick={closeRescheduleModal}
                disabled={rescheduling}
              >
                Close
              </Button>

              <Button
                type="submit"
                disabled={
                  rescheduling ||
                  datesLoading ||
                  slotsLoading ||
                  !rescheduleTime
                }
              >
                {rescheduling ? 'Saving...' : 'Confirm Reschedule'}
              </Button>
            </div>
          </form>
        )}
      </Modal>
    </div>
  );
}
