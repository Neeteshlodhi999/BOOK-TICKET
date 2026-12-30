package com.bookticket.controller;

import com.bookticket.dto.ticket.TicketAssignmentDTO;
import com.bookticket.dto.ticket.TicketPriorityUpdateDTO;
import com.bookticket.dto.ticket.TicketPageResponseDTO;
import com.bookticket.dto.ticket.TicketRequestDTO;
import com.bookticket.dto.ticket.TicketResponseDTO;
import com.bookticket.dto.ticket.TicketSearchCriteria;
import com.bookticket.dto.ticket.TicketStatusUpdateDTO;
import com.bookticket.service.TicketService;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.Parameter;
import io.swagger.v3.oas.annotations.enums.ParameterIn;
import io.swagger.v3.oas.annotations.responses.ApiResponse;
import io.swagger.v3.oas.annotations.responses.ApiResponses;
import io.swagger.v3.oas.annotations.security.SecurityRequirement;
import io.swagger.v3.oas.annotations.tags.Tag;
import jakarta.validation.Valid;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.Authentication;
import org.springframework.web.bind.annotation.DeleteMapping;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PatchMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping("/api/tickets")
@Tag(name = "Tickets", description = "Ticket management, search, sorting, and pagination")
@SecurityRequirement(name = "bearerAuth")
public class TicketController {

    private final TicketService ticketService;

    public TicketController(TicketService ticketService) {
        this.ticketService = ticketService;
    }

    @PostMapping
    @Operation(summary = "Create a ticket", description = "ADMIN only. The requester is always the authenticated user.")
    @ApiResponses({@ApiResponse(responseCode = "201", description = "Ticket created"), @ApiResponse(responseCode = "400", description = "Validation error"), @ApiResponse(responseCode = "401", description = "Missing or invalid JWT"), @ApiResponse(responseCode = "403", description = "Operation not permitted")})
    public ResponseEntity<TicketResponseDTO> createTicket(
            @Valid @RequestBody TicketRequestDTO request,
            Authentication authentication
    ) {
        return ResponseEntity.status(HttpStatus.CREATED)
                .body(ticketService.createTicket(request, authentication.getName()));
    }

    @GetMapping
    @Operation(summary = "List tickets", description = "Searches subject and description, filters, sorts, and paginates tickets. Agents receive only assigned tickets.")
    @ApiResponses({@ApiResponse(responseCode = "200", description = "Ticket page returned"), @ApiResponse(responseCode = "400", description = "Invalid query parameter"), @ApiResponse(responseCode = "401", description = "Missing or invalid JWT")})
    public ResponseEntity<TicketPageResponseDTO> getTickets(
            @Parameter(description = "Case-insensitive subject and description search", in = ParameterIn.QUERY) @RequestParam(required = false) String search,
            @RequestParam(required = false) String status,
            @RequestParam(required = false) String priority,
            @RequestParam(required = false) String category,
            @RequestParam(required = false) Long assignedTo,
            @RequestParam(required = false) Long requesterId,
            @RequestParam(required = false) Integer page,
            @RequestParam(required = false) Integer size,
            @RequestParam(required = false) String sortBy,
            @RequestParam(required = false) String sortDirection,
            Authentication authentication
    ) {
        TicketSearchCriteria criteria = new TicketSearchCriteria(
                search, status, priority, category, assignedTo, requesterId, page, size, sortBy, sortDirection);
        return ResponseEntity.ok(ticketService.getTickets(criteria, authentication.getName()));
    }

    @GetMapping("/{ticketId}")
    @Operation(summary = "Get a ticket by ID")
    @ApiResponses({@ApiResponse(responseCode = "200", description = "Ticket returned"), @ApiResponse(responseCode = "403", description = "Not assigned to this agent"), @ApiResponse(responseCode = "404", description = "Ticket not found")})
    public ResponseEntity<TicketResponseDTO> getTicket(@PathVariable Long ticketId, Authentication authentication) {
        return ResponseEntity.ok(ticketService.getTicket(ticketId, authentication.getName()));
    }

    @PutMapping("/{ticketId}")
    @Operation(summary = "Update ticket details")
    @ApiResponses({@ApiResponse(responseCode = "200", description = "Ticket updated"), @ApiResponse(responseCode = "400", description = "Validation error"), @ApiResponse(responseCode = "403", description = "Operation not permitted"), @ApiResponse(responseCode = "404", description = "Ticket not found")})
    public ResponseEntity<TicketResponseDTO> updateTicket(
            @PathVariable Long ticketId,
            @Valid @RequestBody TicketRequestDTO request,
            Authentication authentication
    ) {
        return ResponseEntity.ok(ticketService.updateTicket(ticketId, request, authentication.getName()));
    }

    @DeleteMapping("/{ticketId}")
    @Operation(summary = "Delete a ticket", description = "ADMIN only.")
    @ApiResponses({@ApiResponse(responseCode = "204", description = "Ticket deleted"), @ApiResponse(responseCode = "403", description = "ADMIN required"), @ApiResponse(responseCode = "404", description = "Ticket not found")})
    public ResponseEntity<Void> deleteTicket(@PathVariable Long ticketId, Authentication authentication) {
        ticketService.deleteTicket(ticketId, authentication.getName());
        return ResponseEntity.noContent().build();
    }

    @PatchMapping("/{ticketId}/status")
    @Operation(summary = "Update ticket status")
    @ApiResponses({@ApiResponse(responseCode = "200", description = "Status updated"), @ApiResponse(responseCode = "400", description = "Validation error"), @ApiResponse(responseCode = "403", description = "Operation not permitted"), @ApiResponse(responseCode = "404", description = "Ticket not found")})
    public ResponseEntity<TicketResponseDTO> updateStatus(
            @PathVariable Long ticketId,
            @Valid @RequestBody TicketStatusUpdateDTO request,
            Authentication authentication
    ) {
        return ResponseEntity.ok(ticketService.updateStatus(ticketId, request, authentication.getName()));
    }

    @PatchMapping("/{ticketId}/priority")
    @Operation(summary = "Update ticket priority")
    @ApiResponses({@ApiResponse(responseCode = "200", description = "Priority updated"), @ApiResponse(responseCode = "400", description = "Validation error"), @ApiResponse(responseCode = "403", description = "Operation not permitted"), @ApiResponse(responseCode = "404", description = "Ticket not found")})
    public ResponseEntity<TicketResponseDTO> updatePriority(
            @PathVariable Long ticketId,
            @Valid @RequestBody TicketPriorityUpdateDTO request,
            Authentication authentication
    ) {
        return ResponseEntity.ok(ticketService.updatePriority(ticketId, request, authentication.getName()));
    }

    @PatchMapping("/{ticketId}/assign")
    @Operation(summary = "Assign ticket to an agent", description = "ADMIN only.")
    @ApiResponses({@ApiResponse(responseCode = "200", description = "Ticket assigned"), @ApiResponse(responseCode = "400", description = "Invalid agent"), @ApiResponse(responseCode = "403", description = "ADMIN required"), @ApiResponse(responseCode = "404", description = "Ticket not found")})
    public ResponseEntity<TicketResponseDTO> assignTicket(
            @PathVariable Long ticketId,
            @Valid @RequestBody TicketAssignmentDTO request,
            Authentication authentication
    ) {
        return ResponseEntity.ok(ticketService.assignTicket(ticketId, request, authentication.getName()));
    }
}
