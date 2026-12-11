package com.bookticket.exception;

public class TicketNotFoundException extends RuntimeException {

    public TicketNotFoundException(Long ticketId) {
        super("Ticket " + ticketId + " was not found.");
    }
}
