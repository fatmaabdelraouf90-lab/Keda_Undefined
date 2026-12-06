package com.hospital.backend.dto;

import lombok.Getter;
import lombok.Setter;

import java.time.LocalTime;

// One row of the doctor's "My schedule" page:
// { "day": "Sunday", "active": true, "from": "09:00", "to": "15:00" }
@Getter
@Setter
public class ScheduleDay {

    private String day;
    private boolean active;
    private LocalTime from;
    private LocalTime to;
}
