package com.bookticket.service;

import com.bookticket.dto.comment.CommentRequestDTO;
import com.bookticket.dto.comment.CommentResponseDTO;
import com.bookticket.entity.Comment;
import com.bookticket.entity.Ticket;
import com.bookticket.entity.User;
import com.bookticket.entity.enums.Role;
import com.bookticket.exception.ForbiddenOperationException;
import com.bookticket.exception.TicketNotFoundException;
import com.bookticket.exception.UserNotFoundException;
import com.bookticket.repository.CommentRepository;
import com.bookticket.repository.TicketRepository;
import com.bookticket.repository.UserRepository;
import java.util.List;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

@Service
public class CommentServiceImpl implements CommentService {

    private final CommentRepository commentRepository;
    private final TicketRepository ticketRepository;
    private final UserRepository userRepository;

    public CommentServiceImpl(CommentRepository commentRepository, TicketRepository ticketRepository, UserRepository userRepository) {
        this.commentRepository = commentRepository;
        this.ticketRepository = ticketRepository;
        this.userRepository = userRepository;
    }

    @Override
    @Transactional
    public CommentResponseDTO addComment(Long ticketId, CommentRequestDTO request, String authenticatedEmail) {
        User actor = getActor(authenticatedEmail);
        Ticket ticket = getTicket(ticketId);
        requireCanAccess(actor, ticket);

        Comment comment = new Comment();
        comment.setTicket(ticket);
        comment.setUser(actor);
        comment.setMessage(request.message().trim());
        return toResponse(commentRepository.save(comment));
    }

    @Override
    @Transactional(readOnly = true)
    public List<CommentResponseDTO> getComments(Long ticketId, String authenticatedEmail) {
        User actor = getActor(authenticatedEmail);
        Ticket ticket = getTicket(ticketId);
        requireCanAccess(actor, ticket);
        return commentRepository.findByTicketOrderByCreatedAtAsc(ticket).stream().map(this::toResponse).toList();
    }

    private User getActor(String email) {
        return userRepository.findByEmail(email).orElseThrow(() -> new UserNotFoundException(email));
    }

    private Ticket getTicket(Long ticketId) {
        return ticketRepository.findById(ticketId).orElseThrow(() -> new TicketNotFoundException(ticketId));
    }

    private void requireCanAccess(User actor, Ticket ticket) {
        if (actor.getRole() == Role.ADMIN) return;
        if (ticket.getAssignedTo() == null || !ticket.getAssignedTo().getId().equals(actor.getId())) {
            throw new ForbiddenOperationException("You can only access conversations for tickets assigned to you.");
        }
    }

    private CommentResponseDTO toResponse(Comment comment) {
        User author = comment.getUser();
        return new CommentResponseDTO(comment.getId(), comment.getTicket().getId(), author.getId(), author.getFullName(),
                comment.getMessage(), comment.getCreatedAt());
    }
}
