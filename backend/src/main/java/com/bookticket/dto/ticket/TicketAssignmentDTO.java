package com.bookticket.dto.ticket;

import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Positive;

public record TicketAssignmentDTO(
        @NotNull(message = "Assigned agent ID is required.")
        @Positive(message = "Assigned agent ID must be positive.")
        Long assignedToId
) {
}
