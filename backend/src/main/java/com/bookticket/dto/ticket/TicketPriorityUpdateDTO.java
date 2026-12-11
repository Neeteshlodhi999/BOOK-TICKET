package com.bookticket.dto.ticket;

import com.bookticket.entity.enums.TicketPriority;
import jakarta.validation.constraints.NotNull;

public record TicketPriorityUpdateDTO(@NotNull(message = "Ticket priority is required.") TicketPriority priority) {
}
