package com.hospital.backend.service;

import com.hospital.backend.dto.Json;
import com.hospital.backend.exception.ApiException;
import com.hospital.backend.model.*;
import com.hospital.backend.repository.AppointmentRepository;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;

import java.time.LocalDate;
import java.time.LocalTime;
import java.util.*;

// Booking rules shared by the patient pages and the reception (admin) pages:
// time slots, "is this slot free?", and creating an appointment.
@Service
public class AppointmentService {

    @Autowired private AppointmentRepository appointmentRepository;
    @Autowired private LookupService lookup;

    // 2026-12-06 -> "SUN"
    public String dayCode(LocalDate date) {
        return date.getDayOfWeek().name().substring(0, 3);
    }

    public boolean worksOn(Doctor doctor, LocalDate date) {
        return Json.days(doctor.getWorkDays()).contains(dayCode(date));
    }

    // all start times of a doctor's day: 09:00, 09:30, 10:00 ... (until endTime)
    public List<LocalTime> slotTimes(Doctor doctor) {
        List<LocalTime> times = new ArrayList<>();
        if (doctor.getStartTime() == null || doctor.getEndTime() == null || doctor.getSlotMinutes() <= 0) {
            return times;
        }
        int start = doctor.getStartTime().getHour() * 60 + doctor.getStartTime().getMinute();
        int end = doctor.getEndTime().getHour() * 60 + doctor.getEndTime().getMinute();
        for (int m = start; m + doctor.getSlotMinutes() <= end; m += doctor.getSlotMinutes()) {
            times.add(LocalTime.of(m / 60, m % 60));
        }
        return times;
    }

    // the times already taken for a doctor on a day (cancelled ones don't count)
    public List<String> bookedTimes(Long doctorId, LocalDate date) {
        List<String> times = new ArrayList<>();
        for (Appointment a : appointmentRepository.findByDoctorIdAndDate(doctorId, date)) {
            if (a.getStatus() != AppointmentStatus.CANCELLED) {
                times.add(Json.time(a.getTime()));
            }
        }
        return times;
    }

    // every slot of the day: { time: "09:00", label: "09:00 AM", available: true }
    public List<Map<String, Object>> slots(Doctor doctor, LocalDate date) {
        List<Map<String, Object>> result = new ArrayList<>();
        if (!worksOn(doctor, date)) return result;   // doctor is off that day

        List<String> booked = bookedTimes(doctor.getId(), date);
        LocalDate today = LocalDate.now();

        for (LocalTime t : slotTimes(doctor)) {
            boolean inPast = date.isBefore(today) || (date.equals(today) && t.isBefore(LocalTime.now()));
            Map<String, Object> slot = new LinkedHashMap<>();
            slot.put("time", Json.time(t));
            slot.put("label", Json.timeLabel(t));
            slot.put("available", !inPast && !booked.contains(Json.time(t)));
            result.add(slot);
        }
        return result;
    }

    // throws a clear 400 error if this slot can't be booked
    public void checkSlot(Doctor doctor, LocalDate date, LocalTime time) {
        if (date == null || time == null) {
            throw new ApiException(HttpStatus.BAD_REQUEST, "Please choose a date and a time");
        }
        if (date.isBefore(LocalDate.now())) {
            throw new ApiException(HttpStatus.BAD_REQUEST, "This date is in the past");
        }
        if (!worksOn(doctor, date)) {
            throw new ApiException(HttpStatus.BAD_REQUEST, "The doctor does not work on this day");
        }
        if (!slotTimes(doctor).contains(time)) {
            throw new ApiException(HttpStatus.BAD_REQUEST, "This time is not one of the doctor's slots");
        }
        if (appointmentRepository.existsByDoctorIdAndDateAndTimeAndStatusNot(
                doctor.getId(), date, time, AppointmentStatus.CANCELLED)) {
            throw new ApiException(HttpStatus.BAD_REQUEST, "This time slot is already booked, please choose another one");
        }
    }

    // Change an appointment's status, with two rules:
    // - a COMPLETED appointment is final
    // - a CANCELLED one can only come back (PENDING / CONFIRMED) if its slot is still free and not in the past
    public void changeStatus(Appointment a, AppointmentStatus next) {
        AppointmentStatus current = a.getStatus();
        if (current == next) return;
        if (current == AppointmentStatus.COMPLETED) {
            throw new ApiException(HttpStatus.BAD_REQUEST, "A completed appointment cannot be changed");
        }
        if (current == AppointmentStatus.CANCELLED) {
            if (next == AppointmentStatus.COMPLETED) {
                throw new ApiException(HttpStatus.BAD_REQUEST, "A cancelled appointment cannot be completed");
            }
            checkSlot(a.getDoctor(), a.getDate(), a.getTime());   // someone may have booked this time since
        }
        a.setStatus(next);
    }

    // create a booking (patient -> PENDING, reception -> CONFIRMED)
    public Appointment book(Patient patient, Long doctorId, LocalDate date, LocalTime time,
                            String reason, CreatedBy createdBy) {
        if (doctorId == null) {
            throw new ApiException(HttpStatus.BAD_REQUEST, "Please choose a doctor");
        }
        Doctor doctor = lookup.doctor(doctorId);
        checkSlot(doctor, date, time);

        Appointment appointment = new Appointment();
        appointment.setPatient(patient);
        appointment.setDoctor(doctor);
        appointment.setDate(date);
        appointment.setTime(time);
        appointment.setReason(reason == null || reason.isBlank() ? "General consultation" : reason.trim());
        appointment.setCreatedBy(createdBy);
        appointment.setStatus(createdBy == CreatedBy.ADMIN ? AppointmentStatus.CONFIRMED : AppointmentStatus.PENDING);
        return appointmentRepository.save(appointment);
    }
}
