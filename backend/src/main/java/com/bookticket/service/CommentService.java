package com.bookticket.service;

import com.bookticket.dto.comment.CommentRequestDTO;
import com.bookticket.dto.comment.CommentResponseDTO;
import java.util.List;

public interface CommentService {

    CommentResponseDTO addComment(Long ticketId, CommentRequestDTO request, String authenticatedEmail);

    List<CommentResponseDTO> getComments(Long ticketId, String authenticatedEmail);
}
