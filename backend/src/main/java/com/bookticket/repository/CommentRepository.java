package com.bookticket.repository;

import com.bookticket.entity.Comment;
import com.bookticket.entity.Ticket;
import java.util.List;
import org.springframework.data.jpa.repository.JpaRepository;

public interface CommentRepository extends JpaRepository<Comment, Long> {

    List<Comment> findByTicketOrderByCreatedAtAsc(Ticket ticket);

    void deleteAllByTicket(Ticket ticket);
}
