package com.bookticket.dto.auth;

import com.bookticket.entity.enums.Role;

public record AuthResponse(
        String accessToken,
        String tokenType,
        long expiresIn,
        Long userId,
        String fullName,
        String email,
        Role role
) {
}
