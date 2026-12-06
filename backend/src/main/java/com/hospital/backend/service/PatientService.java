package com.hospital.backend.service;

import com.hospital.backend.dto.BookingRequest;
import com.hospital.backend.dto.Json;
import com.hospital.backend.dto.ProfileRequest;
import com.hospital.backend.exception.ApiException;
import com.hospital.backend.model.*;
import com.hospital.backend.repository.*;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;

import java.time.LocalDate;
import java.time.LocalDateTime;
import java.util.*;

// Everything a logged-in PATIENT can do.
// "user" is always the logged-in user (from the token).
@Service
public class PatientService {

    @Autowired private PatientRepository patientRepository;
    @Autowired private UserRepository userRepository;
    @Autowired private AppointmentRepository appointmentRepository;
    @Autowired private MedicalRecordRepository medicalRecordRepository;
    @Autowired private AppointmentService appointmentService;
    @Autowired private LookupService lookup;

    // ================= PROFILE =================

    public Map<String, Object> profile(User user) {
        return Json.patient(lookup.patientOf(user));
    }

    public Map<String, Object> updateProfile(User user, ProfileRequest request) {
        Patient patient = lookup.patientOf(user);
        applyProfile(patient, request, false);
        return Json.patient(patient);
    }

    // copies the sent fields into the patient (also used by the admin "edit patient")
    public void applyProfile(Patient patient, ProfileRequest r, boolean byAdmin) {
        User account = patient.getUser();

        if (r.getName() != null && !r.getName().isBlank()) account.setName(r.getName().trim());
        if (r.getPhone() != null) account.setPhone(r.getPhone().trim());

        if (byAdmin && r.getEmail() != null && !r.getEmail().isBlank()
                && !r.getEmail().equalsIgnoreCase(account.getEmail())) {
            if (userRepository.existsByEmail(r.getEmail())) {
                throw new ApiException(HttpStatus.BAD_REQUEST, "This email is already used");
            }
            account.setEmail(r.getEmail().trim());
        }
        if (byAdmin && r.getActive() != null) account.setActive(r.getActive());

        if (r.getDateOfBirth() != null) patient.setDateOfBirth(r.getDateOfBirth());
        if (r.getGender() != null) patient.setGender(r.getGender());
        if (r.getBloodType() != null) patient.setBloodType(r.getBloodType());
        if (r.getAddress() != null) patient.setAddress(r.getAddress());
        if (r.getEmergencyContactName() != null) patient.setEmergencyContactName(r.getEmergencyContactName());
        if (r.getEmergencyContact() != null) patient.setEmergencyContact(r.getEmergencyContact());
        if (r.getAllergies() != null) patient.setAllergies(r.getAllergies());
        if (r.getChronicConditions() != null) patient.setChronicConditions(r.getChronicConditions());

        userRepository.save(account);
        patientRepository.save(patient);
    }

    // ================= DASHBOARD =================

    public Map<String, Object> dashboard(User user) {
        Patient patient = lookup.patientOf(user);
        List<Appointment> all = appointmentRepository.findByPatientId(patient.getId());

        List<Appointment> upcoming = new ArrayList<>();
        int completed = 0;
        for (Appointment a : all) {
            if (isUpcoming(a)) upcoming.add(a);
            if (a.getStatus() == AppointmentStatus.COMPLETED) completed++;
        }
        sortOldestFirst(upcoming);

        List<MedicalRecord> records = medicalRecordRepository.findByPatientId(patient.getId());
        records.sort((x, y) -> y.getCreatedAt().compareTo(x.getCreatedAt()));   // newest first

        Map<String, Object> stats = new LinkedHashMap<>();
        stats.put("upcomingCount", upcoming.size());
        stats.put("completedCount", completed);
        stats.put("recordsCount", records.size());

        Map<String, Object> result = new LinkedHashMap<>();
        result.put("profile", Json.patient(patient));
        result.put("stats", stats);
        result.put("nextAppointment", upcoming.isEmpty() ? null : Json.appointment(upcoming.get(0)));
        result.put("upcomingAppointments", Json.appointments(upcoming.subList(0, Math.min(3, upcoming.size()))));
        result.put("recentRecords", Json.records(records.subList(0, Math.min(3, records.size()))));
        return result;
    }

    // ================= APPOINTMENTS =================

    // status: "All" / "Pending" / "CONFIRMED"...   timeframe: "all" / "upcoming" / "past"   search: any text
    public List<Map<String, Object>> myAppointments(User user, String status, String timeframe, String search) {
        Patient patient = lookup.patientOf(user);
        List<Appointment> list = new ArrayList<>();

        for (Appointment a : appointmentRepository.findByPatientId(patient.getId())) {
            if (status != null && !status.isBlank() && !status.equalsIgnoreCase("All")
                    && !a.getStatus().name().equalsIgnoreCase(status)) continue;

            if ("upcoming".equalsIgnoreCase(timeframe) && !isUpcoming(a)) continue;
            if ("past".equalsIgnoreCase(timeframe) && isUpcoming(a)) continue;

            if (search != null && !search.isBlank()) {
                Doctor d = a.getDoctor();
                String text = (d.getUser().getName() + " " + (d.getDepartment() == null ? "" : d.getDepartment().getName())
                        + " " + a.getReason()).toLowerCase();
                if (!text.contains(search.trim().toLowerCase())) continue;
            }
            list.add(a);
        }

        sortOldestFirst(list);
        Collections.reverse(list);   // newest first
        return Json.appointments(list);
    }

