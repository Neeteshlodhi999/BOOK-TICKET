package com.bookticket.repository;

import com.bookticket.entity.Ticket;
import com.bookticket.entity.User;
import java.util.List;
import org.springframework.data.jpa.repository.JpaRepository;

public interface TicketRepository extends JpaRepository<Ticket, Long> {

    List<Ticket> findByRequester(User requester);

    List<Ticket> findByAssignedTo(User assignedTo);
}
