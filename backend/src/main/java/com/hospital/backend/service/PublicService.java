package com.hospital.backend.service;

import com.hospital.backend.dto.Json;
import com.hospital.backend.model.Department;
import com.hospital.backend.model.Doctor;
import com.hospital.backend.repository.DepartmentRepository;
import com.hospital.backend.repository.DoctorRepository;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.stereotype.Service;

import java.time.LocalDate;
import java.time.format.DateTimeFormatter;
import java.util.*;

// Pages anyone can open (no login): departments, doctors, free slots.
@Service
public class PublicService {

    @Autowired private DepartmentRepository departmentRepository;
    @Autowired private DoctorRepository doctorRepository;
    @Autowired private AppointmentService appointmentService;
    @Autowired private LookupService lookup;

    public List<Department> departments() {
        return departmentRepository.findAll();
    }

    // doctors list with optional filters (all of them can be empty)
    public List<Map<String, Object>> doctors(String search, Long departmentId, String department, String specialty) {
        List<Map<String, Object>> result = new ArrayList<>();

        for (Doctor d : doctorRepository.findAll()) {
            if (!d.getUser().isActive()) continue;   // hide disabled doctors

            if (departmentId != null
                    && (d.getDepartment() == null || !d.getDepartment().getId().equals(departmentId))) continue;

            if (department != null && !department.isBlank() && !department.equalsIgnoreCase("all")) {
                Department dep = d.getDepartment();
                if (dep == null) continue;
                boolean same = department.trim().equals(String.valueOf(dep.getId()))
                        || department.trim().equalsIgnoreCase(dep.getName());
                if (!same) continue;
            }

            if (specialty != null && !specialty.isBlank() && !specialty.equalsIgnoreCase(d.getSpecialty())) continue;

            if (search != null && !search.isBlank()) {
                String text = (d.getUser().getName() + " " + d.getSpecialty() + " "
                        + (d.getDepartment() == null ? "" : d.getDepartment().getName())).toLowerCase();
                if (!text.contains(search.trim().toLowerCase())) continue;
            }

            result.add(Json.doctor(d));
        }
        return result;
    }

    // one doctor + his department object
    public Map<String, Object> doctorDetails(Long id) {
        Doctor doctor = lookup.doctor(id);
        Map<String, Object> json = Json.doctor(doctor);
        json.put("department", doctor.getDepartment());
        return json;
    }

    public List<Map<String, Object>> slots(Long doctorId, LocalDate date) {
        return appointmentService.slots(lookup.doctor(doctorId), date);
    }

    // the next 14 days the doctor works, with how many free slots each day has
    public List<Map<String, Object>> availableDates(Long doctorId) {
        Doctor doctor = lookup.doctor(doctorId);
        DateTimeFormatter labelFormat = DateTimeFormatter.ofPattern("EEE, MMM d", Locale.ENGLISH);
        List<Map<String, Object>> result = new ArrayList<>();

        for (int i = 0; i < 14; i++) {
            LocalDate date = LocalDate.now().plusDays(i);
            if (!appointmentService.worksOn(doctor, date)) continue;

            int free = 0;
            for (Map<String, Object> slot : appointmentService.slots(doctor, date)) {
                if ((Boolean) slot.get("available")) free++;
            }

            Map<String, Object> day = new LinkedHashMap<>();
            day.put("date", date.toString());                         // "2026-12-07"
            day.put("dayCode", appointmentService.dayCode(date));     // "MON"
            day.put("label", date.format(labelFormat));               // "Mon, Dec 7"
            day.put("availableCount", free);
            result.add(day);
        }
        return result;
    }
}
