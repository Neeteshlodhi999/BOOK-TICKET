package com.bookticket.exception;

public class InvalidTicketQueryException extends RuntimeException {

    public InvalidTicketQueryException(String message) {
        super(message);
    }
}
