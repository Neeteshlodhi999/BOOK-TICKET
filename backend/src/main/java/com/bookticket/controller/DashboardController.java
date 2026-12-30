package com.bookticket.controller;

import com.bookticket.dto.dashboard.DashboardStatisticsResponseDTO;
import com.bookticket.service.DashboardService;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.responses.ApiResponse;
import io.swagger.v3.oas.annotations.responses.ApiResponses;
import io.swagger.v3.oas.annotations.security.SecurityRequirement;
import io.swagger.v3.oas.annotations.tags.Tag;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.Authentication;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping("/api/dashboard")
@Tag(name = "Dashboard", description = "Role-scoped dashboard statistics")
@SecurityRequirement(name = "bearerAuth")
public class DashboardController {

    private final DashboardService dashboardService;

    public DashboardController(DashboardService dashboardService) {
        this.dashboardService = dashboardService;
    }

    @GetMapping("/statistics")
    @Operation(summary = "Get dashboard statistics", description = "Returns counts, a seven-day creation trend, and up to ten recent activities. Agents see only assigned tickets.")
    @ApiResponses({@ApiResponse(responseCode = "200", description = "Statistics returned"), @ApiResponse(responseCode = "401", description = "Missing or invalid JWT")})
    public ResponseEntity<DashboardStatisticsResponseDTO> getStatistics(Authentication authentication) {
        return ResponseEntity.ok(dashboardService.getStatistics(authentication.getName()));
    }
}
