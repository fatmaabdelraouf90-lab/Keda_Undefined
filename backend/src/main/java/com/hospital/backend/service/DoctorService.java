package com.hospital.backend.service;

import com.hospital.backend.dto.DoctorRequest;
import com.hospital.backend.dto.Json;
import com.hospital.backend.dto.PrescriptionRequest;
import com.hospital.backend.dto.ScheduleDay;
import com.hospital.backend.exception.ApiException;
import com.hospital.backend.model.*;
import com.hospital.backend.repository.*;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;

import java.time.LocalDate;
import java.time.LocalTime;
import java.util.*;

// Everything a logged-in DOCTOR can do.
// A doctor only sees his own appointments and his own patients.
@Service
public class DoctorService {

    // the order of the days on the "My schedule" page
    private static final String[] WEEK = {"Saturday", "Sunday", "Monday", "Tuesday", "Wednesday", "Thursday", "Friday"};

    @Autowired private DoctorRepository doctorRepository;
    @Autowired private UserRepository userRepository;
    @Autowired private AppointmentRepository appointmentRepository;
    @Autowired private MedicalRecordRepository medicalRecordRepository;
    @Autowired private AppointmentService appointmentService;
    @Autowired private LookupService lookup;

    // ================= DASHBOARD =================

    public Map<String, Object> dashboard(User user) {
        Doctor doctor = lookup.doctorOf(user);
        List<Appointment> today = appointmentRepository.findByDoctorIdAndDate(doctor.getId(), LocalDate.now());
        today.sort((x, y) -> x.getTime().compareTo(y.getTime()));

        Map<String, Object> stats = new LinkedHashMap<>();
        stats.put("total", today.size());
        stats.put("pending", count(today, AppointmentStatus.PENDING));
        stats.put("confirmed", count(today, AppointmentStatus.CONFIRMED));
        stats.put("completed", count(today, AppointmentStatus.COMPLETED));
        stats.put("cancelled", count(today, AppointmentStatus.CANCELLED));
        stats.put("allTime", appointmentRepository.countByDoctorId(doctor.getId()));

        Map<String, Object> result = new LinkedHashMap<>();
        result.put("stats", stats);
        result.put("todayAppointments", Json.appointments(today));
        return result;
    }

    // ================= APPOINTMENTS =================

    // status: "all" or a status like "Pending"   date: optional "2026-12-08"
    public List<Map<String, Object>> appointments(User user, String status, LocalDate date) {
        Doctor doctor = lookup.doctorOf(user);
        List<Appointment> list = new ArrayList<>();

        for (Appointment a : appointmentRepository.findByDoctorId(doctor.getId())) {
            if (status != null && !status.isBlank() && !status.equalsIgnoreCase("all")
                    && !a.getStatus().name().equalsIgnoreCase(status)) continue;
            if (date != null && !a.getDate().equals(date)) continue;
            list.add(a);
        }

        // newest day first, earliest time first inside a day
        list.sort((x, y) -> {
            int byDate = y.getDate().compareTo(x.getDate());
            return byDate != 0 ? byDate : x.getTime().compareTo(y.getTime());
        });
        return Json.appointments(list);
    }

    // PATCH status: "Confirmed" / "COMPLETED" / "cancelled" ...
    public Map<String, Object> changeStatus(User user, Long appointmentId, String status) {
        Doctor doctor = lookup.doctorOf(user);
        Appointment a = lookup.appointment(appointmentId);
        if (!a.getDoctor().getId().equals(doctor.getId())) {
            throw new ApiException(HttpStatus.NOT_FOUND, "Appointment not found");
        }
        appointmentService.changeStatus(a, parseStatus(status));   // blocks reviving a taken slot
        appointmentRepository.save(a);
        return Json.appointment(a);
    }

    // ================= PATIENTS =================

    // all patients who have (or had) an appointment with this doctor
    public List<Map<String, Object>> myPatients(User user) {
        Doctor doctor = lookup.doctorOf(user);
        Map<Long, Patient> unique = new LinkedHashMap<>();   // no duplicates
        for (Appointment a : appointmentRepository.findByDoctorId(doctor.getId())) {
            unique.put(a.getPatient().getId(), a.getPatient());
        }
        return Json.patients(new ArrayList<>(unique.values()));
    }

