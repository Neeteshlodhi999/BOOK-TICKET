package com.bookticket.repository;

import com.bookticket.entity.Ticket;
import com.bookticket.entity.User;
import com.bookticket.entity.enums.TicketPriority;
import com.bookticket.entity.enums.TicketStatus;
import java.time.LocalDateTime;
import java.util.List;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.JpaSpecificationExecutor;

public interface TicketRepository extends JpaRepository<Ticket, Long>, JpaSpecificationExecutor<Ticket> {

    List<Ticket> findByRequester(User requester);

    List<Ticket> findByAssignedTo(User assignedTo);

    long countByStatus(TicketStatus status);

    long countByPriority(TicketPriority priority);

    long countByAssignedToAndStatus(User assignedTo, TicketStatus status);

    long countByAssignedToAndPriority(User assignedTo, TicketPriority priority);

    @Query(value = "SELECT DATE(created_at), COUNT(*) FROM tickets "
            + "WHERE created_at >= :start AND created_at < :end GROUP BY DATE(created_at) ORDER BY DATE(created_at)", nativeQuery = true)
    List<Object[]> countCreatedByDay(@Param("start") LocalDateTime start, @Param("end") LocalDateTime end);

    @Query(value = "SELECT DATE(created_at), COUNT(*) FROM tickets "
            + "WHERE assigned_to_id = :assignedToId AND created_at >= :start AND created_at < :end "
            + "GROUP BY DATE(created_at) ORDER BY DATE(created_at)", nativeQuery = true)
    List<Object[]> countCreatedByDayForAssignee(
            @Param("assignedToId") Long assignedToId,
            @Param("start") LocalDateTime start,
            @Param("end") LocalDateTime end
    );
}
