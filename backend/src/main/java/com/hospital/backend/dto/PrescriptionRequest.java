package com.hospital.backend.dto;

import lombok.Getter;
import lombok.Setter;

import java.util.ArrayList;
import java.util.List;

// What the doctor sends after a visit:
// { "patientId": 2, "appointmentId": 7, "diagnosis": "...", "notes": "...",
//   "medicines": [ { "name": "Paracetamol", "dose": "500mg", "frequency": "3 times a day", "duration": "5 days" } ] }
@Getter
@Setter
public class PrescriptionRequest {

    private Long patientId;
    private Long appointmentId;   // optional
    private String diagnosis;
    private String notes;
    private List<Medicine> medicines = new ArrayList<>();

    @Getter
    @Setter
    public static class Medicine {
        private String name;
        private String dose;
        private String frequency;
        private String duration;
    }
}
