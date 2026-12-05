package com.hospital.backend.repository;

import com.hospital.backend.model.Appointment;
import com.hospital.backend.model.AppointmentStatus;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

import java.time.LocalDate;
import java.time.LocalTime;
import java.util.List;

@Repository
public interface AppointmentRepository extends JpaRepository<Appointment, Long> {

    // a patient's appointments (for "my appointments")
    List<Appointment> findByPatientId(Long patientId);

    // a doctor's appointments
    List<Appointment> findByDoctorId(Long doctorId);

    // a doctor's appointments on one day (to calculate free slots)
    List<Appointment> findByDoctorIdAndDate(Long doctorId, LocalDate date);

    // is this slot taken? (ignores cancelled ones)
    // WHERE doctor_id = ? AND date = ? AND time = ? AND status != ?
    boolean existsByDoctorIdAndDateAndTimeAndStatusNot(Long doctorId, LocalDate date, LocalTime time,
                                                       AppointmentStatus status);

    // did this doctor ever have this patient? (doctor sees only his patients)
    boolean existsByDoctorIdAndPatientId(Long doctorId, Long patientId);

    // statistics
    long countByStatus(AppointmentStatus status);
    long countByDate(LocalDate date);
    long countByDoctorId(Long doctorId);
    long countByDoctorIdAndStatus(Long doctorId, AppointmentStatus status);
}
