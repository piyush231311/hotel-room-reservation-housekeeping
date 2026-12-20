package com.hotel.reservation.service;

import com.hotel.reservation.dto.ReservationDto;
import com.hotel.reservation.entity.Guest;
import com.hotel.reservation.entity.HousekeepingTask;
import com.hotel.reservation.entity.Reservation;
import com.hotel.reservation.entity.Room;
import com.hotel.reservation.enums.BookingStatus;
import com.hotel.reservation.enums.RoomStatus;
import com.hotel.reservation.enums.TaskStatus;
import com.hotel.reservation.enums.TaskType;
import com.hotel.reservation.exception.BusinessRuleException;
import com.hotel.reservation.exception.ResourceNotFoundException;
import com.hotel.reservation.repository.HousekeepingTaskRepository;
import com.hotel.reservation.repository.ReservationRepository;
import com.hotel.reservation.repository.RoomRepository;
import java.math.BigDecimal;
import java.time.LocalDate;
import java.time.temporal.ChronoUnit;
import java.util.List;
import java.util.UUID;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

@Service
@Transactional
public class ReservationService {

    private static final List<BookingStatus> ACTIVE_STATUSES =
            List.of(BookingStatus.CONFIRMED, BookingStatus.CHECKED_IN);
    private static final List<TaskStatus> OPEN_TASK_STATUSES =
            List.of(TaskStatus.PENDING, TaskStatus.IN_PROGRESS);

    private final ReservationRepository reservationRepository;
    private final GuestService guestService;
    private final RoomService roomService;
    private final RoomRepository roomRepository;
    private final HousekeepingTaskRepository housekeepingTaskRepository;

    public ReservationService(
            ReservationRepository reservationRepository,
            GuestService guestService,
            RoomService roomService,
            RoomRepository roomRepository,
            HousekeepingTaskRepository housekeepingTaskRepository
    ) {
        this.reservationRepository = reservationRepository;
        this.guestService = guestService;
        this.roomService = roomService;
        this.roomRepository = roomRepository;
        this.housekeepingTaskRepository = housekeepingTaskRepository;
    }

    @Transactional(readOnly = true)
    public List<ReservationDto> getAll(String query, BookingStatus status, Long guestId) {
        String q = (query == null) ? "" : query.trim().toLowerCase();
        return reservationRepository.findAllWithDetails().stream()
                .filter(res -> status == null || res.getBookingStatus() == status)
                .filter(res -> guestId == null || res.getGuest().getGuestId().equals(guestId))
                .filter(res -> q.isEmpty()
                        || res.getReservationNumber().toLowerCase().contains(q)
                        || res.getGuest().getFullName().toLowerCase().contains(q)
                        || res.getGuest().getGuestCode().toLowerCase().contains(q)
                        || res.getRoom().getRoomNumber().toLowerCase().contains(q))
                .map(this::toDto)
                .toList();
    }

    @Transactional(readOnly = true)
    public ReservationDto getById(Long id) {
        return toDto(findEntityWithDetails(id));
    }

    public ReservationDto create(ReservationDto dto) {
        validateDates(dto.getCheckInDate(), dto.getCheckOutDate());
        Guest guest = guestService.findEntity(dto.getGuestId());
        Room room = roomService.findEntityWithType(dto.getRoomId());
        validateRoomBookable(room);
        validateGuestCount(dto.getGuestCount(), room);
        ensureNoOverlap(room, dto.getCheckInDate(), dto.getCheckOutDate(), null);

        String reservationNumber = (dto.getReservationNumber() == null || dto.getReservationNumber().isBlank())
                ? generateReservationNumber()
                : dto.getReservationNumber().trim().toUpperCase();
        if (reservationRepository.existsByReservationNumberIgnoreCase(reservationNumber)) {
            throw new BusinessRuleException(
                    "Reservation number '" + reservationNumber + "' already exists.",
                    HttpStatus.CONFLICT
            );
        }

        Reservation reservation = new Reservation();
        reservation.setReservationNumber(reservationNumber);
        reservation.setGuest(guest);
        reservation.setRoom(room);
        reservation.setCheckInDate(dto.getCheckInDate());
        reservation.setCheckOutDate(dto.getCheckOutDate());
        reservation.setGuestCount(dto.getGuestCount());
        reservation.setBookingStatus(BookingStatus.CONFIRMED);
        reservation.setTotalAmount(calculateTotal(room, dto.getCheckInDate(), dto.getCheckOutDate()));
        return toDto(reservationRepository.save(reservation));
    }

