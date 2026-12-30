package com.bookticket.controller;

import com.bookticket.dto.activity.TicketActivityResponseDTO;
import com.bookticket.service.TicketActivityService;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.responses.ApiResponse;
import io.swagger.v3.oas.annotations.responses.ApiResponses;
import io.swagger.v3.oas.annotations.security.SecurityRequirement;
import io.swagger.v3.oas.annotations.tags.Tag;
import java.util.List;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.Authentication;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping("/api/tickets/{ticketId}/activity")
@Tag(name = "Activity", description = "Automatically recorded ticket history")
@SecurityRequirement(name = "bearerAuth")
public class TicketActivityController {

    private final TicketActivityService ticketActivityService;

    public TicketActivityController(TicketActivityService ticketActivityService) { this.ticketActivityService = ticketActivityService; }

    @GetMapping
    @Operation(summary = "Get ticket activity", description = "Returns activity in chronological order.")
    @ApiResponses({@ApiResponse(responseCode = "200", description = "Activity returned"), @ApiResponse(responseCode = "403", description = "Ticket is not assigned to this agent"), @ApiResponse(responseCode = "404", description = "Ticket not found")})
    public ResponseEntity<List<TicketActivityResponseDTO>> getActivities(@PathVariable Long ticketId, Authentication authentication) {
        return ResponseEntity.ok(ticketActivityService.getActivities(ticketId, authentication.getName()));
    }
}
