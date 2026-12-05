package com.hospital.backend.security;

import com.hospital.backend.model.User;
import io.jsonwebtoken.JwtException;
import io.jsonwebtoken.Jwts;
import io.jsonwebtoken.security.Keys;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.stereotype.Service;

import javax.crypto.SecretKey;
import java.nio.charset.StandardCharsets;
import java.util.Date;

@Service
public class JwtService {

    @Value("${app.jwt.secret}")          // from application-local.properties
    private String secret;

    @Value("${app.jwt.expiration-ms}")   // from application.properties (24 hours)
    private long expirationMs;

    // turn our secret text into a signing key
    private SecretKey getKey() {
        return Keys.hmacShaKeyFor(secret.getBytes(StandardCharsets.UTF_8));
    }

    // create a token for this user
    public String generateToken(User user) {
        return Jwts.builder()
                .subject(user.getEmail())                       // who
                .claim("role", user.getRole().name())           // role (for the frontend)
                .issuedAt(new Date())                           // created now
                .expiration(new Date(System.currentTimeMillis() + expirationMs))  // expires later
                .signWith(getKey())                             // signed = can't be faked
                .compact();
    }

    // read the email from a token; returns null if the token is invalid or expired
    public String extractEmail(String token) {
        try {
            return Jwts.parser()
                    .verifyWith(getKey())
                    .build()
                    .parseSignedClaims(token)
                    .getPayload()
                    .getSubject();
        } catch (JwtException | IllegalArgumentException e) {
            return null;
        }
    }
}
