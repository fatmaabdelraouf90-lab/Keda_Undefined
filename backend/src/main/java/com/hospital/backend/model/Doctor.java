package com.hospital.backend.model;

import jakarta.persistence.*;
import lombok.Getter;
import lombok.Setter;

import java.time.LocalTime;

@Entity
@Table(name = "doctors")
@Getter
@Setter
public class Doctor {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @OneToOne
    @JoinColumn(name = "user_id")          // the doctor's account (name, email, phone)
    private User user;

    @ManyToOne
    @JoinColumn(name = "department_id")    // many doctors -> one department
    private Department department;

    private String specialty;

    @Column(length = 2000)
    private String bio;

    private int experienceYears;

    private double fee;                    // consultation price

    private String photo;                  // image URL

    // ---- Schedule ----
    private String workDays;               // e.g. "SUN,MON,TUE,WED,THU"
    private LocalTime startTime;           // e.g. 09:00
    private LocalTime endTime;             // e.g. 15:00
    private int slotMinutes = 30;          // length of one appointment
}
