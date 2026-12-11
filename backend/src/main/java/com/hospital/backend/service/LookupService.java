package com.hospital.backend.service;

import com.hospital.backend.exception.ApiException;
import com.hospital.backend.model.*;
import com.hospital.backend.repository.*;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;

// Small helper used by all the other services:
// "find X by id, or answer 404 with a clear message".
@Service
public class LookupService {

    @Autowired private DoctorRepository doctorRepository;
    @Autowired private PatientRepository patientRepository;
    @Autowired private DepartmentRepository departmentRepository;
    @Autowired private AppointmentRepository appointmentRepository;

    public Doctor doctor(Long id) {
        Doctor doctor = doctorRepository.findById(id).orElse(null);
        if (doctor == null) throw new ApiException(HttpStatus.NOT_FOUND, "Doctor not found");
        return doctor;
    }

    public Patient patient(Long id) {
        Patient patient = patientRepository.findById(id).orElse(null);
        if (patient == null) throw new ApiException(HttpStatus.NOT_FOUND, "Patient not found");
        return patient;
    }

    public Department department(Long id) {
        Department department = departmentRepository.findById(id).orElse(null);
        if (department == null) throw new ApiException(HttpStatus.NOT_FOUND, "Department not found");
        return department;
    }

    public Appointment appointment(Long id) {
        Appointment appointment = appointmentRepository.findById(id).orElse(null);
        if (appointment == null) throw new ApiException(HttpStatus.NOT_FOUND, "Appointment not found");
        return appointment;
    }

    // the Patient profile of the logged-in user
    public Patient patientOf(User user) {
        Patient patient = patientRepository.findByUserId(user.getId()).orElse(null);
        if (patient == null) throw new ApiException(HttpStatus.NOT_FOUND, "Patient profile not found");
        return patient;
    }

    // the Doctor profile of the logged-in user
    public Doctor doctorOf(User user) {
        Doctor doctor = doctorRepository.findByUserId(user.getId()).orElse(null);
        if (doctor == null) throw new ApiException(HttpStatus.NOT_FOUND, "Doctor profile not found");
        return doctor;
    }
}
