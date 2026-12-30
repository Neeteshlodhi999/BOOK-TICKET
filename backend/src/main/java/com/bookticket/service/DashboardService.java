package com.bookticket.service;

import com.bookticket.dto.dashboard.DashboardStatisticsResponseDTO;

public interface DashboardService {

    DashboardStatisticsResponseDTO getStatistics(String authenticatedEmail);
}
