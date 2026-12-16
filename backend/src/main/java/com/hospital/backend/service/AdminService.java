package com.hospital.backend.service;

import com.hospital.backend.dto.BookingRequest;
import com.hospital.backend.dto.DoctorRequest;
import com.hospital.backend.dto.Json;
import com.hospital.backend.dto.ProfileRequest;
import com.hospital.backend.exception.ApiException;
import com.hospital.backend.model.*;
import com.hospital.backend.repository.*;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.http.HttpStatus;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.DayOfWeek;
import java.time.LocalDate;
import java.time.LocalTime;
import java.util.*;

// Everything the ADMIN (and reception) can do.
@Service
public class AdminService {

    private static final String DEFAULT_PASSWORD = "123456";   // used when the admin doesn't type one

    @Autowired private UserRepository userRepository;
    @Autowired private DoctorRepository doctorRepository;
    @Autowired private PatientRepository patientRepository;
    @Autowired private DepartmentRepository departmentRepository;
    @Autowired private AppointmentRepository appointmentRepository;
    @Autowired private PasswordEncoder passwordEncoder;
    @Autowired private DoctorService doctorService;
    @Autowired private PatientService patientService;
    @Autowired private AppointmentService appointmentService;
    @Autowired private LookupService lookup;

    // ================= DASHBOARD STATS =================

    public Map<String, Object> stats() {
        Map<String, Object> result = new LinkedHashMap<>();
        result.put("doctors", doctorRepository.count());
        result.put("patients", patientRepository.count());
        result.put("appointments", appointmentRepository.count());
        result.put("today", appointmentRepository.countByDate(LocalDate.now()));

        // how many appointments fall on each day of the week (for the chart)
        DayOfWeek[] week = {DayOfWeek.SATURDAY, DayOfWeek.SUNDAY, DayOfWeek.MONDAY, DayOfWeek.TUESDAY,
                DayOfWeek.WEDNESDAY, DayOfWeek.THURSDAY, DayOfWeek.FRIDAY};
        List<Appointment> all = appointmentRepository.findAll();
        List<Map<String, Object>> byDay = new ArrayList<>();
        for (DayOfWeek day : week) {
            int count = 0;
            for (Appointment a : all) if (a.getDate().getDayOfWeek() == day) count++;
            Map<String, Object> row = new LinkedHashMap<>();
            row.put("day", day.name().charAt(0) + day.name().substring(1, 3).toLowerCase());   // "Sat"
            row.put("count", count);
            byDay.add(row);
        }
        result.put("appointmentsByDay", byDay);

        Map<String, Object> byStatus = new LinkedHashMap<>();
        for (AppointmentStatus s : AppointmentStatus.values()) {
            byStatus.put(s.name(), appointmentRepository.countByStatus(s));
        }
        result.put("appointmentsByStatus", byStatus);
        return result;
    }

    // ================= DOCTORS =================

    public List<Map<String, Object>> doctors() {
        return Json.doctors(doctorRepository.findAll());
    }

    // a new doctor = a User (role DOCTOR) + a Doctor profile, saved together
    @Transactional
    public Map<String, Object> createDoctor(DoctorRequest r) {
        if (r.getName() == null || r.getName().isBlank()) throw new ApiException(HttpStatus.BAD_REQUEST, "Name is required");
        if (r.getEmail() == null || r.getEmail().isBlank()) throw new ApiException(HttpStatus.BAD_REQUEST, "Email is required");
        if (r.getDepartmentId() == null) throw new ApiException(HttpStatus.BAD_REQUEST, "Department is required");
        if (userRepository.existsByEmail(r.getEmail())) throw new ApiException(HttpStatus.BAD_REQUEST, "This email is already used");

        User account = new User();
        account.setName(r.getName().trim());
        account.setEmail(r.getEmail().trim());
        account.setRole(Role.DOCTOR);
        String password = (r.getPassword() == null || r.getPassword().isBlank()) ? DEFAULT_PASSWORD : r.getPassword();
        account.setPassword(passwordEncoder.encode(password));
        userRepository.save(account);

        Doctor doctor = new Doctor();
        doctor.setUser(account);
        doctor.setWorkDays("SUN,MON,TUE,WED,THU");   // defaults, changed below if the form sent a schedule
        doctor.setStartTime(LocalTime.of(9, 0));
        doctor.setEndTime(LocalTime.of(15, 0));
        doctor.setSlotMinutes(30);
        doctorService.applyDoctor(doctor, r);        // copies name, phone, department, fee, schedule...
        return Json.doctor(doctor);
    }

    public Map<String, Object> updateDoctor(Long id, DoctorRequest r) {
        Doctor doctor = lookup.doctor(id);
        doctorService.applyDoctor(doctor, r);
        if (r.getPassword() != null && !r.getPassword().isBlank()) {
            doctor.getUser().setPassword(passwordEncoder.encode(r.getPassword()));
            userRepository.save(doctor.getUser());
        }
        return Json.doctor(doctor);
    }

    // a doctor with appointments can't be removed (they point to him) -> we disable his account instead
    @Transactional
    public String deleteDoctor(Long id) {
        Doctor doctor = lookup.doctor(id);
        if (appointmentRepository.countByDoctorId(id) > 0) {
            doctor.getUser().setActive(false);
            userRepository.save(doctor.getUser());
            return "This doctor has appointments, so the account was disabled instead of deleted";
        }
        User account = doctor.getUser();
        doctorRepository.delete(doctor);
        userRepository.delete(account);
        return "Doctor deleted";
    }

    // ================= DEPARTMENTS =================

