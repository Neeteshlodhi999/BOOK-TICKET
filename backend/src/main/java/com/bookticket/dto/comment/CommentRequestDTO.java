package com.bookticket.dto.comment;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;

public record CommentRequestDTO(
        @NotBlank(message = "Comment message is required.")
        @Size(max = 10_000, message = "Comment message must be 10,000 characters or fewer.")
        String message
) {
}
