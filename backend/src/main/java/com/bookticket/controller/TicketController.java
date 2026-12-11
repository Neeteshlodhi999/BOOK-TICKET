package com.bookticket.controller;

import com.bookticket.dto.ticket.TicketAssignmentDTO;
import com.bookticket.dto.ticket.TicketPriorityUpdateDTO;
import com.bookticket.dto.ticket.TicketRequestDTO;
import com.bookticket.dto.ticket.TicketResponseDTO;
import com.bookticket.dto.ticket.TicketStatusUpdateDTO;
import com.bookticket.service.TicketService;
import jakarta.validation.Valid;
import java.util.List;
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
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping("/api/tickets")
public class TicketController {

    private final TicketService ticketService;

    public TicketController(TicketService ticketService) {
        this.ticketService = ticketService;
    }

    @PostMapping
    public ResponseEntity<TicketResponseDTO> createTicket(
            @Valid @RequestBody TicketRequestDTO request,
            Authentication authentication
    ) {
        return ResponseEntity.status(HttpStatus.CREATED)
                .body(ticketService.createTicket(request, authentication.getName()));
    }

    @GetMapping
    public ResponseEntity<List<TicketResponseDTO>> getTickets(Authentication authentication) {
        return ResponseEntity.ok(ticketService.getTickets(authentication.getName()));
    }

    @GetMapping("/{ticketId}")
    public ResponseEntity<TicketResponseDTO> getTicket(@PathVariable Long ticketId, Authentication authentication) {
        return ResponseEntity.ok(ticketService.getTicket(ticketId, authentication.getName()));
    }

    @PutMapping("/{ticketId}")
    public ResponseEntity<TicketResponseDTO> updateTicket(
            @PathVariable Long ticketId,
            @Valid @RequestBody TicketRequestDTO request,
            Authentication authentication
    ) {
        return ResponseEntity.ok(ticketService.updateTicket(ticketId, request, authentication.getName()));
    }

    @DeleteMapping("/{ticketId}")
    public ResponseEntity<Void> deleteTicket(@PathVariable Long ticketId, Authentication authentication) {
        ticketService.deleteTicket(ticketId, authentication.getName());
        return ResponseEntity.noContent().build();
    }

    @PatchMapping("/{ticketId}/status")
    public ResponseEntity<TicketResponseDTO> updateStatus(
            @PathVariable Long ticketId,
            @Valid @RequestBody TicketStatusUpdateDTO request,
            Authentication authentication
    ) {
        return ResponseEntity.ok(ticketService.updateStatus(ticketId, request, authentication.getName()));
    }

    @PatchMapping("/{ticketId}/priority")
    public ResponseEntity<TicketResponseDTO> updatePriority(
            @PathVariable Long ticketId,
            @Valid @RequestBody TicketPriorityUpdateDTO request,
            Authentication authentication
    ) {
        return ResponseEntity.ok(ticketService.updatePriority(ticketId, request, authentication.getName()));
    }

    @PatchMapping("/{ticketId}/assign")
    public ResponseEntity<TicketResponseDTO> assignTicket(
            @PathVariable Long ticketId,
            @Valid @RequestBody TicketAssignmentDTO request,
            Authentication authentication
    ) {
        return ResponseEntity.ok(ticketService.assignTicket(ticketId, request, authentication.getName()));
    }
}
