
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Link, useLocation, useNavigate, useSearchParams } from 'react-router-dom';
import {
  AlertCircle,
  ArrowLeft,
  Banknote,
  CalendarCheck2,
  CalendarDays,
  CheckCircle2,
  Clock3,
  RefreshCw,
  Stethoscope,
} from 'lucide-react';

import Button from '../../components/common/Button';
import EmptyState from '../../components/common/EmptyState';
import Loader from '../../components/common/Loader';
import Select from '../../components/common/Select';

import { bookAppointment } from '../../services/patient.service';
import {
  getDepartments,
  getDoctorAvailableDates,
  getDoctorAvailableSlots,
  getDoctors,
} from '../../services/public.service';

const getErrorMessage = (error, fallback) =>
  error?.response?.data?.message ||
  error?.response?.data?.error ||
  error?.message ||
  fallback;

export default function BookAppointment() {
  const navigate = useNavigate();
  const location = useLocation();
  const [searchParams] = useSearchParams();

  const initialDoctorId =
    searchParams.get('doctorId') ||
    (location.state?.doctorId ? String(location.state.doctorId) : '');

  const initialDateRef = useRef(
    searchParams.get('date') || location.state?.date || ''
  );

  const initialTimeRef = useRef(
    searchParams.get('time') || location.state?.time || ''
  );

  const [departments, setDepartments] = useState([]);
  const [doctors, setDoctors] = useState([]);
  const [selectedDepartment, setSelectedDepartment] = useState('');
  const [selectedDoctorId, setSelectedDoctorId] = useState(initialDoctorId);

  const [dates, setDates] = useState([]);
  const [selectedDate, setSelectedDate] = useState('');
  const [slots, setSlots] = useState([]);
  const [selectedTime, setSelectedTime] = useState('');
  const [reason, setReason] = useState('');

  const [initialLoading, setInitialLoading] = useState(true);
  const [initialError, setInitialError] = useState('');

  const [datesLoading, setDatesLoading] = useState(false);
  const [slotsLoading, setSlotsLoading] = useState(false);
  const [availabilityError, setAvailabilityError] = useState('');

  const [submitting, setSubmitting] = useState(false);
  const [submitError, setSubmitError] = useState('');
  const [fieldErrors, setFieldErrors] = useState({});
  const [bookingSuccess, setBookingSuccess] = useState(null);

  const redirectTimerRef = useRef(null);

  useEffect(() => {
    return () => {
      if (redirectTimerRef.current) {
        clearTimeout(redirectTimerRef.current);
      }
    };
  }, []);

  // Load departments and doctors
  const loadCatalog = useCallback(async () => {
    setInitialLoading(true);
    setInitialError('');

    try {
      const [deptList, doctorList] = await Promise.all([
        getDepartments(),
        getDoctors(),
      ]);

      setDepartments(deptList || []);
      setDoctors(doctorList || []);

      if (initialDoctorId) {
        const preselected = (doctorList || []).find(
          (doc) => String(doc.id) === String(initialDoctorId)
        );

        if (preselected) {
          setSelectedDoctorId(String(preselected.id));
          setSelectedDepartment(
            preselected.departmentId
              ? String(preselected.departmentId)
              : ''
          );
        } else {
          setSelectedDoctorId('');
        }
      }
    } catch (err) {
      setInitialError(
        getErrorMessage(
          err,
          'Unable to load departments and doctors.'
        )
      );
    } finally {
      setInitialLoading(false);
    }
  }, [initialDoctorId]);

  useEffect(() => {
    loadCatalog();
  }, [loadCatalog]);

  // Filter doctors by department
  const filteredDoctors = useMemo(() => {
    if (!selectedDepartment) return doctors;

    return doctors.filter(
      (doc) =>
        String(doc.departmentId) === String(selectedDepartment)
    );
  }, [doctors, selectedDepartment]);

  const selectedDoctor = useMemo(
    () =>
      doctors.find(
        (doc) => String(doc.id) === String(selectedDoctorId)
      ) || null,
    [doctors, selectedDoctorId]
  );

  // Selected date and time labels
  const selectedDateLabel =
    dates.find((item) => item.date === selectedDate)?.label ||
    selectedDate;

  const selectedTimeLabel =
    slots.find((item) => item.time === selectedTime)?.label ||
    selectedTime;

  // Load available dates when doctor changes
  useEffect(() => {
    if (!selectedDoctorId) {
      setDates([]);
      setSelectedDate('');
      setSlots([]);
      setSelectedTime('');
      return;
    }

    let active = true;

    async function loadDates() {
      setDatesLoading(true);
      setAvailabilityError('');
      setDates([]);
      setSelectedDate('');
      setSlots([]);
      setSelectedTime('');

      try {
        const availableDates =
          await getDoctorAvailableDates(selectedDoctorId);

        if (!active) return;

        setDates(availableDates || []);

        const requestedDate = initialDateRef.current;
        initialDateRef.current = '';

        const matchedRequested = requestedDate
          ? (availableDates || []).find(
              (item) => item.date === requestedDate
            )
          : null;

        const requestedDateIsOpen =
          matchedRequested &&
          Number(matchedRequested.availableCount) > 0;

        const firstOpen = (availableDates || []).find(
          (item) => Number(item.availableCount) > 0
        );

        const defaultDate = requestedDateIsOpen
          ? matchedRequested.date
          : firstOpen?.date || '';

        setSelectedDate(defaultDate);
      } catch (err) {
        if (!active) return;

        setAvailabilityError(
          getErrorMessage(
            err,
            'Unable to load available dates.'
          )
        );
      } finally {
        if (active) setDatesLoading(false);
      }
    }

    loadDates();

    return () => {
      active = false;
    };
  }, [selectedDoctorId]);

  // Load available time slots when date changes
  useEffect(() => {
    if (!selectedDoctorId || !selectedDate) {
      setSlots([]);
      setSelectedTime('');
      return;
    }

    let active = true;

    async function loadSlots() {
      setSlotsLoading(true);
      setAvailabilityError('');
      setSlots([]);
      setSelectedTime('');

      try {
        const slotList = await getDoctorAvailableSlots(
          selectedDoctorId,
          selectedDate
        );

        if (!active) return;

        setSlots(slotList || []);

        const requestedTime = initialTimeRef.current;
        initialTimeRef.current = '';

        if (requestedTime) {
          const validRequested = (slotList || []).find(
            (slot) =>
              slot.time === requestedTime && slot.available
          );

          if (validRequested) {
            setSelectedTime(validRequested.time);
          }
        }
      } catch (err) {
        if (!active) return;

        setSlots([]);

        setAvailabilityError(
          getErrorMessage(
            err,
            'Unable to load available time slots.'
          )
        );
      } finally {
        if (active) setSlotsLoading(false);
      }
    }

    loadSlots();

    return () => {
      active = false;
    };
  }, [selectedDoctorId, selectedDate]);

  // Department selection
  const handleDepartmentChange = (e) => {
    const nextDepartment = e.target.value;

    setSelectedDepartment(nextDepartment);

    setFieldErrors((prev) => ({
      ...prev,
      doctorId: '',
    }));

    if (
      nextDepartment &&
      selectedDoctor &&
      String(selectedDoctor.departmentId) !==
        String(nextDepartment)
    ) {
      setSelectedDoctorId('');
    }
  };

  // Doctor selection
  const handleSelectDoctor = (doctorId) => {
    setSelectedDoctorId(String(doctorId));

    setFieldErrors((prev) => ({
      ...prev,
      doctorId: '',
    }));

    setSubmitError('');
  };

  // Date selection
  const handleSelectDate = (date) => {
    setSelectedDate(date);

    setFieldErrors((prev) => ({
      ...prev,
      date: '',
      time: '',
    }));

    setSubmitError('');
  };

  // Time selection
  const handleSelectTime = (time) => {
    setSelectedTime(time);

    setFieldErrors((prev) => ({
      ...prev,
      time: '',
    }));

    setSubmitError('');
  };

  // Form validation
  const validateForm = () => {
    const errors = {};

    if (!selectedDoctorId) {
      errors.doctorId = 'Please select a doctor.';
    }

    if (!selectedDate) {
      errors.date = 'Please choose an appointment date.';
    }

    const selectedSlot = slots.find(
      (slot) =>
        slot.time === selectedTime && slot.available
    );

    if (!selectedTime || !selectedSlot) {
      errors.time = 'Please choose an available time slot.';
    }

    if (!reason.trim()) {
      errors.reason =
        'Please briefly describe the reason for your visit.';
    } else if (reason.trim().length < 5) {
      errors.reason =
        'Please enter at least 5 characters for your visit reason.';
    }

    setFieldErrors(errors);

    return Object.keys(errors).length === 0;
  };

  // Submit booking
  const handleSubmit = async (e) => {
    e.preventDefault();
    setSubmitError('');

    if (!validateForm()) return;

    setSubmitting(true);

    try {
      const created = await bookAppointment({
        doctorId: Number(selectedDoctorId) || selectedDoctorId,
        date: selectedDate,
        time: selectedTime,
        reason: reason.trim(),
      });

      setBookingSuccess(created);

      redirectTimerRef.current = setTimeout(() => {
        navigate('/patient/appointments', {
          replace: true,
          state: {
            newAppointmentId: created?.id,
          },
        });
      }, 1400);
    } catch (err) {
      setSubmitError(
        getErrorMessage(
          err,
          'Could not complete your booking. Please try again.'
        )
      );
    } finally {
      setSubmitting(false);
    }
  };

  // Initial loading
  if (initialLoading) {
    return <Loader label="Loading booking options..." />;
  }

  // Initial error
  if (initialError) {
    return (
      <div className="soft-card p-8 text-center">
        <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-2xl bg-red-50 text-red-600">
          <AlertCircle size={24} />
        </div>

        <h2 className="mt-4 text-lg font-bold text-charcoal">
          Unable to start booking
        </h2>

        <p className="muted mt-1">{initialError}</p>

        <div className="mt-5 flex justify-center">
          <Button onClick={loadCatalog}>
            <RefreshCw size={16} /> Retry
          </Button>
        </div>
      </div>
    );
  }

  // Booking success
  if (bookingSuccess) {
    return (
      <div className="mx-auto max-w-2xl">
        <div className="soft-card p-8 text-center">
          <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-[#eaf1e9] text-forest">
            <CheckCircle2 size={30} />
          </div>

          <p className="mt-4 text-xs font-bold uppercase tracking-[.18em] text-terracotta">
            Booking received
          </p>

          <h1 className="mt-1 text-2xl font-extrabold text-charcoal">
            Appointment booked successfully
          </h1>

          <p className="muted mt-2">
            Your visit with{' '}
            <span className="font-semibold text-charcoal">
              {bookingSuccess.doctorName ||
                selectedDoctor?.name ||
                'your doctor'}
            </span>{' '}
            on{' '}
            <span className="font-semibold text-charcoal">
              {bookingSuccess.date || selectedDate}
            </span>{' '}
            at{' '}
            <span className="font-semibold text-charcoal">
              {bookingSuccess.timeLabel ||
                selectedTimeLabel ||
                selectedTime}
            </span>{' '}
            is now{' '}
            <span className="font-semibold text-forest">
              {bookingSuccess.status || 'PENDING'}
            </span>.
          </p>

          <p className="mt-5 text-xs text-[#89938b]">
            Redirecting to your appointments...
          </p>

          <div className="mt-4 flex justify-center">
            <Button
              onClick={() =>
                navigate('/patient/appointments', {
                  replace: true,
                })
              }
            >
              Go to My Appointments
            </Button>
          </div>
        </div>
      </div>
    );
  }

  // Department options
  const departmentOptions = [
    { value: '', label: 'All departments' },
    ...departments.map((dept) => ({
      value: String(dept.id),
      label: dept.name,
    })),
  ];

  return (
    <div className="space-y-6">
      <header className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
        <div>
          <Link
            to="/patient/appointments"
            className="inline-flex items-center gap-1.5 text-xs font-bold text-forest hover:underline"
          >
            <ArrowLeft size={14} />
            Back to My Appointments
          </Link>

          <h1 className="mt-2 text-2xl font-extrabold text-charcoal sm:text-3xl">
            Book an appointment
          </h1>

          <p className="muted mt-1">
            Choose a department, pick your specialist, and reserve an available time slot.
          </p>
        </div>
      </header>

      <form
        onSubmit={handleSubmit}
        className="grid gap-6 lg:grid-cols-[1.2fr_.8fr] lg:items-start"
      >
        <div className="space-y-6">
          {/* Step 1: Department and doctor */}
          <section className="soft-card p-6">
            <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
              <div>
                <p className="text-xs font-bold uppercase tracking-[.16em] text-terracotta">
                  Step 1
                </p>

                <h2 className="mt-1 text-lg font-bold text-charcoal">
                  Department & Specialist
                </h2>
              </div>

              <Select
                label="Filter by department"
                name="department"
                value={selectedDepartment}
                onChange={handleDepartmentChange}
                options={departmentOptions}
                className="w-full sm:w-64"
              />
            </div>

            {filteredDoctors.length === 0 ? (
              <div className="mt-5">
                <EmptyState
                  title="No doctors in this department"
                  description="Try choosing another department to view available specialists."
                />
              </div>
            ) : (
              <div className="mt-5 grid gap-4 sm:grid-cols-2">
                {filteredDoctors.map((doc) => {
                  const isSelected =
                    String(doc.id) === String(selectedDoctorId);

                  return (
                    <button
                      key={doc.id}
                      type="button"
                      onClick={() => handleSelectDoctor(doc.id)}
                      className={`flex items-start gap-3.5 rounded-2xl border p-4 text-left transition ${
                        isSelected
                          ? 'border-forest bg-[#f2f6f1] ring-2 ring-[#315b50]/15'
                          : 'border-[#e6e9e1] bg-white hover:border-forest/50 hover:bg-[#fbfcfa]'
                      }`}
                    >
                      {doc.photo ? (
                        <img
                          src={doc.photo}
                          alt={doc.name || 'Doctor'}
                          className="h-16 w-16 shrink-0 rounded-xl object-cover object-top"
                        />
                      ) : (
                        <div className="flex h-16 w-16 shrink-0 items-center justify-center rounded-xl bg-[#eaf1e9] text-xl font-bold text-forest">
                          {doc.name?.charAt(0)?.toUpperCase() || 'D'}
                        </div>
                      )}

                      <div className="min-w-0 flex-1">
                        <p className="text-[11px] font-bold uppercase tracking-wider text-terracotta">
                          {doc.departmentName || 'Department'}
                        </p>

                        <p className="truncate font-bold text-charcoal">
                          {doc.name}
                        </p>

                        <p className="truncate text-xs text-[#78817b]">
                          {doc.specialty || 'Specialist'}
                        </p>

                        <div className="mt-2 flex flex-wrap items-center gap-3 text-xs text-[#5d6962]">
                          <span>
                            {doc.fee != null
                              ? `${doc.fee} EGP`
                              : 'Fee not available'}
                          </span>
                        </div>
                      </div>
                    </button>
                  );
                })}
              </div>
            )}

            {fieldErrors.doctorId && (
              <p className="mt-3 text-xs font-medium text-red-600">
                {fieldErrors.doctorId}
              </p>
            )}
          </section>

          {/* Step 2: Date and time */}
          <section className="soft-card p-6">
            <p className="text-xs font-bold uppercase tracking-[.16em] text-terracotta">
              Step 2
            </p>

            <h2 className="mt-1 text-lg font-bold text-charcoal">
              Date & Time Slot
            </h2>

            {!selectedDoctor ? (
              <div className="mt-4">
                <EmptyState
                  title="Select a doctor first"
                  description="Choose a specialist above to view their upcoming clinic dates and open slots."
                />
              </div>
            ) : datesLoading ? (
              <Loader label="Loading doctor schedule..." />
            ) : availabilityError ? (
              <div className="mt-4 flex items-center gap-2 rounded-xl bg-red-50 p-4 text-sm text-red-700">
                <AlertCircle size={17} />
                <span>{availabilityError}</span>
              </div>
            ) : dates.length === 0 ? (
              <div className="mt-4">
                <EmptyState
                  title="No available dates"
                  description="This doctor has no open clinic dates right now. Please select another specialist."
                />
              </div>
            ) : (
              <div className="mt-5 space-y-6">
                <div>
                  <p className="field-label">
                    Select an appointment date
                  </p>

                  <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-3 md:grid-cols-4">
                    {dates.map((item) => {
                      const availableCount =
                        Number(item.availableCount) || 0;

                      const isAvailable = availableCount > 0;
                      const isSelected =
                        selectedDate === item.date;

                      return (
                        <button
                          key={item.date}
                          type="button"
                          disabled={!isAvailable}
                          onClick={() =>
                            handleSelectDate(item.date)
                          }
                          className={`rounded-xl border px-3 py-2.5 text-left transition ${
                            !isAvailable
                              ? 'cursor-not-allowed border-[#eceee8] bg-[#f4f5f1] text-[#aab1ac]'
                              : isSelected
                              ? 'border-forest bg-[#eaf1e9] text-forest ring-2 ring-[#315b50]/15'
                              : 'border-[#e4e7df] bg-white text-charcoal hover:border-forest/50'
                          }`}
                        >
                          <span className="block text-sm font-bold">
                            {item.label || item.date}
                          </span>

                          <span className="mt-0.5 block text-xs text-[#78817b]">
                            {availableCount} open
                          </span>
                        </button>
                      );
                    })}
                  </div>

                  {fieldErrors.date && (
                    <p className="mt-2 text-xs font-medium text-red-600">
                      {fieldErrors.date}
                    </p>
                  )}
                </div>

                {selectedDate && (
                  <div>
                    <div className="mb-2 flex items-center justify-between">
                      <p className="field-label mb-0">
                        Select a time slot
                      </p>

                      {!slotsLoading && (
                        <span className="text-xs text-[#78817b]">
                          {slots.filter((slot) => slot.available).length}{' '}
                          available
                        </span>
                      )}
                    </div>

                    {slotsLoading ? (
                      <Loader label="Loading time slots..." />
                    ) : slots.length === 0 ? (
                      <EmptyState
                        title="No slots for this date"
                        description="Please pick another clinic date to see available times."
                      />
                    ) : (
                      <div className="grid grid-cols-3 gap-2.5 sm:grid-cols-4 md:grid-cols-5">
                        {slots.map((slot) => {
                          const isSelected =
                            selectedTime === slot.time;

                          return (
                            <button
                              key={slot.time}
                              type="button"
                              disabled={!slot.available}
                              onClick={() =>
                                handleSelectTime(slot.time)
                              }
                              className={`rounded-xl border px-3 py-2.5 text-xs font-semibold transition ${
                                !slot.available
                                  ? 'cursor-not-allowed border-[#eceee8] bg-[#f4f5f1] text-[#b0b7b2] line-through'
                                  : isSelected
                                  ? 'border-forest bg-forest text-white shadow-sm'
                                  : 'border-[#dce4dc] bg-white text-charcoal hover:border-forest hover:bg-[#f2f6f1]'
                              }`}
                            >
                              {slot.label || slot.time}
                            </button>
                          );
                        })}
                      </div>
                    )}

                    {fieldErrors.time && (
                      <p className="mt-2 text-xs font-medium text-red-600">
                        {fieldErrors.time}
                      </p>
                    )}
                  </div>
                )}
              </div>
            )}
          </section>

          {/* Step 3: Visit details */}
          <section className="soft-card p-6">
            <p className="text-xs font-bold uppercase tracking-[.16em] text-terracotta">
              Step 3
            </p>

            <h2 className="mt-1 text-lg font-bold text-charcoal">
              Visit Details
            </h2>

            <div className="mt-4">
              <label
                htmlFor="appointment-reason"
                className="field-label"
              >
                Reason for appointment
              </label>

              <textarea
                id="appointment-reason"
                value={reason}
                onChange={(e) => {
                  setReason(e.target.value);

                  setFieldErrors((prev) => ({
                    ...prev,
                    reason: '',
                  }));
                }}
                placeholder="Describe the reason for your visit..."
                className="input-base min-h-28 resize-y"
              />

              {fieldErrors.reason && (
                <p className="mt-1.5 text-xs font-medium text-red-600">
                  {fieldErrors.reason}
                </p>
              )}
            </div>
          </section>
        </div>

        {/* Booking summary */}
        <aside className="soft-card p-6 lg:sticky lg:top-24">
          <div className="flex items-center justify-between">
            <h2 className="text-lg font-bold text-charcoal">
              Booking summary
            </h2>

            <span className="rounded-xl bg-[#eaf1e9] p-2.5 text-forest">
              <CalendarCheck2 size={19} />
            </span>
          </div>

          {selectedDoctor ? (
            <div className="mt-5 space-y-4 text-sm">
              <div className="flex items-center gap-3 rounded-2xl bg-[#f7f8f4] p-3.5">
                {selectedDoctor.photo ? (
                  <img
                    src={selectedDoctor.photo}
                    alt={selectedDoctor.name || 'Doctor'}
                    className="h-12 w-12 rounded-xl object-cover object-top"
                  />
                ) : (
                  <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl bg-[#eaf1e9] font-bold text-forest">
                    {selectedDoctor.name?.charAt(0)?.toUpperCase() ||
                      'D'}
                  </div>
                )}

                <div className="min-w-0">
                  <p className="truncate font-bold text-charcoal">
                    {selectedDoctor.name}
                  </p>

                  <p className="truncate text-xs text-forest">
                    {selectedDoctor.departmentName || 'Department'}
                    {' · '}
                    {selectedDoctor.specialty || 'Specialist'}
                  </p>
                </div>
              </div>

              <dl className="space-y-3 border-t border-[#edf0ea] pt-4">
                <div className="flex items-center justify-between gap-2">
                  <dt className="flex items-center gap-2 text-[#78817b]">
                    <Stethoscope
                      size={15}
                      className="text-forest"
                    />
                    Department
                  </dt>

                  <dd className="font-semibold text-charcoal">
                    {selectedDoctor.departmentName || 'Not available'}
                  </dd>
                </div>

                <div className="flex items-center justify-between gap-2">
                  <dt className="flex items-center gap-2 text-[#78817b]">
                    <CalendarDays
                      size={15}
                      className="text-forest"
                    />
                    Date
                  </dt>

                  <dd className="font-semibold text-charcoal">
                    {selectedDateLabel || 'Not selected'}
                  </dd>
                </div>

                <div className="flex items-center justify-between gap-2">
                  <dt className="flex items-center gap-2 text-[#78817b]">
                    <Clock3
                      size={15}
                      className="text-forest"
                    />
                    Time
                  </dt>

                  <dd className="font-semibold text-charcoal">
                    {selectedTimeLabel || 'Not selected'}
                  </dd>
                </div>

                <div className="flex items-center justify-between gap-2 border-t border-[#edf0ea] pt-3">
                  <dt className="flex items-center gap-2 text-[#78817b]">
                    <Banknote
                      size={15}
                      className="text-forest"
                    />
                    Consultation fee
                  </dt>

                  <dd className="text-base font-extrabold text-forest">
                    {selectedDoctor.fee != null
                      ? `${selectedDoctor.fee} EGP`
                      : 'Not available'}
                  </dd>
                </div>
              </dl>
            </div>
          ) : (
            <p className="muted mt-4">
              Select a specialist, date, and time slot to review your appointment summary.
            </p>
          )}

          {submitError && (
            <div className="mt-5 flex items-start gap-2 rounded-xl bg-red-50 p-3 text-xs font-medium text-red-700">
              <AlertCircle
                size={16}
                className="mt-0.5 shrink-0"
              />
              <span>{submitError}</span>
            </div>
          )}

          <div className="mt-6">
            <Button
              type="submit"
              className="w-full"
              disabled={submitting || !selectedDoctor}
            >
              {submitting
                ? 'Confirming booking...'
                : 'Confirm Appointment'}
            </Button>
          </div>
        </aside>
      </form>
    </div>
  );
}
