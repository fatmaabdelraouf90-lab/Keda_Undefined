package com.hospital.backend.repository;

import com.hospital.backend.model.MedicalRecord;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

import java.util.List;

@Repository
public interface MedicalRecordRepository extends JpaRepository<MedicalRecord, Long> {

    List<MedicalRecord> findByPatientId(Long patientId);   // WHERE patient_id = ?

    boolean existsByAppointmentId(Long appointmentId);      // one record per visit
}
