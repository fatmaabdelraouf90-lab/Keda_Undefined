package com.hospital.backend.model;

import jakarta.persistence.Embeddable;
import lombok.Getter;
import lombok.Setter;

@Embeddable
@Getter
@Setter
public class PrescriptionItem {

    private String drug;       // e.g. "Paracetamol 500mg"
    private String dose;       // e.g. "1 tablet 3 times a day"
    private String duration;   // e.g. "5 days"
}
