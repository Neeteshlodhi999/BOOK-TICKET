package com.bookticket.repository;

import com.bookticket.entity.Ticket;
import com.bookticket.entity.enums.TicketPriority;
import com.bookticket.entity.enums.TicketStatus;
import jakarta.persistence.criteria.JoinType;
import java.util.Locale;
import org.springframework.data.jpa.domain.Specification;

public final class TicketSpecifications {

    private TicketSpecifications() {
    }

    public static Specification<Ticket> matchesFilters(
            String search,
            TicketStatus status,
            TicketPriority priority,
            String category,
            Long assignedTo,
            Long requesterId
    ) {
        return (root, query, builder) -> {
            var predicate = builder.conjunction();

            if (search != null && !search.isBlank()) {
                String pattern = "%" + search.trim().toLowerCase(Locale.ROOT) + "%";
                predicate = builder.and(predicate, builder.or(
                        builder.like(builder.lower(root.get("subject")), pattern),
                        builder.like(builder.lower(root.get("description").as(String.class)), pattern)
                ));
            }
            if (status != null) predicate = builder.and(predicate, builder.equal(root.get("status"), status));
            if (priority != null) predicate = builder.and(predicate, builder.equal(root.get("priority"), priority));
            if (category != null && !category.isBlank()) {
                predicate = builder.and(predicate, builder.equal(
                        builder.lower(root.get("category")), category.trim().toLowerCase(Locale.ROOT)));
            }
            if (assignedTo != null) {
                predicate = builder.and(predicate, builder.equal(root.join("assignedTo", JoinType.INNER).get("id"), assignedTo));
            }
            if (requesterId != null) {
                predicate = builder.and(predicate, builder.equal(root.join("requester", JoinType.INNER).get("id"), requesterId));
            }
            return predicate;
        };
    }
}
