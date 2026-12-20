package com.hotel.reservation.dto;

import com.hotel.reservation.enums.RoomStatus;
import com.hotel.reservation.enums.TaskStatus;
import com.hotel.reservation.enums.TaskType;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Size;
import java.time.LocalDate;

public class HousekeepingTaskDto {

    private Long taskId;

    @NotNull(message = "Room is required")
    private Long roomId;

    private String roomNumber;
    private RoomStatus roomStatus;

    private Long reservationId;
    private String reservationNumber;

    @NotNull(message = "Task date is required")
    private LocalDate taskDate;

    @NotNull(message = "Task type is required")
    private TaskType taskType;

    @NotBlank(message = "Assigned staff name is required")
    @Size(max = 100, message = "Assigned staff name must be at most 100 characters")
    private String assignedTo;

    private TaskStatus taskStatus;

    @Size(max = 500, message = "Remarks must be at most 500 characters")
    private String remarks;

    public HousekeepingTaskDto() {
    }

    public Long getTaskId() {
        return taskId;
    }

    public void setTaskId(Long taskId) {
        this.taskId = taskId;
    }

    public Long getRoomId() {
        return roomId;
    }

    public void setRoomId(Long roomId) {
        this.roomId = roomId;
    }

    public String getRoomNumber() {
        return roomNumber;
    }

    public void setRoomNumber(String roomNumber) {
        this.roomNumber = roomNumber;
    }

    public RoomStatus getRoomStatus() {
        return roomStatus;
    }

    public void setRoomStatus(RoomStatus roomStatus) {
        this.roomStatus = roomStatus;
    }

    public Long getReservationId() {
        return reservationId;
    }

    public void setReservationId(Long reservationId) {
        this.reservationId = reservationId;
    }

    public String getReservationNumber() {
        return reservationNumber;
    }

    public void setReservationNumber(String reservationNumber) {
        this.reservationNumber = reservationNumber;
    }

    public LocalDate getTaskDate() {
        return taskDate;
    }

    public void setTaskDate(LocalDate taskDate) {
        this.taskDate = taskDate;
    }

    public TaskType getTaskType() {
        return taskType;
    }

    public void setTaskType(TaskType taskType) {
        this.taskType = taskType;
    }

    public String getAssignedTo() {
        return assignedTo;
    }

    public void setAssignedTo(String assignedTo) {
        this.assignedTo = assignedTo;
    }

    public TaskStatus getTaskStatus() {
        return taskStatus;
    }

    public void setTaskStatus(TaskStatus taskStatus) {
        this.taskStatus = taskStatus;
    }

    public String getRemarks() {
        return remarks;
    }

    public void setRemarks(String remarks) {
        this.remarks = remarks;
    }
}
