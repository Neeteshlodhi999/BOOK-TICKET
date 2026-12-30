package com.bookticket.repository;

import com.bookticket.entity.Ticket;
import com.bookticket.entity.TicketActivity;
import java.util.List;
import org.springframework.data.jpa.repository.JpaRepository;

public interface TicketActivityRepository extends JpaRepository<TicketActivity, Long> {

    List<TicketActivity> findByTicketOrderByCreatedAtAsc(Ticket ticket);

    List<TicketActivity> findTop10ByOrderByCreatedAtDesc();

    List<TicketActivity> findTop10ByTicketAssignedToOrderByCreatedAtDesc(com.bookticket.entity.User assignedTo);

    void deleteAllByTicket(Ticket ticket);
}
