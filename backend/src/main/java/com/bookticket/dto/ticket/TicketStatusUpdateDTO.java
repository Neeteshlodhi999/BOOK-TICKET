package com.bookticket.dto.ticket;

import com.bookticket.entity.enums.TicketStatus;
import jakarta.validation.constraints.NotNull;

public record TicketStatusUpdateDTO(@NotNull(message = "Ticket status is required.") TicketStatus status) {
}
