package com.bookticket.dto.activity;

import java.time.LocalDateTime;

public record TicketActivityResponseDTO(
        Long id,
        Long ticketId,
        Long userId,
        String userName,
        String action,
        String oldValue,
        String newValue,
        LocalDateTime createdAt
) {
}
