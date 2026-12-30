package com.bookticket.dto.dashboard;

import java.util.List;
import java.util.Map;

public record DashboardStatisticsResponseDTO(
        long totalTickets,
        long openTickets,
        long pendingTickets,
        long closedTickets,
        Map<String, Long> priorityStatistics,
        Map<String, Long> statusStatistics,
        List<TicketTrendPointDTO> ticketCreationTrend,
        List<DashboardActivityDTO> recentActivity
) {
}
