package com.hotel.reservation.service;

import com.hotel.reservation.dto.HousekeepingTaskDto;
import com.hotel.reservation.entity.HousekeepingTask;
import com.hotel.reservation.entity.Reservation;
import com.hotel.reservation.entity.Room;
import com.hotel.reservation.enums.RoomStatus;
import com.hotel.reservation.enums.TaskStatus;
import com.hotel.reservation.enums.TaskType;
import com.hotel.reservation.exception.BusinessRuleException;
import com.hotel.reservation.exception.ResourceNotFoundException;
import com.hotel.reservation.repository.HousekeepingTaskRepository;
import com.hotel.reservation.repository.RoomRepository;
import java.util.List;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

@Service
@Transactional
public class HousekeepingTaskService {

    private static final List<TaskStatus> OPEN_STATUSES =
            List.of(TaskStatus.PENDING, TaskStatus.IN_PROGRESS);

    private final HousekeepingTaskRepository taskRepository;
    private final RoomService roomService;
    private final RoomRepository roomRepository;
    private final ReservationService reservationService;

    public HousekeepingTaskService(
            HousekeepingTaskRepository taskRepository,
            RoomService roomService,
            RoomRepository roomRepository,
            ReservationService reservationService
    ) {
        this.taskRepository = taskRepository;
        this.roomService = roomService;
        this.roomRepository = roomRepository;
        this.reservationService = reservationService;
    }

    @Transactional(readOnly = true)
    public List<HousekeepingTaskDto> getAll(String query, TaskStatus status, Long roomId) {
        String q = (query == null) ? "" : query.trim().toLowerCase();
        return taskRepository.findAllWithDetails().stream()
                .filter(task -> status == null || task.getTaskStatus() == status)
                .filter(task -> roomId == null || task.getRoom().getRoomId().equals(roomId))
                .filter(task -> q.isEmpty()
                        || task.getRoom().getRoomNumber().toLowerCase().contains(q)
                        || task.getAssignedTo().toLowerCase().contains(q)
                        || task.getTaskType().name().toLowerCase().contains(q)
                        || (task.getReservation() != null
                            && task.getReservation().getReservationNumber().toLowerCase().contains(q)))
                .map(this::toDto)
                .toList();
    }

    @Transactional(readOnly = true)
    public HousekeepingTaskDto getById(Long id) {
        return toDto(findEntityWithDetails(id));
    }

    public HousekeepingTaskDto create(HousekeepingTaskDto dto) {
        Room room = roomService.findEntityWithType(dto.getRoomId());
        Reservation reservation = resolveOptionalReservation(dto.getReservationId(), room);

        HousekeepingTask task = new HousekeepingTask();
        task.setRoom(room);
        task.setReservation(reservation);
        task.setTaskDate(dto.getTaskDate());
        task.setTaskType(dto.getTaskType());
        task.setAssignedTo(dto.getAssignedTo().trim());
        task.setTaskStatus(dto.getTaskStatus() != null ? dto.getTaskStatus() : TaskStatus.PENDING);
        task.setRemarks(trimToNull(dto.getRemarks()));

        HousekeepingTask saved = taskRepository.save(task);
        syncRoomStatusForTask(room, saved);
        return toDto(saved);
    }

    public HousekeepingTaskDto update(Long id, HousekeepingTaskDto dto) {
        HousekeepingTask task = findEntityWithDetails(id);
        Room room = roomService.findEntityWithType(dto.getRoomId());
        Reservation reservation = resolveOptionalReservation(dto.getReservationId(), room);

        task.setRoom(room);
        task.setReservation(reservation);
        task.setTaskDate(dto.getTaskDate());
        task.setTaskType(dto.getTaskType());
        task.setAssignedTo(dto.getAssignedTo().trim());
        task.setTaskStatus(dto.getTaskStatus() != null ? dto.getTaskStatus() : task.getTaskStatus());
        task.setRemarks(trimToNull(dto.getRemarks()));

        HousekeepingTask saved = taskRepository.save(task);
        syncRoomStatusForTask(room, saved);
        return toDto(saved);
    }

