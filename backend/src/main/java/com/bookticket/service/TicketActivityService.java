package com.bookticket.service;

import com.bookticket.dto.activity.TicketActivityResponseDTO;
import com.bookticket.entity.Ticket;
import com.bookticket.entity.User;
import java.util.List;

public interface TicketActivityService {

    void record(Ticket ticket, User actor, String action, String oldValue, String newValue);

    List<TicketActivityResponseDTO> getActivities(Long ticketId, String authenticatedEmail);
}
