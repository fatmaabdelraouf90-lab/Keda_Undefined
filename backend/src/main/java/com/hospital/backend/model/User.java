package com.hospital.backend.model;

import com.fasterxml.jackson.annotation.JsonProperty;
import jakarta.persistence.*;
import lombok.Getter;
import lombok.Setter;

@Entity
@Table(name = "users")
@Getter
@Setter
public class User {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    private String name;

    @Column(unique = true, nullable = false)   // no two accounts with the same email
    private String email;

    @JsonProperty(access = JsonProperty.Access.WRITE_ONLY)   // never sent back in JSON
    private String password;                                  // saved encrypted (BCrypt)

    private String phone;

    @Enumerated(EnumType.STRING)   // saved as "PATIENT" / "DOCTOR" / "ADMIN"
    private Role role;

    private boolean active = true; // admin can disable an account
}
