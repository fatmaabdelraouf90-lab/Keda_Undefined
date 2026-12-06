package com.hospital.backend.dto;

import com.hospital.backend.model.*;

import java.time.LocalDate;
import java.time.LocalTime;
import java.time.Period;
import java.time.format.DateTimeFormatter;
import java.util.*;

// Turns our entities into simple "flat" JSON objects,
// exactly in the shape the frontend pages already use.
// Example: an appointment becomes { id, patientName, doctorName, departmentName, date, time, status, ... }
public class Json {

    private static final DateTimeFormatter LABEL = DateTimeFormatter.ofPattern("hh:mm a", Locale.ENGLISH);

    // ---------- small helpers ----------

    // 09:00 -> "09:00"
    public static String time(LocalTime t) {
        return t == null ? null : t.toString();
    }

    // 13:00 -> "01:00 PM"
    public static String timeLabel(LocalTime t) {
        return t == null ? null : t.format(LABEL);
    }

    // "SUN,MON,TUE" -> ["SUN", "MON", "TUE"]
    public static List<String> days(String workDays) {
        if (workDays == null || workDays.isBlank()) return new ArrayList<>();
        return new ArrayList<>(Arrays.asList(workDays.split(",")));
    }

    // date of birth -> age in years
    public static Integer age(LocalDate dateOfBirth) {
        return dateOfBirth == null ? null : Period.between(dateOfBirth, LocalDate.now()).getYears();
    }

    // ---------- Department ----------
    public static Map<String, Object> department(Department d, long doctorsCount) {
        Map<String, Object> m = new LinkedHashMap<>();
        m.put("id", d.getId());
        m.put("name", d.getName());
        m.put("description", d.getDescription());
        m.put("icon", d.getIcon());
        m.put("doctorsCount", doctorsCount);
        return m;
    }

    // ---------- Doctor ----------
    public static Map<String, Object> doctor(Doctor d) {
        Map<String, Object> m = new LinkedHashMap<>();
        m.put("id", d.getId());
        m.put("userId", d.getUser().getId());
        m.put("name", d.getUser().getName());
        m.put("email", d.getUser().getEmail());
        m.put("phone", d.getUser().getPhone());
        m.put("active", d.getUser().isActive());
        m.put("departmentId", d.getDepartment() == null ? null : d.getDepartment().getId());
        m.put("departmentName", d.getDepartment() == null ? "" : d.getDepartment().getName());
        m.put("specialty", d.getSpecialty());
        m.put("bio", d.getBio());
        m.put("experienceYears", d.getExperienceYears());
        m.put("fee", d.getFee());
        m.put("photo", d.getPhoto());

        // schedule, in the two shapes the pages use
        m.put("workDays", days(d.getWorkDays()));
        m.put("startTime", time(d.getStartTime()));
        m.put("endTime", time(d.getEndTime()));
        m.put("slotMinutes", d.getSlotMinutes());

        Map<String, Object> schedule = new LinkedHashMap<>();
        schedule.put("days", days(d.getWorkDays()));
        schedule.put("from", time(d.getStartTime()));
        schedule.put("to", time(d.getEndTime()));
        schedule.put("slotMinutes", d.getSlotMinutes());
        m.put("schedule", schedule);
        return m;
    }

    // ---------- Patient ----------
    public static Map<String, Object> patient(Patient p) {
        Map<String, Object> m = new LinkedHashMap<>();
        m.put("id", p.getId());
        m.put("userId", p.getUser().getId());
        m.put("name", p.getUser().getName());
        m.put("email", p.getUser().getEmail());
        m.put("phone", p.getUser().getPhone());
        m.put("active", p.getUser().isActive());
        m.put("dateOfBirth", p.getDateOfBirth() == null ? null : p.getDateOfBirth().toString());
        m.put("age", age(p.getDateOfBirth()));
        m.put("gender", p.getGender());
        m.put("bloodType", p.getBloodType());
        m.put("address", p.getAddress());
        m.put("emergencyContactName", p.getEmergencyContactName());
        m.put("emergencyContact", p.getEmergencyContact());
        m.put("allergies", p.getAllergies());
        m.put("chronicConditions", p.getChronicConditions());
        return m;
    }