    // one patient's data + medical history (only if he is this doctor's patient)
    public Map<String, Object> patientRecord(User user, Long patientId) {
        Doctor doctor = lookup.doctorOf(user);
        Patient patient = lookup.patient(patientId);
        checkMyPatient(doctor, patient);

        Map<String, Object> result = Json.patient(patient);

        // allergies as a list: "Penicillin, Dust" -> ["Penicillin", "Dust"]
        List<String> allergies = new ArrayList<>();
        if (patient.getAllergies() != null && !patient.getAllergies().isBlank()) {
            for (String a : patient.getAllergies().split(",")) allergies.add(a.trim());
        }
        result.put("allergies", allergies);

        List<Map<String, Object>> history = new ArrayList<>();
        List<MedicalRecord> records = medicalRecordRepository.findByPatientId(patient.getId());
        records.sort((x, y) -> y.getCreatedAt().compareTo(x.getCreatedAt()));   // newest first
        for (MedicalRecord r : records) {
            Map<String, Object> item = Json.record(r);
            item.put("date", item.get("visitDate"));
            history.add(item);
        }
        result.put("history", history);
        return result;
    }

    // ================= DIAGNOSIS + PRESCRIPTION =================

    public Map<String, Object> writePrescription(User user, PrescriptionRequest request) {
        Doctor doctor = lookup.doctorOf(user);
        if (request.getPatientId() == null) {
            throw new ApiException(HttpStatus.BAD_REQUEST, "Please choose a patient");
        }
        if (request.getDiagnosis() == null || request.getDiagnosis().isBlank()) {
            throw new ApiException(HttpStatus.BAD_REQUEST, "Diagnosis is required");
        }
        Patient patient = lookup.patient(request.getPatientId());
        checkMyPatient(doctor, patient);

        MedicalRecord record = new MedicalRecord();
        record.setPatient(patient);
        record.setDoctor(doctor);
        record.setDiagnosis(request.getDiagnosis().trim());
        record.setNotes(request.getNotes());

        // optional: link the visit and mark it as completed
        if (request.getAppointmentId() != null) {
            Appointment a = lookup.appointment(request.getAppointmentId());
            if (!a.getDoctor().getId().equals(doctor.getId()) || !a.getPatient().getId().equals(patient.getId())) {
                throw new ApiException(HttpStatus.BAD_REQUEST, "This appointment is not for this patient");
            }
            if (medicalRecordRepository.existsByAppointmentId(a.getId())) {
                throw new ApiException(HttpStatus.BAD_REQUEST, "This visit already has a medical record");
            }
            appointmentService.changeStatus(a, AppointmentStatus.COMPLETED);   // a cancelled visit can't be completed
            appointmentRepository.save(a);
            record.setAppointment(a);
        }

        // medicines -> prescription rows (no medicines sent = an empty prescription)
        List<PrescriptionRequest.Medicine> medicines = request.getMedicines() == null ? List.of() : request.getMedicines();
        for (PrescriptionRequest.Medicine m : medicines) {
            if (m == null || m.getName() == null || m.getName().isBlank()) continue;
            PrescriptionItem item = new PrescriptionItem();
            item.setDrug(m.getName().trim());
            String dose = m.getDose() == null ? "" : m.getDose();
            if (m.getFrequency() != null && !m.getFrequency().isBlank()) {
                dose = dose.isBlank() ? m.getFrequency() : dose + " - " + m.getFrequency();
            }
            item.setDose(dose);
            item.setDuration(m.getDuration());
            record.getPrescription().add(item);
        }

        medicalRecordRepository.save(record);
        return Json.record(record);
    }

    // ================= SCHEDULE =================

    // 7 rows: { day: "Sunday", active: true, from: "09:00", to: "15:00" }
    public List<Map<String, Object>> schedule(User user) {
        Doctor doctor = lookup.doctorOf(user);
        List<String> workDays = Json.days(doctor.getWorkDays());

        List<Map<String, Object>> result = new ArrayList<>();
        for (String day : WEEK) {
            Map<String, Object> row = new LinkedHashMap<>();
            row.put("day", day);
            row.put("active", workDays.contains(code(day)));
            row.put("from", Json.time(doctor.getStartTime()));
            row.put("to", Json.time(doctor.getEndTime()));
            result.add(row);
        }
        return result;
    }

    // Simple rule: our doctor has ONE time range for all his days,
    // so we keep the active days + the earliest "from" and the latest "to".
    public List<Map<String, Object>> saveSchedule(User user, List<ScheduleDay> days) {
        Doctor doctor = lookup.doctorOf(user);
        List<String> codes = new ArrayList<>();
        LocalTime from = null;
        LocalTime to = null;

        if (days == null) days = List.of();
        for (ScheduleDay d : days) {
            if (d == null || !d.isActive() || d.getDay() == null) continue;
            codes.add(code(d.getDay()));
            if (d.getFrom() != null && (from == null || d.getFrom().isBefore(from))) from = d.getFrom();
            if (d.getTo() != null && (to == null || d.getTo().isAfter(to))) to = d.getTo();
        }
        if (from != null && to != null && !from.isBefore(to)) {
            throw new ApiException(HttpStatus.BAD_REQUEST, "Start time must be before end time");
        }

        doctor.setWorkDays(String.join(",", codes));
        if (from != null) doctor.setStartTime(from);
        if (to != null) doctor.setEndTime(to);
        doctorRepository.save(doctor);
        return schedule(user);
    }

