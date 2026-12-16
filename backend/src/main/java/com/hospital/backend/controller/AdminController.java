package com.hospital.backend.controller;

import com.hospital.backend.dto.ApiResponse;
import com.hospital.backend.dto.BookingRequest;
import com.hospital.backend.dto.DoctorRequest;
import com.hospital.backend.dto.ProfileRequest;
import com.hospital.backend.exception.ApiException;
import com.hospital.backend.model.Department;
import com.hospital.backend.service.AdminService;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.format.annotation.DateTimeFormat;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.time.LocalDate;
import java.time.LocalTime;
import java.util.Map;

// Admin + reception pages (ADMIN role only - see SecurityConfig)
@RestController
@RequestMapping("/api/admin")
public class AdminController {

    @Autowired
    private AdminService adminService;

    // ---------- dashboard ----------

    // GET /api/admin/stats
    @GetMapping("/stats")
    public ApiResponse stats() {
        return ApiResponse.ok(adminService.stats());
    }

    // ---------- doctors ----------

    @GetMapping("/doctors")
    public ApiResponse doctors() {
        return ApiResponse.ok(adminService.doctors());
    }

    // POST /api/admin/doctors   { name, email, password, phone, departmentId, specialty, fee, schedule: {...} }
    @PostMapping("/doctors")
    public ResponseEntity<ApiResponse> createDoctor(@RequestBody DoctorRequest request) {
        return ResponseEntity.status(HttpStatus.CREATED)
                .body(ApiResponse.ok(adminService.createDoctor(request), "Doctor created"));
    }

    @PutMapping("/doctors/{id}")
    public ApiResponse updateDoctor(@PathVariable Long id, @RequestBody DoctorRequest request) {
        return ApiResponse.ok(adminService.updateDoctor(id, request), "Doctor updated");
    }

    @DeleteMapping("/doctors/{id}")
    public ApiResponse deleteDoctor(@PathVariable Long id) {
        return ApiResponse.ok(null, adminService.deleteDoctor(id));
    }

    // ---------- departments ----------

    @GetMapping("/departments")
    public ApiResponse departments() {
        return ApiResponse.ok(adminService.departments());
    }

    // POST /api/admin/departments   { "name": "...", "description": "...", "icon": "heart" }
    @PostMapping("/departments")
    public ResponseEntity<ApiResponse> createDepartment(@RequestBody Department request) {
        return ResponseEntity.status(HttpStatus.CREATED)
                .body(ApiResponse.ok(adminService.saveDepartment(null, request), "Department created"));
    }

    @PutMapping("/departments/{id}")
    public ApiResponse updateDepartment(@PathVariable Long id, @RequestBody Department request) {
        return ApiResponse.ok(adminService.saveDepartment(id, request), "Department updated");
    }

    @DeleteMapping("/departments/{id}")
    public ApiResponse deleteDepartment(@PathVariable Long id) {
        adminService.deleteDepartment(id);
        return ApiResponse.ok(null, "Department deleted");
    }

    // ---------- patients ----------

    @GetMapping("/patients")
    public ApiResponse patients() {
        return ApiResponse.ok(adminService.patients());
    }

    // PUT /api/admin/patients/3   { name, email, phone, address, ... }
    @PutMapping("/patients/{id}")
    public ApiResponse updatePatient(@PathVariable Long id, @RequestBody ProfileRequest request) {
        return ApiResponse.ok(adminService.updatePatient(id, request), "Patient updated");
    }

    // PATCH /api/admin/patients/3   { "active": false }  -> disable / enable the account
    @PatchMapping("/patients/{id}")
    public ApiResponse setPatientActive(@PathVariable Long id, @RequestBody Map<String, Boolean> body) {
        boolean active = Boolean.TRUE.equals(body.get("active"));
        return ApiResponse.ok(adminService.setPatientActive(id, active), active ? "Account enabled" : "Account disabled");
    }

    // ---------- appointments ----------

    // GET /api/admin/appointments?date=2026-12-08&doctorId=1&status=PENDING   (all optional)
    @GetMapping("/appointments")
    public ApiResponse appointments(@RequestParam(required = false)
                                    @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate date,
                                    @RequestParam(required = false) Long doctorId,
                                    @RequestParam(required = false) Long doctor,
                                    @RequestParam(required = false) String status) {
        return ApiResponse.ok(adminService.appointments(date, doctorId != null ? doctorId : doctor, status));
    }

    // PUT or PATCH /api/admin/appointments/7/status   { "status": "CONFIRMED" }
    @RequestMapping(value = "/appointments/{id}/status", method = {RequestMethod.PUT, RequestMethod.PATCH})
    public ApiResponse changeStatus(@PathVariable Long id, @RequestBody Map<String, String> body) {
        return ApiResponse.ok(adminService.updateAppointment(id, body.get("status"), null, null), "Status updated");
    }

    // PUT or PATCH /api/admin/appointments/7   { "status": "...", "date": "2026-12-09", "time": "11:00" }
    // all optional, but date and time go together
    @RequestMapping(value = "/appointments/{id}", method = {RequestMethod.PUT, RequestMethod.PATCH})
    public ApiResponse updateAppointment(@PathVariable Long id, @RequestBody Map<String, String> body) {
        LocalDate date;
        LocalTime time;
        try {
            date = isBlank(body.get("date")) ? null : LocalDate.parse(body.get("date").trim());
        } catch (Exception e) {
            throw new ApiException(HttpStatus.BAD_REQUEST, "Date must look like 2026-12-09");
        }
        try {
            time = isBlank(body.get("time")) ? null : LocalTime.parse(body.get("time").trim());
        } catch (Exception e) {
            throw new ApiException(HttpStatus.BAD_REQUEST, "Time must look like 11:00");
        }
        return ApiResponse.ok(adminService.updateAppointment(id, body.get("status"), date, time), "Appointment updated");
    }

    private boolean isBlank(String s) {
        return s == null || s.isBlank();
    }

    // GET /api/admin/appointments/booked-times?doctorId=1&date=2026-12-08   -> ["09:00", "10:30"]
    @GetMapping("/appointments/booked-times")
    public ApiResponse bookedTimes(@RequestParam Long doctorId,
                                   @RequestParam @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate date) {
        return ApiResponse.ok(adminService.bookedTimes(doctorId, date));
    }

    // POST /api/admin/reception/bookings  (also POST /api/admin/appointments)
    // { "patientId": 3, "doctorId": 1, "date": "2026-12-08", "time": "10:00", "reason": "..." }
    // or a walk-in: "newPatient": { "name": "...", "phone": "..." } instead of patientId
    @PostMapping({"/reception/bookings", "/appointments"})
    public ResponseEntity<ApiResponse> receptionBooking(@RequestBody BookingRequest request) {
        return ResponseEntity.status(HttpStatus.CREATED)
                .body(ApiResponse.ok(adminService.receptionBooking(request), "Appointment booked"));
    }
}
