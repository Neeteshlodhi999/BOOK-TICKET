package com.bookticket.controller;

import com.bookticket.dto.comment.CommentRequestDTO;
import com.bookticket.dto.comment.CommentResponseDTO;
import com.bookticket.service.CommentService;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.responses.ApiResponse;
import io.swagger.v3.oas.annotations.responses.ApiResponses;
import io.swagger.v3.oas.annotations.security.SecurityRequirement;
import io.swagger.v3.oas.annotations.tags.Tag;
import jakarta.validation.Valid;
import java.util.List;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.Authentication;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping("/api/tickets/{ticketId}/comments")
@Tag(name = "Comments", description = "Ticket conversation endpoints")
@SecurityRequirement(name = "bearerAuth")
public class CommentController {

    private final CommentService commentService;

    public CommentController(CommentService commentService) { this.commentService = commentService; }

    @PostMapping
    @Operation(summary = "Add a ticket comment", description = "The author is the authenticated user.")
    @ApiResponses({@ApiResponse(responseCode = "201", description = "Comment created"), @ApiResponse(responseCode = "400", description = "Validation error"), @ApiResponse(responseCode = "403", description = "Ticket is not assigned to this agent"), @ApiResponse(responseCode = "404", description = "Ticket not found")})
    public ResponseEntity<CommentResponseDTO> addComment(@PathVariable Long ticketId, @Valid @RequestBody CommentRequestDTO request,
                                                           Authentication authentication) {
        return ResponseEntity.status(HttpStatus.CREATED).body(commentService.addComment(ticketId, request, authentication.getName()));
    }

    @GetMapping
    @Operation(summary = "List ticket comments", description = "Returns comments in chronological order.")
    @ApiResponses({@ApiResponse(responseCode = "200", description = "Comments returned"), @ApiResponse(responseCode = "403", description = "Ticket is not assigned to this agent"), @ApiResponse(responseCode = "404", description = "Ticket not found")})
    public ResponseEntity<List<CommentResponseDTO>> getComments(@PathVariable Long ticketId, Authentication authentication) {
        return ResponseEntity.ok(commentService.getComments(ticketId, authentication.getName()));
    }
}
