package com.hospital.backend.dto;

import lombok.Getter;
import lombok.Setter;

import java.time.LocalDate;

// Patient profile edit (patient page + admin "edit patient").
// Every field is optional: only the fields that are sent get changed.
@Getter
@Setter
public class ProfileRequest {

    private String name;
    private String email;      // admin only
    private String phone;
    private LocalDate dateOfBirth;
    private String gender;
    private String bloodType;
    private String address;
    private String emergencyContactName;
    private String emergencyContact;
    private String allergies;
    private String chronicConditions;
    private Boolean active;    // admin only (disable / enable the account)
}
