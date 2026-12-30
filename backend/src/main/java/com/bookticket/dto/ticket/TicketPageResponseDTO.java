package com.bookticket.dto.ticket;

import java.util.List;

public record TicketPageResponseDTO(
        List<TicketResponseDTO> tickets,
        int page,
        int size,
        long totalRecords,
        int totalPages,
        boolean hasNext,
        boolean hasPrevious
) {
}