    public List<Map<String, Object>> departments() {
        List<Map<String, Object>> result = new ArrayList<>();
        for (Department d : departmentRepository.findAll()) {
            result.add(Json.department(d, doctorRepository.findByDepartmentId(d.getId()).size()));
        }
        return result;
    }

    public Map<String, Object> saveDepartment(Long id, Department data) {
        if (data.getName() == null || data.getName().isBlank()) {
            throw new ApiException(HttpStatus.BAD_REQUEST, "Name is required");
        }
        for (Department other : departmentRepository.findAll()) {
            if (!other.getId().equals(id) && other.getName().equalsIgnoreCase(data.getName().trim())) {
                throw new ApiException(HttpStatus.BAD_REQUEST, "A department with this name already exists");
            }
        }

        Department department = (id == null) ? new Department() : lookup.department(id);   // null id = create
        department.setName(data.getName().trim());
        department.setDescription(data.getDescription());
        department.setIcon(data.getIcon());
        departmentRepository.save(department);
        return Json.department(department, doctorRepository.findByDepartmentId(department.getId()).size());
    }

    public void deleteDepartment(Long id) {
        Department department = lookup.department(id);
        if (!doctorRepository.findByDepartmentId(id).isEmpty()) {
            throw new ApiException(HttpStatus.BAD_REQUEST, "This department still has doctors");
        }
        departmentRepository.delete(department);
    }

    // ================= PATIENTS =================

    public List<Map<String, Object>> patients() {
        return Json.patients(patientRepository.findAll());
    }

    public Map<String, Object> updatePatient(Long id, ProfileRequest request) {
        Patient patient = lookup.patient(id);
        patientService.applyProfile(patient, request, true);
        return Json.patient(patient);
    }

    // enable / disable a patient account
    public Map<String, Object> setPatientActive(Long id, boolean active) {
        Patient patient = lookup.patient(id);
        patient.getUser().setActive(active);
        userRepository.save(patient.getUser());
        return Json.patient(patient);
    }

    // ================= APPOINTMENTS =================

    public List<Map<String, Object>> appointments(LocalDate date, Long doctorId, String status) {
        List<Appointment> list = new ArrayList<>();
        for (Appointment a : appointmentRepository.findAll()) {
            if (date != null && !a.getDate().equals(date)) continue;
            if (doctorId != null && !a.getDoctor().getId().equals(doctorId)) continue;
            if (status != null && !status.isBlank() && !status.equalsIgnoreCase("all")
                    && !a.getStatus().name().equalsIgnoreCase(status)) continue;
            list.add(a);
        }
        // newest day first, earliest time first inside a day
        list.sort((x, y) -> {
            int byDate = y.getDate().compareTo(x.getDate());
            return byDate != 0 ? byDate : x.getTime().compareTo(y.getTime());
        });
        return Json.appointments(list);
    }

    // change the status and/or move the appointment to another free slot
    public Map<String, Object> updateAppointment(Long id, String status, LocalDate date, LocalTime time) {
        if ((date == null) != (time == null)) {
            throw new ApiException(HttpStatus.BAD_REQUEST, "To move an appointment, send both date and time");
        }
        Appointment a = lookup.appointment(id);
        AppointmentStatus next = (status == null || status.isBlank()) ? a.getStatus() : DoctorService.parseStatus(status);
        boolean moving = date != null && !(date.equals(a.getDate()) && time.equals(a.getTime()));

        if (moving) {
            if (a.getStatus() == AppointmentStatus.COMPLETED) {
                throw new ApiException(HttpStatus.BAD_REQUEST, "A completed appointment cannot be changed");
            }
            if (next == AppointmentStatus.CANCELLED || next == AppointmentStatus.COMPLETED) {
                throw new ApiException(HttpStatus.BAD_REQUEST, "Only an active appointment can be moved");
            }
            appointmentService.checkSlot(a.getDoctor(), date, time);   // the new time must be free
            a.setDate(date);
            a.setTime(time);
            a.setStatus(next);
        } else {
            appointmentService.changeStatus(a, next);   // blocks reviving a cancelled visit on a taken slot
        }
        appointmentRepository.save(a);
        return Json.appointment(a);
    }

    public List<String> bookedTimes(Long doctorId, LocalDate date) {
        return appointmentService.bookedTimes(doctorId, date);
    }

    // reception booking: an existing patient (patientId) or a walk-in (newPatient: name + phone)
    @Transactional
    public Map<String, Object> receptionBooking(BookingRequest r) {
        Patient patient;
        if (r.getNewPatient() != null) {
            patient = createWalkInPatient(r.getNewPatient());
        } else if (r.getPatientId() != null) {
            patient = lookup.patient(r.getPatientId());
        } else {
            throw new ApiException(HttpStatus.BAD_REQUEST, "Please choose a patient");
        }

        Appointment saved = appointmentService.book(patient, r.getDoctorId(), r.getDate(), r.getTime(),
                r.getReason(), CreatedBy.ADMIN);
        return Json.appointment(saved);
    }

    // a walk-in has no email, so we give him a placeholder one (he can't log in until the admin edits it)
    private Patient createWalkInPatient(BookingRequest.NewPatient p) {
        if (p.getName() == null || p.getName().isBlank()) {
            throw new ApiException(HttpStatus.BAD_REQUEST, "Patient name is required");
        }
        User account = new User();
        account.setName(p.getName().trim());
        account.setPhone(p.getPhone());
        account.setEmail("walkin-" + System.currentTimeMillis() + "@hospital.local");
        account.setPassword(passwordEncoder.encode(UUID.randomUUID().toString()));
        account.setRole(Role.PATIENT);
        userRepository.save(account);

        Patient patient = new Patient();
        patient.setUser(account);
        return patientRepository.save(patient);
    }
}
