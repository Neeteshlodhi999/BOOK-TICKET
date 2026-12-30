package com.bookticket.dto.dashboard;

import java.time.LocalDateTime;

public record DashboardActivityDTO(
        Long ticketId,
        String ticketSubject,
        String actorName,
        String action,
        String oldValue,
        String newValue,
        LocalDateTime createdAt
) {
}
