package com.bookticket.dto.ticket;

public record TicketSearchCriteria(
        String search,
        String status,
        String priority,
        String category,
        Long assignedTo,
        Long requesterId,
        Integer page,
        Integer size,
        String sortBy,
        String sortDirection
) {
}
