package com.hotel.reservation.repository;

import com.hotel.reservation.entity.HousekeepingTask;
import com.hotel.reservation.enums.TaskStatus;
import java.util.Collection;
import java.util.List;
import java.util.Optional;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

public interface HousekeepingTaskRepository extends JpaRepository<HousekeepingTask, Long> {

    boolean existsByRoomRoomId(Long roomId);

    long countByTaskStatus(TaskStatus taskStatus);

    List<HousekeepingTask> findByReservationReservationId(Long reservationId);

    List<HousekeepingTask> findByReservationReservationIdAndTaskStatusIn(
            Long reservationId,
            Collection<TaskStatus> statuses
    );

    long countByRoomRoomIdAndTaskStatusInAndTaskIdNot(
            Long roomId,
            Collection<TaskStatus> statuses,
            Long excludeTaskId
    );

    @Query("SELECT t FROM HousekeepingTask t JOIN FETCH t.room rm JOIN FETCH rm.roomType LEFT JOIN FETCH t.reservation " +
           "ORDER BY t.taskDate DESC, t.taskId DESC")
    List<HousekeepingTask> findAllWithDetails();

    @Query("SELECT t FROM HousekeepingTask t JOIN FETCH t.room rm JOIN FETCH rm.roomType LEFT JOIN FETCH t.reservation " +
           "WHERE t.taskId = :taskId")
    Optional<HousekeepingTask> findByIdWithDetails(@Param("taskId") Long taskId);
}