    public HousekeepingTaskDto completeTask(Long id) {
        HousekeepingTask task = findEntityWithDetails(id);
        task.setTaskStatus(TaskStatus.COMPLETED);
        HousekeepingTask saved = taskRepository.save(task);
        syncRoomStatusForTask(task.getRoom(), saved);
        return toDto(saved);
    }

    public void delete(Long id) {
        HousekeepingTask task = findEntityWithDetails(id);
        if (task.getTaskStatus() == TaskStatus.IN_PROGRESS) {
            throw new BusinessRuleException(
                    "Cannot delete a housekeeping task that is currently IN_PROGRESS.",
                    HttpStatus.CONFLICT
            );
        }
        taskRepository.delete(task);
    }

    @Transactional(readOnly = true)
    public HousekeepingTask findEntityWithDetails(Long id) {
        return taskRepository.findByIdWithDetails(id)
                .orElseThrow(() -> new ResourceNotFoundException("Housekeeping task not found with id: " + id));
    }

    public HousekeepingTaskDto toDto(HousekeepingTask task) {
        HousekeepingTaskDto dto = new HousekeepingTaskDto();
        dto.setTaskId(task.getTaskId());
        if (task.getRoom() != null) {
            dto.setRoomId(task.getRoom().getRoomId());
            dto.setRoomNumber(task.getRoom().getRoomNumber());
            dto.setRoomStatus(task.getRoom().getRoomStatus());
        }
        if (task.getReservation() != null) {
            dto.setReservationId(task.getReservation().getReservationId());
            dto.setReservationNumber(task.getReservation().getReservationNumber());
        }
        dto.setTaskDate(task.getTaskDate());
        dto.setTaskType(task.getTaskType());
        dto.setAssignedTo(task.getAssignedTo());
        dto.setTaskStatus(task.getTaskStatus());
        dto.setRemarks(task.getRemarks());
        return dto;
    }

    private Reservation resolveOptionalReservation(Long reservationId, Room room) {
        if (reservationId == null) {
            return null;
        }
        Reservation reservation = reservationService.findEntityWithDetails(reservationId);
        if (!reservation.getRoom().getRoomId().equals(room.getRoomId())) {
            throw new BusinessRuleException(
                    "Selected reservation " + reservation.getReservationNumber()
                            + " does not belong to room " + room.getRoomNumber() + ".",
                    HttpStatus.BAD_REQUEST
            );
        }
        return reservation;
    }

    private void syncRoomStatusForTask(Room room, HousekeepingTask task) {
        if (task.getTaskStatus() == TaskStatus.PENDING || task.getTaskStatus() == TaskStatus.IN_PROGRESS) {
            if (task.getTaskType() != TaskType.MAINTENANCE && room.getRoomStatus() == RoomStatus.READY) {
                room.setRoomStatus(RoomStatus.CLEANING);
                roomRepository.save(room);
            }
        } else if (task.getTaskStatus() == TaskStatus.COMPLETED) {
            long otherOpenCount = taskRepository.countByRoomRoomIdAndTaskStatusInAndTaskIdNot(
                    room.getRoomId(),
                    OPEN_STATUSES,
                    task.getTaskId()
            );
            if (otherOpenCount == 0) {
                if (room.getRoomStatus() == RoomStatus.CLEANING
                        || (task.getTaskType() == TaskType.MAINTENANCE
                            && room.getRoomStatus() == RoomStatus.OUT_OF_SERVICE)) {
                    room.setRoomStatus(RoomStatus.READY);
                    roomRepository.save(room);
                }
            }
        }
    }

    private String trimToNull(String value) {
        if (value == null) {
            return null;
        }
        String trimmed = value.trim();
        return trimmed.isEmpty() ? null : trimmed;
    }
}
