package com.hospital.backend.dto;

import lombok.AllArgsConstructor;
import lombok.Getter;

// Every reply from our API looks like:
// { "success": true, "data": {...}, "message": "..." }
@Getter
@AllArgsConstructor
public class ApiResponse {

    private boolean success;
    private Object data;      // Object = can hold anything (a user, a list, a number...)
    private String message;

    // success with data
    public static ApiResponse ok(Object data) {
        return new ApiResponse(true, data, "OK");
    }

    // success with data and a custom message
    public static ApiResponse ok(Object data, String message) {
        return new ApiResponse(true, data, message);
    }

    // failure
    public static ApiResponse error(String message) {
        return new ApiResponse(false, null, message);
    }
}
