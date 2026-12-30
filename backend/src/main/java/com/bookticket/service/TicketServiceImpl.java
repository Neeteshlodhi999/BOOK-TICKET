package com.bookticket.service;

import com.bookticket.dto.ticket.TicketAssignmentDTO;
import com.bookticket.dto.ticket.TicketPriorityUpdateDTO;
import com.bookticket.dto.ticket.TicketPageResponseDTO;
import com.bookticket.dto.ticket.TicketRequestDTO;
import com.bookticket.dto.ticket.TicketResponseDTO;
import com.bookticket.dto.ticket.TicketSearchCriteria;
import com.bookticket.dto.ticket.TicketStatusUpdateDTO;
import com.bookticket.entity.Ticket;
import com.bookticket.entity.User;
import com.bookticket.entity.enums.Role;
import com.bookticket.entity.enums.TicketPriority;
import com.bookticket.entity.enums.TicketStatus;
import com.bookticket.exception.ForbiddenOperationException;
import com.bookticket.exception.InvalidAgentException;
import com.bookticket.exception.InvalidTicketQueryException;
import com.bookticket.exception.TicketNotFoundException;
import com.bookticket.exception.UserNotFoundException;
import com.bookticket.repository.TicketRepository;
import com.bookticket.repository.TicketSpecifications;
import com.bookticket.repository.CommentRepository;
import com.bookticket.repository.TicketActivityRepository;
import com.bookticket.repository.UserRepository;
import java.util.Locale;
import java.util.Set;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.PageRequest;
import org.springframework.data.domain.Sort;
import org.springframework.data.jpa.domain.Specification;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

@Service
public class TicketServiceImpl implements TicketService {

    private final TicketRepository ticketRepository;
    private final UserRepository userRepository;
    private final TicketActivityService ticketActivityService;
    private final CommentRepository commentRepository;
    private final TicketActivityRepository ticketActivityRepository;

    public TicketServiceImpl(TicketRepository ticketRepository, UserRepository userRepository, TicketActivityService ticketActivityService,
                             CommentRepository commentRepository, TicketActivityRepository ticketActivityRepository) {
        this.ticketRepository = ticketRepository;
        this.userRepository = userRepository;
        this.ticketActivityService = ticketActivityService;
        this.commentRepository = commentRepository;
        this.ticketActivityRepository = ticketActivityRepository;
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
        Ticket savedTicket = ticketRepository.save(ticket);
        ticketActivityService.record(savedTicket, actor, "Ticket created", null, savedTicket.getSubject());
        if (savedTicket.getAssignedTo() != null) {
            ticketActivityService.record(savedTicket, actor, "Ticket assigned", null, savedTicket.getAssignedTo().getFullName());
        }
        return toResponse(savedTicket);
    }

    @Override
    @Transactional(readOnly = true)
    public TicketPageResponseDTO getTickets(TicketSearchCriteria criteria, String authenticatedEmail) {
        User actor = getActor(authenticatedEmail);
        int page = normalizePage(criteria.page());
        int size = normalizeSize(criteria.size());
        String sortBy = normalizeSortBy(criteria.sortBy());
        Sort.Direction sortDirection = normalizeSortDirection(criteria.sortDirection());
        TicketStatus status = parseStatus(criteria.status());
        TicketPriority priority = parsePriority(criteria.priority());

        Long assignedTo = actor.getRole() == Role.AGENT ? actor.getId() : criteria.assignedTo();
        Specification<Ticket> specification = TicketSpecifications.matchesFilters(
                criteria.search(), status, priority, criteria.category(), assignedTo, criteria.requesterId());
        Page<Ticket> ticketPage = ticketRepository.findAll(specification,
                PageRequest.of(page, size, Sort.by(sortDirection, sortBy)));

        return new TicketPageResponseDTO(
                ticketPage.getContent().stream().map(this::toResponse).toList(),
                ticketPage.getNumber(), ticketPage.getSize(), ticketPage.getTotalElements(),
                ticketPage.getTotalPages(), ticketPage.hasNext(), ticketPage.hasPrevious());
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

        String oldValue = ticketSummary(ticket);
        String oldAssignee = ticket.getAssignedTo() == null ? null : ticket.getAssignedTo().getFullName();
        ticket.setSubject(request.subject().trim());
        ticket.setDescription(request.description().trim());
        ticket.setCategory(normalizeCategory(request.category()));
        if (actor.getRole() == Role.ADMIN && request.assignedToId() != null) {
            ticket.setAssignedTo(getAgent(request.assignedToId()));
        }
        Ticket savedTicket = ticketRepository.save(ticket);
        ticketActivityService.record(savedTicket, actor, "Ticket updated", oldValue, ticketSummary(savedTicket));
        String newAssignee = savedTicket.getAssignedTo() == null ? null : savedTicket.getAssignedTo().getFullName();
        if (!java.util.Objects.equals(oldAssignee, newAssignee)) {
            ticketActivityService.record(savedTicket, actor, "Ticket assigned", oldAssignee, newAssignee);
        }
        return toResponse(savedTicket);
    }