    public ReservationDto update(Long id, ReservationDto dto) {
        Reservation existing = findEntityWithDetails(id);
        BookingStatus currentStatus = existing.getBookingStatus();
        if (currentStatus == BookingStatus.CHECKED_OUT || currentStatus == BookingStatus.CANCELLED) {
            throw new BusinessRuleException(
                    "Cannot modify a reservation with status " + currentStatus + ".",
                    HttpStatus.CONFLICT
            );
        }

        validateDates(dto.getCheckInDate(), dto.getCheckOutDate());
        Guest guest = guestService.findEntity(dto.getGuestId());
        Room room = roomService.findEntityWithType(dto.getRoomId());

        if (currentStatus == BookingStatus.CHECKED_IN && !existing.getRoom().getRoomId().equals(room.getRoomId())) {
            throw new BusinessRuleException(
                    "Cannot change the room of a CHECKED_IN reservation.",
                    HttpStatus.CONFLICT
            );
        }

        validateRoomBookable(room);
        validateGuestCount(dto.getGuestCount(), room);
        ensureNoOverlap(room, dto.getCheckInDate(), dto.getCheckOutDate(), id);

        if (dto.getReservationNumber() != null && !dto.getReservationNumber().isBlank()) {
            String resNum = dto.getReservationNumber().trim().toUpperCase();
            if (reservationRepository.existsByReservationNumberIgnoreCaseAndReservationIdNot(resNum, id)) {
                throw new BusinessRuleException(
                        "Reservation number '" + resNum + "' already exists.",
                        HttpStatus.CONFLICT
                );
            }
            existing.setReservationNumber(resNum);
        }

        existing.setGuest(guest);
        existing.setRoom(room);
        existing.setCheckInDate(dto.getCheckInDate());
        existing.setCheckOutDate(dto.getCheckOutDate());
        existing.setGuestCount(dto.getGuestCount());
        existing.setTotalAmount(calculateTotal(room, dto.getCheckInDate(), dto.getCheckOutDate()));
        reservationRepository.save(existing);

        BookingStatus requestedStatus = dto.getBookingStatus();
        if (requestedStatus != null && requestedStatus != currentStatus) {
            if (currentStatus == BookingStatus.CONFIRMED && requestedStatus == BookingStatus.CHECKED_IN) {
                return checkIn(id);
            }
            if (currentStatus == BookingStatus.CHECKED_IN && requestedStatus == BookingStatus.CHECKED_OUT) {
                return checkOut(id);
            }
            if (currentStatus == BookingStatus.CONFIRMED && requestedStatus == BookingStatus.CANCELLED) {
                return cancel(id);
            }
            throw new BusinessRuleException(
                    "Invalid status transition from " + currentStatus + " to " + requestedStatus + ".",
                    HttpStatus.CONFLICT
            );
        }

        return toDto(existing);
    }

