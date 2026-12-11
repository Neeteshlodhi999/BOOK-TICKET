package com.bookticket.exception;

public class InvalidAgentException extends RuntimeException {

    public InvalidAgentException(Long userId) {
        super("User " + userId + " is not a valid assigned agent.");
    }
}
