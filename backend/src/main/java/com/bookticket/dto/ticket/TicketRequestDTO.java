package com.bookticket.dto.ticket;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;

public record TicketRequestDTO(
        @NotBlank(message = "Ticket subject is required.")
        @Size(max = 200, message = "Ticket subject must be 200 characters or fewer.")
        String subject,

        @NotBlank(message = "Ticket description is required.")
        @Size(max = 10_000, message = "Ticket description must be 10,000 characters or fewer.")
        String description,

        @Size(max = 80, message = "Category must be 80 characters or fewer.")
        String category,

        Long assignedToId
) {
}
