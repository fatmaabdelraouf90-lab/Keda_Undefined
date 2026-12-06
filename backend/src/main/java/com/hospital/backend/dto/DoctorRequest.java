package com.hospital.backend.dto;

import lombok.Getter;
import lombok.Setter;

import java.time.LocalTime;
import java.util.List;

// Doctor data sent by the admin "add / edit doctor" form, or by the doctor's own profile page.
// Every field is optional on edit: only the fields that are sent get changed.
@Getter
@Setter
public class DoctorRequest {

    private String name;
    private String email;
    private String password;       // only when the admin creates the doctor
    private String phone;
    private Long departmentId;
    private String specialty;
    private String bio;
    private Integer experienceYears;
    private Double fee;
    private String photo;
    private Schedule schedule;     // { "days": ["SUN","MON"], "from": "09:00", "to": "15:00", "slotMinutes": 30 }

    @Getter
    @Setter
    public static class Schedule {
        private List<String> days;
        private LocalTime from;
        private LocalTime to;
        private Integer slotMinutes;
    }
}
