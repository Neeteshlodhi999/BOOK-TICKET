package com.bookticket.service;

import com.bookticket.dto.dashboard.DashboardActivityDTO;
import com.bookticket.dto.dashboard.DashboardStatisticsResponseDTO;
import com.bookticket.dto.dashboard.TicketTrendPointDTO;
import com.bookticket.entity.TicketActivity;
import com.bookticket.entity.User;
import com.bookticket.entity.enums.Role;
import com.bookticket.entity.enums.TicketPriority;
import com.bookticket.entity.enums.TicketStatus;
import com.bookticket.exception.UserNotFoundException;
import com.bookticket.repository.TicketActivityRepository;
import com.bookticket.repository.TicketRepository;
import com.bookticket.repository.UserRepository;
import java.sql.Date;
import java.time.LocalDate;
import java.time.LocalDateTime;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

@Service
public class DashboardServiceImpl implements DashboardService {

    private static final int TREND_DAYS = 7;

    private final TicketRepository ticketRepository;
    private final TicketActivityRepository activityRepository;
    private final UserRepository userRepository;

    public DashboardServiceImpl(
            TicketRepository ticketRepository,
            TicketActivityRepository activityRepository,
            UserRepository userRepository
    ) {
        this.ticketRepository = ticketRepository;
        this.activityRepository = activityRepository;
        this.userRepository = userRepository;
    }

    @Override
    @Transactional(readOnly = true)
    public DashboardStatisticsResponseDTO getStatistics(String authenticatedEmail) {
        User actor = userRepository.findByEmail(authenticatedEmail)
                .orElseThrow(() -> new UserNotFoundException(authenticatedEmail));
        boolean isAdmin = actor.getRole() == Role.ADMIN;

        long open = countByStatus(actor, isAdmin, TicketStatus.OPEN);
        long pending = countByStatus(actor, isAdmin, TicketStatus.PENDING);
        long closed = countByStatus(actor, isAdmin, TicketStatus.CLOSED);

        Map<String, Long> priorityStatistics = new LinkedHashMap<>();
        priorityStatistics.put("low", countByPriority(actor, isAdmin, TicketPriority.LOW));
        priorityStatistics.put("normal", countByPriority(actor, isAdmin, TicketPriority.NORMAL));
        priorityStatistics.put("high", countByPriority(actor, isAdmin, TicketPriority.HIGH));
        priorityStatistics.put("urgent", countByPriority(actor, isAdmin, TicketPriority.URGENT));

        Map<String, Long> statusStatistics = new LinkedHashMap<>();
        statusStatistics.put("open", open);
        statusStatistics.put("pending", pending);
        statusStatistics.put("closed", closed);

        LocalDate today = LocalDate.now();
        LocalDate startDate = today.minusDays(TREND_DAYS - 1L);
        LocalDateTime start = startDate.atStartOfDay();
        LocalDateTime end = today.plusDays(1).atStartOfDay();
        List<Object[]> trendRows = isAdmin
                ? ticketRepository.countCreatedByDay(start, end)
                : ticketRepository.countCreatedByDayForAssignee(actor.getId(), start, end);

        return new DashboardStatisticsResponseDTO(
                open + pending + closed,
                open,
                pending,
                closed,
                priorityStatistics,
                statusStatistics,
                buildTrend(startDate, trendRows),
                recentActivity(actor, isAdmin)
        );
    }

    private long countByStatus(User actor, boolean isAdmin, TicketStatus status) {
        return isAdmin ? ticketRepository.countByStatus(status) : ticketRepository.countByAssignedToAndStatus(actor, status);
    }

    private long countByPriority(User actor, boolean isAdmin, TicketPriority priority) {
        return isAdmin ? ticketRepository.countByPriority(priority) : ticketRepository.countByAssignedToAndPriority(actor, priority);
    }

    private List<TicketTrendPointDTO> buildTrend(LocalDate startDate, List<Object[]> rows) {
        Map<LocalDate, Long> countsByDate = new LinkedHashMap<>();
        for (Object[] row : rows) {
            LocalDate date = ((Date) row[0]).toLocalDate();
            countsByDate.put(date, ((Number) row[1]).longValue());
        }
        return java.util.stream.IntStream.range(0, TREND_DAYS)
                .mapToObj(offset -> {
                    LocalDate date = startDate.plusDays(offset);
                    return new TicketTrendPointDTO(date, countsByDate.getOrDefault(date, 0L));
                })
                .toList();
    }

    private List<DashboardActivityDTO> recentActivity(User actor, boolean isAdmin) {
        List<TicketActivity> activities = isAdmin
                ? activityRepository.findTop10ByOrderByCreatedAtDesc()
                : activityRepository.findTop10ByTicketAssignedToOrderByCreatedAtDesc(actor);
        return activities.stream().map(activity -> new DashboardActivityDTO(
                activity.getTicket().getId(),
                activity.getTicket().getSubject(),
                activity.getUser().getFullName(),
                activity.getAction(),
                activity.getOldValue(),
                activity.getNewValue(),
                activity.getCreatedAt()
        )).toList();
    }
}
