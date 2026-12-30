package com.bookticket.service;

import com.bookticket.dto.activity.TicketActivityResponseDTO;
import com.bookticket.entity.Ticket;
import com.bookticket.entity.TicketActivity;
import com.bookticket.entity.User;
import com.bookticket.entity.enums.Role;
import com.bookticket.exception.ForbiddenOperationException;
import com.bookticket.exception.TicketNotFoundException;
import com.bookticket.exception.UserNotFoundException;
import com.bookticket.repository.TicketActivityRepository;
import com.bookticket.repository.TicketRepository;
import com.bookticket.repository.UserRepository;
import java.util.List;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

@Service
public class TicketActivityServiceImpl implements TicketActivityService {

    private final TicketActivityRepository activityRepository;
    private final TicketRepository ticketRepository;
    private final UserRepository userRepository;

    public TicketActivityServiceImpl(TicketActivityRepository activityRepository, TicketRepository ticketRepository, UserRepository userRepository) {
        this.activityRepository = activityRepository;
        this.ticketRepository = ticketRepository;
        this.userRepository = userRepository;
    }

    @Override
    public void record(Ticket ticket, User actor, String action, String oldValue, String newValue) {
        TicketActivity activity = new TicketActivity();
        activity.setTicket(ticket);
        activity.setUser(actor);
        activity.setAction(action);
        activity.setOldValue(oldValue);
        activity.setNewValue(newValue);
        activityRepository.save(activity);
    }

    @Override
    @Transactional(readOnly = true)
    public List<TicketActivityResponseDTO> getActivities(Long ticketId, String authenticatedEmail) {
        User actor = userRepository.findByEmail(authenticatedEmail)
                .orElseThrow(() -> new UserNotFoundException(authenticatedEmail));
        Ticket ticket = ticketRepository.findById(ticketId).orElseThrow(() -> new TicketNotFoundException(ticketId));
        requireCanAccess(actor, ticket);
        return activityRepository.findByTicketOrderByCreatedAtAsc(ticket).stream().map(this::toResponse).toList();
    }

    private void requireCanAccess(User actor, Ticket ticket) {
        if (actor.getRole() == Role.ADMIN) return;
        if (ticket.getAssignedTo() == null || !ticket.getAssignedTo().getId().equals(actor.getId())) {
            throw new ForbiddenOperationException("You can only access activity for tickets assigned to you.");
        }
    }

    private TicketActivityResponseDTO toResponse(TicketActivity activity) {
        User user = activity.getUser();
        return new TicketActivityResponseDTO(activity.getId(), activity.getTicket().getId(), user.getId(), user.getFullName(),
                activity.getAction(), activity.getOldValue(), activity.getNewValue(), activity.getCreatedAt());
    }
}
