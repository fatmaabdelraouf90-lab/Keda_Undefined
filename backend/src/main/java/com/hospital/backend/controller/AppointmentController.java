package com.hospital.backend.controller;

import com.hospital.backend.dto.ApiResponse;
import com.hospital.backend.dto.BookingRequest;
import com.hospital.backend.model.User;
import com.hospital.backend.service.PatientService;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.*;

// The patient's bookings (PATIENT role only - see SecurityConfig)
@RestController
@RequestMapping("/api/appointments")
public class AppointmentController {

    @Autowired
    private PatientService patientService;

    // POST /api/appointments   { "doctorId": 1, "date": "2026-12-08", "time": "10:00", "reason": "..." }
    @PostMapping
    public ResponseEntity<ApiResponse> book(@AuthenticationPrincipal User user, @RequestBody BookingRequest request) {
        return ResponseEntity.status(HttpStatus.CREATED)
                .body(ApiResponse.ok(patientService.book(user, request), "Appointment booked"));
    }

    // GET /api/appointments/my?status=All&timeframe=upcoming&search=
    @GetMapping("/my")
    public ApiResponse my(@AuthenticationPrincipal User user,
                          @RequestParam(required = false) String status,
                          @RequestParam(required = false) String timeframe,
                          @RequestParam(required = false) String search) {
        return ApiResponse.ok(patientService.myAppointments(user, status, timeframe, search));
    }

    // GET /api/appointments/7
    @GetMapping("/{id}")
    public ApiResponse one(@AuthenticationPrincipal User user, @PathVariable Long id) {
        return ApiResponse.ok(patientService.myAppointment(user, id));
    }

    // PATCH /api/appointments/7/cancel
    @PatchMapping("/{id}/cancel")
    public ApiResponse cancel(@AuthenticationPrincipal User user, @PathVariable Long id) {
        return ApiResponse.ok(patientService.cancel(user, id), "Appointment cancelled");
    }

    // PATCH /api/appointments/7/reschedule   { "date": "2026-12-09", "time": "11:00" }
    @PatchMapping("/{id}/reschedule")
    public ApiResponse reschedule(@AuthenticationPrincipal User user, @PathVariable Long id,
                                  @RequestBody BookingRequest request) {
        return ApiResponse.ok(patientService.reschedule(user, id, request), "Appointment rescheduled");
    }
}