    public Map<String, Object> myAppointment(User user, Long id) {
        return Json.appointment(ownAppointment(user, id));
    }

    public Map<String, Object> book(User user, BookingRequest request) {
        Patient patient = lookup.patientOf(user);
        Appointment saved = appointmentService.book(patient, request.getDoctorId(), request.getDate(),
                request.getTime(), request.getReason(), CreatedBy.PATIENT);
        return Json.appointment(saved);
    }

    public Map<String, Object> cancel(User user, Long id) {
        Appointment a = ownAppointment(user, id);
        checkCanChange(a, "cancel");
        a.setStatus(AppointmentStatus.CANCELLED);
        appointmentRepository.save(a);
        return Json.appointment(a);
    }

    public Map<String, Object> reschedule(User user, Long id, BookingRequest request) {
        Appointment a = ownAppointment(user, id);
        checkCanChange(a, "reschedule");
        appointmentService.checkSlot(a.getDoctor(), request.getDate(), request.getTime());

        a.setDate(request.getDate());
        a.setTime(request.getTime());
        a.setStatus(AppointmentStatus.PENDING);   // needs confirming again
        appointmentRepository.save(a);
        return Json.appointment(a);
    }

    // ================= MEDICAL RECORDS =================

    public List<Map<String, Object>> myRecords(User user, String search, String department) {
        Patient patient = lookup.patientOf(user);
        List<MedicalRecord> list = new ArrayList<>();

        for (MedicalRecord r : medicalRecordRepository.findByPatientId(patient.getId())) {
            String dept = r.getDoctor().getDepartment() == null ? "" : r.getDoctor().getDepartment().getName();
            if (department != null && !department.isBlank() && !dept.equalsIgnoreCase(department)) continue;

            if (search != null && !search.isBlank()) {
                StringBuilder text = new StringBuilder(r.getDiagnosis() + " " + r.getDoctor().getUser().getName() + " " + dept);
                for (PrescriptionItem item : r.getPrescription()) text.append(" ").append(item.getDrug());
                if (!text.toString().toLowerCase().contains(search.trim().toLowerCase())) continue;
            }
            list.add(r);
        }

        list.sort((x, y) -> y.getCreatedAt().compareTo(x.getCreatedAt()));   // newest first
        return Json.records(list);
    }

    public Map<String, Object> myRecord(User user, Long id) {
        Patient patient = lookup.patientOf(user);
        MedicalRecord record = medicalRecordRepository.findById(id).orElse(null);
        if (record == null || !record.getPatient().getId().equals(patient.getId())) {
            throw new ApiException(HttpStatus.NOT_FOUND, "Medical record not found");
        }
        return Json.record(record);
    }

    // ================= helpers =================

    // an appointment of the logged-in patient (someone else's -> 404)
    private Appointment ownAppointment(User user, Long id) {
        Patient patient = lookup.patientOf(user);
        Appointment a = lookup.appointment(id);
        if (!a.getPatient().getId().equals(patient.getId())) {
            throw new ApiException(HttpStatus.NOT_FOUND, "Appointment not found");
        }
        return a;
    }

    // only PENDING / CONFIRMED appointments that haven't started yet can change
    private void checkCanChange(Appointment a, String action) {
        if (a.getStatus() == AppointmentStatus.COMPLETED || a.getStatus() == AppointmentStatus.CANCELLED) {
            throw new ApiException(HttpStatus.BAD_REQUEST,
                    "Cannot " + action + " an appointment that is already " + a.getStatus().name().toLowerCase());
        }
        if (LocalDateTime.of(a.getDate(), a.getTime()).isBefore(LocalDateTime.now())) {
            throw new ApiException(HttpStatus.BAD_REQUEST, "Cannot " + action + " an appointment that has already started");
        }
    }

    // upcoming = still active (pending / confirmed) and today or later
    private boolean isUpcoming(Appointment a) {
        boolean active = a.getStatus() == AppointmentStatus.PENDING || a.getStatus() == AppointmentStatus.CONFIRMED;
        return active && !a.getDate().isBefore(LocalDate.now());
    }

    private void sortOldestFirst(List<Appointment> list) {
        list.sort((x, y) -> {
            int byDate = x.getDate().compareTo(y.getDate());
            return byDate != 0 ? byDate : x.getTime().compareTo(y.getTime());
        });
    }
}