    public ReservationDto checkIn(Long id) {
        Reservation reservation = findEntityWithDetails(id);
        if (reservation.getBookingStatus() != BookingStatus.CONFIRMED) {
            throw new BusinessRuleException(
                    "Only CONFIRMED reservations can be checked in. Current status: " + reservation.getBookingStatus(),
                    HttpStatus.CONFLICT
            );
        }
        Room room = reservation.getRoom();
        if (!Boolean.TRUE.equals(room.getActive())) {
            throw new BusinessRuleException(
                    "Room " + room.getRoomNumber() + " is inactive and cannot be checked in.",
                    HttpStatus.CONFLICT
            );
        }
        if (room.getRoomStatus() != RoomStatus.READY) {
            throw new BusinessRuleException(
                    "Room " + room.getRoomNumber() + " is currently " + room.getRoomStatus()
                            + ". Only READY rooms can be checked in.",
                    HttpStatus.CONFLICT
            );
        }
        reservation.setBookingStatus(BookingStatus.CHECKED_IN);
        room.setRoomStatus(RoomStatus.OCCUPIED);
        roomRepository.save(room);
        return toDto(reservationRepository.save(reservation));
    }

    public ReservationDto checkOut(Long id) {
        Reservation reservation = findEntityWithDetails(id);
        if (reservation.getBookingStatus() != BookingStatus.CHECKED_IN) {
            throw new BusinessRuleException(
                    "Only CHECKED_IN reservations can be checked out. Current status: " + reservation.getBookingStatus(),
                    HttpStatus.CONFLICT
            );
        }
        Room room = reservation.getRoom();
        reservation.setBookingStatus(BookingStatus.CHECKED_OUT);
        room.setRoomStatus(RoomStatus.CLEANING);
        roomRepository.save(room);
        reservationRepository.save(reservation);

        List<HousekeepingTask> openTasks = housekeepingTaskRepository
                .findByReservationReservationIdAndTaskStatusIn(id, OPEN_TASK_STATUSES);
        if (!openTasks.isEmpty()) {
            HousekeepingTask existingTask = openTasks.get(0);
            existingTask.setTaskDate(LocalDate.now());
            existingTask.setRemarks("Updated on check-out of reservation " + reservation.getReservationNumber());
            housekeepingTaskRepository.save(existingTask);
        } else {
            HousekeepingTask cleaningTask = new HousekeepingTask();
            cleaningTask.setRoom(room);
            cleaningTask.setReservation(reservation);
            cleaningTask.setTaskDate(LocalDate.now());
            cleaningTask.setTaskType(TaskType.CHECKOUT_CLEANING);
            cleaningTask.setAssignedTo("Housekeeping Team");
            cleaningTask.setTaskStatus(TaskStatus.PENDING);
            cleaningTask.setRemarks("Auto-created on check-out of reservation " + reservation.getReservationNumber());
            housekeepingTaskRepository.save(cleaningTask);
        }

        return toDto(reservation);
    }

    public ReservationDto cancel(Long id) {
        Reservation reservation = findEntityWithDetails(id);
        if (reservation.getBookingStatus() != BookingStatus.CONFIRMED) {
            throw new BusinessRuleException(
                    "Only CONFIRMED reservations can be cancelled. Current status: " + reservation.getBookingStatus(),
                    HttpStatus.CONFLICT
            );
        }
        reservation.setBookingStatus(BookingStatus.CANCELLED);
        return toDto(reservationRepository.save(reservation));
    }

    public void delete(Long id) {
        Reservation reservation = findEntityWithDetails(id);
        if (reservation.getBookingStatus() == BookingStatus.CHECKED_IN
                || reservation.getBookingStatus() == BookingStatus.CHECKED_OUT) {
            throw new BusinessRuleException(
                    "Cannot delete a " + reservation.getBookingStatus() + " reservation.",
                    HttpStatus.CONFLICT
            );
        }
        List<HousekeepingTask> linkedTasks = housekeepingTaskRepository.findByReservationReservationId(id);
        for (HousekeepingTask task : linkedTasks) {
            task.setReservation(null);
            housekeepingTaskRepository.save(task);
        }
        reservationRepository.delete(reservation);
    }

    @Transactional(readOnly = true)
    public Reservation findEntityWithDetails(Long id) {
        return reservationRepository.findByIdWithDetails(id)
                .orElseThrow(() -> new ResourceNotFoundException("Reservation not found with id: " + id));
    }

