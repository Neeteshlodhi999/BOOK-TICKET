package com.bookticket.dto.comment;

import java.time.LocalDateTime;

public record CommentResponseDTO(
        Long id,
        Long ticketId,
        Long authorId,
        String authorName,
        String message,
        LocalDateTime createdAt
) {
}
