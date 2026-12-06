package com.hospital.backend.dto;

import lombok.Getter;
import lombok.Setter;

import java.time.LocalDate;
import java.time.LocalTime;

// Used to book or reschedule an appointment.
// Patient:   { "doctorId": 1, "date": "2026-12-08", "time": "10:00", "reason": "Headache" }
// Reception: same + "patientId": 3   OR   "newPatient": { "name": "...", "phone": "..." }
@Getter
@Setter
public class BookingRequest {

    private Long doctorId;
    private LocalDate date;
    private LocalTime time;
    private String reason;

    // reception only
    private Long patientId;
    private NewPatient newPatient;

    @Getter
    @Setter
    public static class NewPatient {
        private String name;
        private String phone;
    }
}