    public ReservationDto toDto(Reservation reservation) {
        ReservationDto dto = new ReservationDto();
        dto.setReservationId(reservation.getReservationId());
        dto.setReservationNumber(reservation.getReservationNumber());
        if (reservation.getGuest() != null) {
            dto.setGuestId(reservation.getGuest().getGuestId());
            dto.setGuestName(reservation.getGuest().getFullName());
            dto.setGuestCode(reservation.getGuest().getGuestCode());
        }
        if (reservation.getRoom() != null) {
            dto.setRoomId(reservation.getRoom().getRoomId());
            dto.setRoomNumber(reservation.getRoom().getRoomNumber());
            dto.setRoomStatus(reservation.getRoom().getRoomStatus());
            if (reservation.getRoom().getRoomType() != null) {
                dto.setRoomTypeName(reservation.getRoom().getRoomType().getTypeName());
            }
        }
        dto.setCheckInDate(reservation.getCheckInDate());
        dto.setCheckOutDate(reservation.getCheckOutDate());
        dto.setGuestCount(reservation.getGuestCount());
        dto.setBookingStatus(reservation.getBookingStatus());
        dto.setTotalAmount(reservation.getTotalAmount());
        return dto;
    }

    private void validateDates(LocalDate checkIn, LocalDate checkOut) {
        if (checkIn == null || checkOut == null) {
            throw new BusinessRuleException("Check-in and check-out dates are required.", HttpStatus.BAD_REQUEST);
        }
        if (!checkOut.isAfter(checkIn)) {
            throw new BusinessRuleException("Check-out date must be after check-in date.", HttpStatus.BAD_REQUEST);
        }
    }

    private void validateRoomBookable(Room room) {
        if (!Boolean.TRUE.equals(room.getActive())) {
            throw new BusinessRuleException(
                    "Room " + room.getRoomNumber() + " is inactive and cannot be booked.",
                    HttpStatus.CONFLICT
            );
        }
        if (room.getRoomStatus() == RoomStatus.OUT_OF_SERVICE) {
            throw new BusinessRuleException(
                    "Room " + room.getRoomNumber() + " is OUT_OF_SERVICE and cannot be booked.",
                    HttpStatus.CONFLICT
            );
        }
    }

    private void validateGuestCount(Integer guestCount, Room room) {
        int max = room.getRoomType().getMaxOccupancy();
        if (guestCount == null || guestCount < 1) {
            throw new BusinessRuleException("Guest count must be at least 1.", HttpStatus.BAD_REQUEST);
        }
        if (guestCount > max) {
            throw new BusinessRuleException(
                    "Guest count (" + guestCount + ") exceeds max occupancy (" + max + ") for room " + room.getRoomNumber() + ".",
                    HttpStatus.BAD_REQUEST
            );
        }
    }

    private void ensureNoOverlap(Room room, LocalDate checkIn, LocalDate checkOut, Long excludeReservationId) {
        boolean overlap = reservationRepository.existsOverlappingActiveReservation(
                room.getRoomId(),
                checkIn,
                checkOut,
                ACTIVE_STATUSES,
                excludeReservationId
        );
        if (overlap) {
            throw new BusinessRuleException(
                    "Room " + room.getRoomNumber() + " is already booked for overlapping dates.",
                    HttpStatus.CONFLICT
            );
        }
    }

    private BigDecimal calculateTotal(Room room, LocalDate checkIn, LocalDate checkOut) {
        long nights = ChronoUnit.DAYS.between(checkIn, checkOut);
        return room.getRoomType().getBaseRate().multiply(BigDecimal.valueOf(nights));
    }

    private String generateReservationNumber() {
        String year = String.valueOf(LocalDate.now().getYear());
        String candidate;
        do {
            String suffix = UUID.randomUUID().toString().replace("-", "").substring(0, 4).toUpperCase();
            candidate = "RES-" + year + "-" + suffix;
        } while (reservationRepository.existsByReservationNumberIgnoreCase(candidate));
        return candidate;
    }
}
