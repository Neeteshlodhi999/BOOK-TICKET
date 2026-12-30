package com.bookticket.service;

import com.bookticket.dto.ticket.TicketAssignmentDTO;
import com.bookticket.dto.ticket.TicketPriorityUpdateDTO;
import com.bookticket.dto.ticket.TicketPageResponseDTO;
import com.bookticket.dto.ticket.TicketRequestDTO;
import com.bookticket.dto.ticket.TicketResponseDTO;
import com.bookticket.dto.ticket.TicketSearchCriteria;
import com.bookticket.dto.ticket.TicketStatusUpdateDTO;
import java.util.List;

public interface TicketService {

    TicketResponseDTO createTicket(TicketRequestDTO request, String authenticatedEmail);

    TicketPageResponseDTO getTickets(TicketSearchCriteria criteria, String authenticatedEmail);

    TicketResponseDTO getTicket(Long ticketId, String authenticatedEmail);

    TicketResponseDTO updateTicket(Long ticketId, TicketRequestDTO request, String authenticatedEmail);

    void deleteTicket(Long ticketId, String authenticatedEmail);

    TicketResponseDTO updateStatus(Long ticketId, TicketStatusUpdateDTO request, String authenticatedEmail);

    TicketResponseDTO updatePriority(Long ticketId, TicketPriorityUpdateDTO request, String authenticatedEmail);

    TicketResponseDTO assignTicket(Long ticketId, TicketAssignmentDTO request, String authenticatedEmail);
}