    // ================= PROFILE =================

    public Map<String, Object> profile(User user) {
        return Json.doctor(lookup.doctorOf(user));
    }

    public Map<String, Object> updateProfile(User user, DoctorRequest request) {
        Doctor doctor = lookup.doctorOf(user);
        request.setDepartmentId(null);   // a doctor can't move himself to another department
        applyDoctor(doctor, request);
        return Json.doctor(doctor);
    }

    // copies the sent fields into the doctor (also used by the admin pages)
    public void applyDoctor(Doctor doctor, DoctorRequest r) {
        User account = doctor.getUser();

        if (r.getName() != null && !r.getName().isBlank()) account.setName(r.getName().trim());
        if (r.getPhone() != null) account.setPhone(r.getPhone().trim());
        if (r.getEmail() != null && !r.getEmail().isBlank() && !r.getEmail().equalsIgnoreCase(account.getEmail())) {
            if (userRepository.existsByEmail(r.getEmail())) {
                throw new ApiException(HttpStatus.BAD_REQUEST, "This email is already used");
            }
            account.setEmail(r.getEmail().trim());
        }

        if (r.getDepartmentId() != null) doctor.setDepartment(lookup.department(r.getDepartmentId()));
        if (r.getSpecialty() != null) doctor.setSpecialty(r.getSpecialty());
        if (r.getBio() != null) doctor.setBio(r.getBio());
        if (r.getExperienceYears() != null) doctor.setExperienceYears(r.getExperienceYears());
        if (r.getFee() != null) doctor.setFee(r.getFee());
        if (r.getPhoto() != null) doctor.setPhoto(r.getPhoto());

        DoctorRequest.Schedule s = r.getSchedule();
        if (s != null) {
            if (s.getDays() != null) {
                List<String> codes = new ArrayList<>();
                for (String day : s.getDays()) codes.add(code(day));   // "SUN" or "Sunday" -> "SUN"
                doctor.setWorkDays(String.join(",", codes));
            }
            LocalTime from = s.getFrom() != null ? s.getFrom() : doctor.getStartTime();
            LocalTime to = s.getTo() != null ? s.getTo() : doctor.getEndTime();
            if (from != null && to != null && !from.isBefore(to)) {
                throw new ApiException(HttpStatus.BAD_REQUEST, "Start time must be before end time");
            }
            if (s.getFrom() != null) doctor.setStartTime(s.getFrom());
            if (s.getTo() != null) doctor.setEndTime(s.getTo());
            if (s.getSlotMinutes() != null && s.getSlotMinutes() > 0) doctor.setSlotMinutes(s.getSlotMinutes());
        }

        userRepository.save(account);
        doctorRepository.save(doctor);
    }

    // ================= helpers =================

    // "Pending" / "IN PROGRESS" -> AppointmentStatus, or a clear 400 error
    public static AppointmentStatus parseStatus(String status) {
        try {
            return AppointmentStatus.valueOf(status.trim().toUpperCase());
        } catch (Exception e) {
            throw new ApiException(HttpStatus.BAD_REQUEST, "Status must be PENDING, CONFIRMED, COMPLETED or CANCELLED");
        }
    }

    private void checkMyPatient(Doctor doctor, Patient patient) {
        if (!appointmentRepository.existsByDoctorIdAndPatientId(doctor.getId(), patient.getId())) {
            throw new ApiException(HttpStatus.FORBIDDEN, "You can only see your own patients");
        }
    }

    // "Sunday" or "SUN" -> "SUN" (anything else -> a clear 400 error)
    private String code(String day) {
        String c = day == null ? "" : day.trim().toUpperCase();
        if (c.length() >= 3) c = c.substring(0, 3);
        for (String w : WEEK) {
            if (w.substring(0, 3).toUpperCase().equals(c)) return c;
        }
        throw new ApiException(HttpStatus.BAD_REQUEST, "Unknown day: " + day);
    }

    private long count(List<Appointment> list, AppointmentStatus status) {
        long n = 0;
        for (Appointment a : list) if (a.getStatus() == status) n++;
        return n;
    }
}
