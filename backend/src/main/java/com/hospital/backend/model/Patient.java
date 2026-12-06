package com.hospital.backend.model;

import jakarta.persistence.*;
import lombok.Getter;
import lombok.Setter;

import java.time.LocalDate;

@Entity
@Table(name = "patients")
@Getter
@Setter
public class Patient {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @OneToOne
    @JoinColumn(name = "user_id")     // the patient's account
    private User user;

    private LocalDate dateOfBirth;    // e.g. 2000-05-20
    private String gender;            // "MALE" / "FEMALE"
    private String bloodType;         // e.g. "A+"
    private String address;
    private String emergencyContactName;
    private String emergencyContact;  // phone number
    private String allergies;         // e.g. "Penicillin"
    private String chronicConditions; // e.g. "Asthma"
}
