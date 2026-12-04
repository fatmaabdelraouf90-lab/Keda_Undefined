package com.hospital.backend.exception;

import lombok.Getter;
import org.springframework.http.HttpStatus;

@Getter
public class ApiException extends RuntimeException {

    private final HttpStatus status;   // e.g. 400, 404, 403

    public ApiException(HttpStatus status, String message) {
        super(message);
        this.status = status;
    }
}