    @Override
    @Transactional
    public void deleteTicket(Long ticketId, String authenticatedEmail) {
        User actor = getActor(authenticatedEmail);
        requireAdmin(actor, "Only administrators can delete tickets.");
        Ticket ticket = getTicket(ticketId);
        commentRepository.deleteAllByTicket(ticket);
        ticketActivityRepository.deleteAllByTicket(ticket);
        ticketRepository.delete(ticket);
    }

    @Override
    @Transactional
    public TicketResponseDTO updateStatus(Long ticketId, TicketStatusUpdateDTO request, String authenticatedEmail) {
        User actor = getActor(authenticatedEmail);
        Ticket ticket = getTicket(ticketId);
        requireCanAccess(actor, ticket);
        TicketStatus oldStatus = ticket.getStatus();
        ticket.setStatus(request.status());
        Ticket savedTicket = ticketRepository.save(ticket);
        ticketActivityService.record(savedTicket, actor, "Status changed", oldStatus.name(), savedTicket.getStatus().name());
        return toResponse(savedTicket);
    }

    @Override
    @Transactional
    public TicketResponseDTO updatePriority(Long ticketId, TicketPriorityUpdateDTO request, String authenticatedEmail) {
        User actor = getActor(authenticatedEmail);
        Ticket ticket = getTicket(ticketId);
        requireCanAccess(actor, ticket);
        TicketPriority oldPriority = ticket.getPriority();
        ticket.setPriority(request.priority());
        Ticket savedTicket = ticketRepository.save(ticket);
        ticketActivityService.record(savedTicket, actor, "Priority changed", oldPriority.name(), savedTicket.getPriority().name());
        return toResponse(savedTicket);
    }

    @Override
    @Transactional
    public TicketResponseDTO assignTicket(Long ticketId, TicketAssignmentDTO request, String authenticatedEmail) {
        User actor = getActor(authenticatedEmail);
        requireAdmin(actor, "Only administrators can assign tickets.");
        Ticket ticket = getTicket(ticketId);
        String oldAssignee = ticket.getAssignedTo() == null ? null : ticket.getAssignedTo().getFullName();
        ticket.setAssignedTo(getAgent(request.assignedToId()));
        Ticket savedTicket = ticketRepository.save(ticket);
        ticketActivityService.record(savedTicket, actor, "Ticket assigned", oldAssignee, savedTicket.getAssignedTo().getFullName());
        return toResponse(savedTicket);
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

    private int normalizePage(Integer page) {
        if (page == null) return 0;
        if (page < 0) throw new InvalidTicketQueryException("Page must be zero or greater.");
        return page;
    }

    private int normalizeSize(Integer size) {
        if (size == null) return 10;
        if (size < 1 || size > 100) throw new InvalidTicketQueryException("Size must be between 1 and 100.");
        return size;
    }

    private String normalizeSortBy(String sortBy) {
        String value = sortBy == null || sortBy.isBlank() ? "createdAt" : sortBy.trim();
        Set<String> allowedFields = Set.of("createdAt", "updatedAt", "subject", "priority", "status");
        if (!allowedFields.contains(value)) {
            throw new InvalidTicketQueryException("sortBy must be one of: createdAt, updatedAt, subject, priority, status.");
        }
        return value;
    }

    private Sort.Direction normalizeSortDirection(String sortDirection) {
        String value = sortDirection == null || sortDirection.isBlank() ? "DESC" : sortDirection.trim().toUpperCase(Locale.ROOT);
        try {
            return Sort.Direction.fromString(value);
        } catch (IllegalArgumentException exception) {
            throw new InvalidTicketQueryException("sortDirection must be ASC or DESC.");
        }
    }

    private TicketStatus parseStatus(String status) {
        return parseEnum(status, TicketStatus.class, "status");
    }

    private TicketPriority parsePriority(String priority) {
        return parseEnum(priority, TicketPriority.class, "priority");
    }

    private <T extends Enum<T>> T parseEnum(String value, Class<T> enumType, String parameterName) {
        if (value == null || value.isBlank()) return null;
        try {
            return Enum.valueOf(enumType, value.trim().toUpperCase(Locale.ROOT));
        } catch (IllegalArgumentException exception) {
            throw new InvalidTicketQueryException(parameterName + " has an invalid value.");
        }
    }

    private String ticketSummary(Ticket ticket) {
        return "subject=" + ticket.getSubject() + "; category=" + (ticket.getCategory() == null ? "" : ticket.getCategory());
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
