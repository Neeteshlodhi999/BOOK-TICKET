package com.bookticket.dto.ticket;

import com.bookticket.entity.enums.TicketPriority;
import com.bookticket.entity.enums.TicketStatus;
import java.time.LocalDateTime;

public record TicketResponseDTO(
        Long id,
        String subject,
        String description,
        TicketStatus status,
        TicketPriority priority,
        String category,
        Long requesterId,
        String requesterName,
        Long assignedToId,
        String assignedToName,
        LocalDateTime createdAt,
        LocalDateTime updatedAt
) {
}