    // ---------- Appointment ----------
    public static Map<String, Object> appointment(Appointment a) {
        Patient p = a.getPatient();
        Doctor d = a.getDoctor();

        Map<String, Object> m = new LinkedHashMap<>();
        m.put("id", a.getId());
        m.put("patientId", p.getId());
        m.put("patientName", p.getUser().getName());
        m.put("patientPhone", p.getUser().getPhone());
        m.put("age", age(p.getDateOfBirth()));
        m.put("doctorId", d.getId());
        m.put("doctorName", d.getUser().getName());
        m.put("doctorSpecialty", d.getSpecialty());
        m.put("departmentId", d.getDepartment() == null ? null : d.getDepartment().getId());
        m.put("departmentName", d.getDepartment() == null ? "" : d.getDepartment().getName());
        m.put("date", a.getDate() == null ? null : a.getDate().toString());
        m.put("time", time(a.getTime()));
        m.put("timeLabel", timeLabel(a.getTime()));
        m.put("status", a.getStatus().name());           // "PENDING", "CONFIRMED", ...
        m.put("reason", a.getReason());
        m.put("createdBy", a.getCreatedBy() == null ? null : a.getCreatedBy().name());
        m.put("fee", d.getFee());
        return m;
    }

    // ---------- Medical record ----------
    public static Map<String, Object> record(MedicalRecord r) {
        Map<String, Object> m = new LinkedHashMap<>();
        m.put("id", r.getId());
        m.put("patientId", r.getPatient().getId());
        m.put("patientName", r.getPatient().getUser().getName());
        m.put("appointmentId", r.getAppointment() == null ? null : r.getAppointment().getId());
        m.put("doctorId", r.getDoctor().getId());
        m.put("doctorName", r.getDoctor().getUser().getName());
        m.put("departmentName", r.getDoctor().getDepartment() == null ? "" : r.getDoctor().getDepartment().getName());

        // visit date = the appointment's date, or the day the record was written
        LocalDate visitDate = r.getAppointment() != null ? r.getAppointment().getDate() : r.getCreatedAt().toLocalDate();
        m.put("visitDate", visitDate.toString());

        m.put("diagnosis", r.getDiagnosis());
        m.put("notes", r.getNotes());

        List<Map<String, Object>> items = new ArrayList<>();
        for (PrescriptionItem item : r.getPrescription()) {
            Map<String, Object> i = new LinkedHashMap<>();
            i.put("drug", item.getDrug());
            i.put("dose", item.getDose());
            i.put("duration", item.getDuration());
            items.add(i);
        }
        m.put("prescription", items);
        m.put("createdAt", r.getCreatedAt() == null ? null : r.getCreatedAt().toString());
        return m;
    }

    // ---------- lists ----------
    public static List<Map<String, Object>> doctors(List<Doctor> list) {
        List<Map<String, Object>> result = new ArrayList<>();
        for (Doctor d : list) result.add(doctor(d));
        return result;
    }

    public static List<Map<String, Object>> patients(List<Patient> list) {
        List<Map<String, Object>> result = new ArrayList<>();
        for (Patient p : list) result.add(patient(p));
        return result;
    }

    public static List<Map<String, Object>> appointments(List<Appointment> list) {
        List<Map<String, Object>> result = new ArrayList<>();
        for (Appointment a : list) result.add(appointment(a));
        return result;
    }

    public static List<Map<String, Object>> records(List<MedicalRecord> list) {
        List<Map<String, Object>> result = new ArrayList<>();
        for (MedicalRecord r : list) result.add(record(r));
        return result;
    }
}
