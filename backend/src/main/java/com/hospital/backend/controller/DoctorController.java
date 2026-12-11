package com.hospital.backend.controller;

import com.hospital.backend.dto.*;
import com.hospital.backend.model.User;
import com.hospital.backend.service.DoctorService;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.format.annotation.DateTimeFormat;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.*;

import java.time.LocalDate;
import java.util.List;
import java.util.Map;

// The logged-in doctor's pages (DOCTOR role only - see SecurityConfig)
@RestController
@RequestMapping("/api/doctor")
public class DoctorController {

    @Autowired
    private DoctorService doctorService;

    // GET /api/doctor/dashboard   (also /api/doctor/stats)
    @GetMapping({"/dashboard", "/stats"})
    public ApiResponse dashboard(@AuthenticationPrincipal User user) {
        return ApiResponse.ok(doctorService.dashboard(user));
    }

    // GET /api/doctor/appointments?status=all&date=2026-12-08
    @GetMapping("/appointments")
    public ApiResponse appointments(@AuthenticationPrincipal User user,
                                    @RequestParam(required = false) String status,
                                    @RequestParam(required = false)
                                    @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate date) {
        return ApiResponse.ok(doctorService.appointments(user, status, date));
    }

    // PATCH /api/doctor/appointments/7/status   { "status": "COMPLETED" }
    @PatchMapping("/appointments/{id}/status")
    public ApiResponse changeStatus(@AuthenticationPrincipal User user, @PathVariable Long id,
                                    @RequestBody Map<String, String> body) {
        return ApiResponse.ok(doctorService.changeStatus(user, id, body.get("status")), "Status updated");
    }

    // GET /api/doctor/patients
    @GetMapping("/patients")
    public ApiResponse patients(@AuthenticationPrincipal User user) {
        return ApiResponse.ok(doctorService.myPatients(user));
    }

    // GET /api/doctor/patients/3
    @GetMapping("/patients/{patientId}")
    public ApiResponse patient(@AuthenticationPrincipal User user, @PathVariable Long patientId) {
        return ApiResponse.ok(doctorService.patientRecord(user, patientId));
    }

    // POST /api/doctor/prescriptions   (also /api/doctor/records)
    @PostMapping({"/prescriptions", "/records"})
    public ResponseEntity<ApiResponse> prescription(@AuthenticationPrincipal User user,
                                                    @RequestBody PrescriptionRequest request) {
        return ResponseEntity.status(HttpStatus.CREATED)
                .body(ApiResponse.ok(doctorService.writePrescription(user, request), "Prescription saved"));
    }

    // GET /api/doctor/schedule
    @GetMapping("/schedule")
    public ApiResponse schedule(@AuthenticationPrincipal User user) {
        return ApiResponse.ok(doctorService.schedule(user));
    }

    // PUT /api/doctor/schedule   [ { "day": "Sunday", "active": true, "from": "09:00", "to": "15:00" }, ... ]
    @PutMapping("/schedule")
    public ApiResponse saveSchedule(@AuthenticationPrincipal User user, @RequestBody List<ScheduleDay> days) {
        return ApiResponse.ok(doctorService.saveSchedule(user, days), "Schedule saved");
    }

    // GET /api/doctor/profile   (also /api/doctor/me)
    @GetMapping({"/profile", "/me"})
    public ApiResponse profile(@AuthenticationPrincipal User user) {
        return ApiResponse.ok(doctorService.profile(user));
    }

    // PUT /api/doctor/profile   { "name": "...", "phone": "...", "bio": "...", "specialty": "..." }
    @PutMapping({"/profile", "/me"})
    public ApiResponse updateProfile(@AuthenticationPrincipal User user, @RequestBody DoctorRequest request) {
        return ApiResponse.ok(doctorService.updateProfile(user, request), "Profile updated");
    }
}
