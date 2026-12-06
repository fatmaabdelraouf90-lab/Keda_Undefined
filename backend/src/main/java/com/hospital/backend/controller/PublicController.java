package com.hospital.backend.controller;

import com.hospital.backend.dto.ApiResponse;
import com.hospital.backend.service.PublicService;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.format.annotation.DateTimeFormat;
import org.springframework.web.bind.annotation.*;

import java.time.LocalDate;

// Public pages: open to everyone (see SecurityConfig: GET /api/departments/**, /api/doctors/**)
@RestController
@RequestMapping("/api")
public class PublicController {

    @Autowired
    private PublicService publicService;

    // GET /api/departments
    @GetMapping("/departments")
    public ApiResponse departments() {
        return ApiResponse.ok(publicService.departments());
    }

    // GET /api/doctors?search=ahmed&departmentId=1&specialty=Cardiologist   (all optional)
    @GetMapping("/doctors")
    public ApiResponse doctors(@RequestParam(required = false) String search,
                               @RequestParam(required = false) Long departmentId,
                               @RequestParam(required = false) String department,
                               @RequestParam(required = false) String specialty) {
        // "department" can be the id ("2") or the name ("Cardiology")
        return ApiResponse.ok(publicService.doctors(search, departmentId, department, specialty));
    }

    // GET /api/doctors/1
    @GetMapping("/doctors/{id}")
    public ApiResponse doctor(@PathVariable Long id) {
        return ApiResponse.ok(publicService.doctorDetails(id));
    }

    // GET /api/doctors/1/slots?date=2026-12-07
    @GetMapping("/doctors/{id}/slots")
    public ApiResponse slots(@PathVariable Long id,
                             @RequestParam @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate date) {
        return ApiResponse.ok(publicService.slots(id, date));
    }

    // GET /api/doctors/1/available-dates
    @GetMapping("/doctors/{id}/available-dates")
    public ApiResponse availableDates(@PathVariable Long id) {
        return ApiResponse.ok(publicService.availableDates(id));
    }
}
