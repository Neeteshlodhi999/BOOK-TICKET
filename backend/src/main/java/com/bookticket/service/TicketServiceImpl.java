package com.bookticket.service;

import com.bookticket.dto.ticket.TicketAssignmentDTO;
import com.bookticket.dto.ticket.TicketPriorityUpdateDTO;
import com.bookticket.dto.ticket.TicketRequestDTO;
import com.bookticket.dto.ticket.TicketResponseDTO;
import com.bookticket.dto.ticket.TicketStatusUpdateDTO;
import com.bookticket.entity.Ticket;
import com.bookticket.entity.User;
import com.bookticket.entity.enums.Role;
import com.bookticket.entity.enums.TicketPriority;
import com.bookticket.entity.enums.TicketStatus;
import com.bookticket.exception.ForbiddenOperationException;
import com.bookticket.exception.InvalidAgentException;
import com.bookticket.exception.TicketNotFoundException;
import com.bookticket.exception.UserNotFoundException;
import com.bookticket.repository.TicketRepository;
import com.bookticket.repository.UserRepository;
import java.util.List;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

@Service
public class TicketServiceImpl implements TicketService {

    private final TicketRepository ticketRepository;
    private final UserRepository userRepository;

    public TicketServiceImpl(TicketRepository ticketRepository, UserRepository userRepository) {
        this.ticketRepository = ticketRepository;
        this.userRepository = userRepository;
    }

    @Override
    @Transactional
    public TicketResponseDTO createTicket(TicketRequestDTO request, String authenticatedEmail) {
        User actor = getActor(authenticatedEmail);
        requireAdmin(actor, "Only administrators can create tickets.");

        Ticket ticket = new Ticket();
        ticket.setSubject(request.subject().trim());
        ticket.setDescription(request.description().trim());
        ticket.setCategory(normalizeCategory(request.category()));
        ticket.setRequester(actor);
        ticket.setStatus(TicketStatus.OPEN);
        ticket.setPriority(TicketPriority.NORMAL);
        if (request.assignedToId() != null) {
            ticket.setAssignedTo(getAgent(request.assignedToId()));
        }
        return toResponse(ticketRepository.save(ticket));
    }

    @Override
    @Transactional(readOnly = true)
    public List<TicketResponseDTO> getTickets(String authenticatedEmail) {
        User actor = getActor(authenticatedEmail);
        List<Ticket> tickets = actor.getRole() == Role.ADMIN
                ? ticketRepository.findAll()
                : ticketRepository.findByAssignedTo(actor);
        return tickets.stream().map(this::toResponse).toList();
    }

    @Override
    @Transactional(readOnly = true)
    public TicketResponseDTO getTicket(Long ticketId, String authenticatedEmail) {
        User actor = getActor(authenticatedEmail);
        Ticket ticket = getTicket(ticketId);
        requireCanAccess(actor, ticket);
        return toResponse(ticket);
    }

    @Override
    @Transactional
    public TicketResponseDTO updateTicket(Long ticketId, TicketRequestDTO request, String authenticatedEmail) {
        User actor = getActor(authenticatedEmail);
        Ticket ticket = getTicket(ticketId);
        requireCanAccess(actor, ticket);
        if (actor.getRole() != Role.ADMIN && request.assignedToId() != null) {
            throw new ForbiddenOperationException("Agents cannot assign tickets to team members.");
        }

        ticket.setSubject(request.subject().trim());
        ticket.setDescription(request.description().trim());
        ticket.setCategory(normalizeCategory(request.category()));
        if (actor.getRole() == Role.ADMIN && request.assignedToId() != null) {
            ticket.setAssignedTo(getAgent(request.assignedToId()));
        }
        return toResponse(ticketRepository.save(ticket));
    }

    @Override
    @Transactional
    public void deleteTicket(Long ticketId, String authenticatedEmail) {
        User actor = getActor(authenticatedEmail);
        requireAdmin(actor, "Only administrators can delete tickets.");
        ticketRepository.delete(getTicket(ticketId));
    }

    @Override
    @Transactional
    public TicketResponseDTO updateStatus(Long ticketId, TicketStatusUpdateDTO request, String authenticatedEmail) {
        User actor = getActor(authenticatedEmail);
        Ticket ticket = getTicket(ticketId);
        requireCanAccess(actor, ticket);
        ticket.setStatus(request.status());
        return toResponse(ticketRepository.save(ticket));
    }

    @Override
    @Transactional
    public TicketResponseDTO updatePriority(Long ticketId, TicketPriorityUpdateDTO request, String authenticatedEmail) {
        User actor = getActor(authenticatedEmail);
        Ticket ticket = getTicket(ticketId);
        requireCanAccess(actor, ticket);
        ticket.setPriority(request.priority());
        return toResponse(ticketRepository.save(ticket));
    }

    @Override
    @Transactional
    public TicketResponseDTO assignTicket(Long ticketId, TicketAssignmentDTO request, String authenticatedEmail) {
        User actor = getActor(authenticatedEmail);
        requireAdmin(actor, "Only administrators can assign tickets.");
        Ticket ticket = getTicket(ticketId);
        ticket.setAssignedTo(getAgent(request.assignedToId()));
        return toResponse(ticketRepository.save(ticket));
    }

    private User getActor(String email) {
        return userRepository.findByEmail(email).orElseThrow(() -> new UserNotFoundException(email));
    }

    private Ticket getTicket(Long ticketId) {
        return ticketRepository.findById(ticketId).orElseThrow(() -> new TicketNotFoundException(ticketId));
    }

    private User getAgent(Long userId) {
        User user = userRepository.findById(userId).orElseThrow(() -> new UserNotFoundException(userId));
        if (user.getRole() != Role.AGENT) {
            throw new InvalidAgentException(userId);
        }
        return user;
    }

    private void requireAdmin(User user, String message) {
        if (user.getRole() != Role.ADMIN) {
            throw new ForbiddenOperationException(message);
        }
    }

    private void requireCanAccess(User actor, Ticket ticket) {
        if (actor.getRole() == Role.ADMIN) {
            return;
        }
        if (ticket.getAssignedTo() == null || !ticket.getAssignedTo().getId().equals(actor.getId())) {
            throw new ForbiddenOperationException("You can only access tickets assigned to you.");
        }
    }

    private String normalizeCategory(String category) {
        return category == null || category.isBlank() ? null : category.trim();
    }

    private TicketResponseDTO toResponse(Ticket ticket) {
        User requester = ticket.getRequester();
        User assignee = ticket.getAssignedTo();
        return new TicketResponseDTO(
                ticket.getId(),
                ticket.getSubject(),
                ticket.getDescription(),
                ticket.getStatus(),
                ticket.getPriority(),
                ticket.getCategory(),
                requester.getId(),
                requester.getFullName(),
                assignee == null ? null : assignee.getId(),
                assignee == null ? null : assignee.getFullName(),
                ticket.getCreatedAt(),
                ticket.getUpdatedAt()
        );
    }
}
