package com.bookticket.repository;

import com.bookticket.entity.Ticket;
import com.bookticket.entity.TicketActivity;
import java.util.List;
import org.springframework.data.jpa.repository.JpaRepository;

public interface TicketActivityRepository extends JpaRepository<TicketActivity, Long> {

    List<TicketActivity> findByTicketOrderByCreatedAtDesc(Ticket ticket);
}
