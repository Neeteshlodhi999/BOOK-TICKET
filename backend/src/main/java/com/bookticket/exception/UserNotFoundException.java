package com.bookticket.exception;

public class UserNotFoundException extends RuntimeException {

    public UserNotFoundException(String email) {
        super("Authenticated user " + email + " was not found.");
    }

    public UserNotFoundException(Long userId) {
        super("User " + userId + " was not found.");
    }
}
