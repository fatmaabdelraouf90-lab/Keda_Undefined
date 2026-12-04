package com.hospital.backend.repository;

import com.hospital.backend.model.User;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

import java.util.Optional;

@Repository
public interface UserRepository extends JpaRepository<User, Long> {

    Optional<User> findByEmail(String email);   // WHERE email = ?  (Optional = may be empty)

    boolean existsByEmail(String email);        // true if the email is already used
}
