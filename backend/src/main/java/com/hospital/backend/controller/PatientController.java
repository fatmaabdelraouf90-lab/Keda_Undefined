package com.hospital.backend.controller;

import com.hospital.backend.dto.ApiResponse;
import com.hospital.backend.dto.ProfileRequest;
import com.hospital.backend.model.User;
import com.hospital.backend.service.PatientService;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.*;

// The logged-in patient's own data (PATIENT role only - see SecurityConfig)
@RestController
@RequestMapping("/api/patients/me")
public class PatientController {

    @Autowired
    private PatientService patientService;

    // GET /api/patients/me
    @GetMapping
    public ApiResponse profile(@AuthenticationPrincipal User user) {
        return ApiResponse.ok(patientService.profile(user));
    }

    // PUT /api/patients/me   { "phone": "...", "address": "...", ... }
    @PutMapping
    public ApiResponse updateProfile(@AuthenticationPrincipal User user, @RequestBody ProfileRequest request) {
        return ApiResponse.ok(patientService.updateProfile(user, request), "Profile updated");
    }

    // GET /api/patients/me/dashboard
    @GetMapping("/dashboard")
    public ApiResponse dashboard(@AuthenticationPrincipal User user) {
        return ApiResponse.ok(patientService.dashboard(user));
    }

    // GET /api/patients/me/records?search=&department=
    @GetMapping("/records")
    public ApiResponse records(@AuthenticationPrincipal User user,
                               @RequestParam(required = false) String search,
                               @RequestParam(required = false) String department) {
        return ApiResponse.ok(patientService.myRecords(user, search, department));
    }

    // GET /api/patients/me/records/5
    @GetMapping("/records/{id}")
    public ApiResponse record(@AuthenticationPrincipal User user, @PathVariable Long id) {
        return ApiResponse.ok(patientService.myRecord(user, id));
    }
}
