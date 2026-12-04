package com.hospital.backend.service;

import com.hospital.backend.dto.LoginRequest;
import com.hospital.backend.dto.RegisterRequest;
import com.hospital.backend.exception.ApiException;
import com.hospital.backend.model.Patient;
import com.hospital.backend.model.Role;
import com.hospital.backend.model.User;
import com.hospital.backend.repository.PatientRepository;
import com.hospital.backend.repository.UserRepository;
import com.hospital.backend.security.JwtService;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.http.HttpStatus;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.Map;

@Service
public class AuthService {

    @Autowired
    private UserRepository userRepository;

    @Autowired
    private PatientRepository patientRepository;

    @Autowired
    private PasswordEncoder passwordEncoder;   // BCrypt (from SecurityConfig)

    @Autowired
    private JwtService jwtService;

    // ---------- REGISTER (new patient) ----------
    @Transactional
    public User register(RegisterRequest request) {
        if (userRepository.existsByEmail(request.getEmail())) {
            throw new ApiException(HttpStatus.BAD_REQUEST, "Email is already registered");
        }

        // 1) the account
        User user = new User();
        user.setName(request.getName());
        user.setEmail(request.getEmail());
        user.setPassword(passwordEncoder.encode(request.getPassword()));   // never save plain passwords
        user.setPhone(request.getPhone());
        user.setRole(Role.PATIENT);
        userRepository.save(user);

        // 2) the empty patient profile (filled later from the profile page)
        Patient patient = new Patient();
        patient.setUser(user);
        patientRepository.save(patient);

        return user;
    }

    // ---------- LOGIN ----------
    public Map<String, Object> login(LoginRequest request) {
        User user = userRepository.findByEmail(request.getEmail()).orElse(null);

        // same message for wrong email or wrong password (safer)
        if (user == null || !passwordEncoder.matches(request.getPassword(), user.getPassword())) {
            throw new ApiException(HttpStatus.UNAUTHORIZED, "Wrong email or password");
        }

        if (!user.isActive()) {
            throw new ApiException(HttpStatus.FORBIDDEN, "Your account is disabled");
        }

        String token = jwtService.generateToken(user);

        // data = { "token": "...", "user": {...} }
        return Map.of("token", token, "user", user);
    }
}
