package com.bookticket.dto.dashboard;

import java.time.LocalDate;

public record TicketTrendPointDTO(LocalDate date, long count) {
}
