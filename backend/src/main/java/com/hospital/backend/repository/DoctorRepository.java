package com.hospital.backend.repository;

import com.hospital.backend.model.Doctor;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

import java.util.List;
import java.util.Optional;

@Repository
public interface DoctorRepository extends JpaRepository<Doctor, Long> {

    // the doctor profile of a logged-in user:  WHERE user_id = ?
    Optional<Doctor> findByUserId(Long userId);

    // all doctors of a department:  WHERE department_id = ?
    List<Doctor> findByDepartmentId(Long departmentId);

    // search by name (part of the name, ignores capital letters):  WHERE user.name LIKE %?%
    List<Doctor> findByUserNameContainingIgnoreCase(String name);

    // search by name inside one department
    List<Doctor> findByDepartmentIdAndUserNameContainingIgnoreCase(Long departmentId, String name);
}
