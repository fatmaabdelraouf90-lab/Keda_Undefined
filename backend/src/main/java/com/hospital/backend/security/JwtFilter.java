package com.hospital.backend.security;

import com.hospital.backend.model.User;
import com.hospital.backend.repository.UserRepository;
import jakarta.servlet.FilterChain;
import jakarta.servlet.ServletException;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.servlet.http.HttpServletResponse;
import org.springframework.security.authentication.UsernamePasswordAuthenticationToken;
import org.springframework.security.core.authority.SimpleGrantedAuthority;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.web.filter.OncePerRequestFilter;

import java.io.IOException;
import java.util.List;

// Not a @Component on purpose: SecurityConfig creates it, so it runs only inside the security chain
public class JwtFilter extends OncePerRequestFilter {

    private final JwtService jwtService;
    private final UserRepository userRepository;

    public JwtFilter(JwtService jwtService, UserRepository userRepository) {
        this.jwtService = jwtService;
        this.userRepository = userRepository;
    }

    @Override
    protected void doFilterInternal(HttpServletRequest request, HttpServletResponse response,
                                    FilterChain filterChain) throws ServletException, IOException {

        String header = request.getHeader("Authorization");   // "Bearer eyJhbGci..."

        if (header != null && header.startsWith("Bearer ")) {
            String token = header.substring(7);                // remove "Bearer "
            String email = jwtService.extractEmail(token);

            if (email != null) {
                User user = userRepository.findByEmail(email).orElse(null);

                if (user != null && user.isActive()) {
                    // role "PATIENT" -> authority "ROLE_PATIENT" (Spring's naming rule)
                    SimpleGrantedAuthority authority = new SimpleGrantedAuthority("ROLE_" + user.getRole().name());

                    // tell Spring: this request belongs to this user
                    UsernamePasswordAuthenticationToken auth =
                            new UsernamePasswordAuthenticationToken(user, null, List.of(authority));
                    SecurityContextHolder.getContext().setAuthentication(auth);
                }
            }
        }

        filterChain.doFilter(request, response);   // continue to the controller
    }
}
