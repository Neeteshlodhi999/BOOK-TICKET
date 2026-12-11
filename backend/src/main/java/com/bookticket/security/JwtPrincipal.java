package com.bookticket.security;

import com.bookticket.entity.enums.Role;

public record JwtPrincipal(String email, Role role) {
}
