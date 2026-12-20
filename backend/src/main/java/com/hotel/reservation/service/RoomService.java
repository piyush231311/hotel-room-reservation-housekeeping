package com.hotel.reservation.service;

import com.hotel.reservation.dto.RoomDto;
import com.hotel.reservation.entity.Room;
import com.hotel.reservation.entity.RoomType;
import com.hotel.reservation.enums.BookingStatus;
import com.hotel.reservation.enums.RoomStatus;
import com.hotel.reservation.exception.BusinessRuleException;
import com.hotel.reservation.exception.ResourceNotFoundException;
import com.hotel.reservation.repository.HousekeepingTaskRepository;
import com.hotel.reservation.repository.ReservationRepository;
import com.hotel.reservation.repository.RoomRepository;
import java.time.LocalDate;
import java.util.List;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

@Service
@Transactional
public class RoomService {

    private static final List<BookingStatus> ACTIVE_BOOKING_STATUSES =
            List.of(BookingStatus.CONFIRMED, BookingStatus.CHECKED_IN);

    private final RoomRepository roomRepository;
    private final RoomTypeService roomTypeService;
    private final ReservationRepository reservationRepository;
    private final HousekeepingTaskRepository housekeepingTaskRepository;

    public RoomService(
            RoomRepository roomRepository,
            RoomTypeService roomTypeService,
            ReservationRepository reservationRepository,
            HousekeepingTaskRepository housekeepingTaskRepository
    ) {
        this.roomRepository = roomRepository;
        this.roomTypeService = roomTypeService;
        this.reservationRepository = reservationRepository;
        this.housekeepingTaskRepository = housekeepingTaskRepository;
    }

    @Transactional(readOnly = true)
    public List<RoomDto> getAll(String query, RoomStatus status, Long roomTypeId, Boolean active) {
        String q = (query == null) ? "" : query.trim().toLowerCase();
        return roomRepository.findAllWithRoomType().stream()
                .filter(room -> status == null || room.getRoomStatus() == status)
                .filter(room -> roomTypeId == null || room.getRoomType().getRoomTypeId().equals(roomTypeId))
                .filter(room -> active == null || room.getActive().equals(active))
                .filter(room -> q.isEmpty()
                        || room.getRoomNumber().toLowerCase().contains(q)
                        || room.getRoomType().getTypeName().toLowerCase().contains(q)
                        || String.valueOf(room.getFloor()).contains(q))
                .map(this::toDto)
                .toList();
    }

    @Transactional(readOnly = true)
    public RoomDto getById(Long id) {
        return toDto(findEntityWithType(id));
    }

    @Transactional(readOnly = true)
    public List<RoomDto> findAvailableRooms(LocalDate from, LocalDate to, Long roomTypeId, Long excludeReservationId) {
        if (from == null || to == null) {
            throw new BusinessRuleException("Both 'from' and 'to' dates are required.", HttpStatus.BAD_REQUEST);
        }
        if (!to.isAfter(from)) {
            throw new BusinessRuleException("Check-out date ('to') must be after check-in date ('from').", HttpStatus.BAD_REQUEST);
        }
        return roomRepository.findAvailableRooms(from, to, roomTypeId, excludeReservationId).stream()
                .map(this::toDto)
                .toList();
    }

    public RoomDto create(RoomDto dto) {
        String roomNumber = dto.getRoomNumber().trim();
        if (roomRepository.existsByRoomNumberIgnoreCase(roomNumber)) {
            throw new BusinessRuleException("Room number '" + roomNumber + "' already exists.", HttpStatus.CONFLICT);
        }
        RoomType roomType = roomTypeService.findEntity(dto.getRoomTypeId());
        Room room = new Room();
        room.setRoomNumber(roomNumber);
        room.setFloor(dto.getFloor());
        room.setRoomType(roomType);
        room.setRoomStatus(dto.getRoomStatus() != null ? dto.getRoomStatus() : RoomStatus.READY);
        room.setActive(dto.getActive() != null ? dto.getActive() : Boolean.TRUE);
        Room saved = roomRepository.save(room);
        return toDto(saved);
    }

    public RoomDto update(Long id, RoomDto dto) {
        Room room = findEntityWithType(id);
        String roomNumber = dto.getRoomNumber().trim();
        if (roomRepository.existsByRoomNumberIgnoreCaseAndRoomIdNot(roomNumber, id)) {
            throw new BusinessRuleException("Room number '" + roomNumber + "' already exists.", HttpStatus.CONFLICT);
        }
        boolean targetActive = dto.getActive() != null ? dto.getActive() : room.getActive();
        if (!targetActive && Boolean.TRUE.equals(room.getActive())) {
            ensureNoActiveReservationsForDeactivation(id, room.getRoomNumber());
        }
        RoomType roomType = roomTypeService.findEntity(dto.getRoomTypeId());
        room.setRoomNumber(roomNumber);
        room.setFloor(dto.getFloor());
        room.setRoomType(roomType);
        room.setRoomStatus(dto.getRoomStatus() != null ? dto.getRoomStatus() : room.getRoomStatus());
        room.setActive(targetActive);
        return toDto(roomRepository.save(room));
    }

    public RoomDto setActive(Long id, boolean active) {
        Room room = findEntityWithType(id);
        if (!active) {
            ensureNoActiveReservationsForDeactivation(id, room.getRoomNumber());
        }
        room.setActive(active);
        return toDto(roomRepository.save(room));
    }

    public void delete(Long id) {
        Room room = findEntityWithType(id);
        if (reservationRepository.existsByRoomRoomId(id)) {
            throw new BusinessRuleException(
                    "Cannot delete room '" + room.getRoomNumber() + "' because reservations exist for it. Deactivate it instead.",
                    HttpStatus.CONFLICT
            );
        }
        if (housekeepingTaskRepository.existsByRoomRoomId(id)) {
            throw new BusinessRuleException(
                    "Cannot delete room '" + room.getRoomNumber() + "' because housekeeping tasks exist for it.",
                    HttpStatus.CONFLICT
            );
        }
        roomRepository.delete(room);
    }

    @Transactional(readOnly = true)
    public Room findEntityWithType(Long id) {
        return roomRepository.findByIdWithRoomType(id)
                .orElseThrow(() -> new ResourceNotFoundException("Room not found with id: " + id));
    }

    public RoomDto toDto(Room room) {
        RoomDto dto = new RoomDto();
        dto.setRoomId(room.getRoomId());
        dto.setRoomNumber(room.getRoomNumber());
        dto.setFloor(room.getFloor());
        if (room.getRoomType() != null) {
            dto.setRoomTypeId(room.getRoomType().getRoomTypeId());
            dto.setRoomTypeName(room.getRoomType().getTypeName());
            dto.setBaseRate(room.getRoomType().getBaseRate());
            dto.setMaxOccupancy(room.getRoomType().getMaxOccupancy());
        }
        dto.setRoomStatus(room.getRoomStatus());
        dto.setActive(room.getActive());
        return dto;
    }

    private void ensureNoActiveReservationsForDeactivation(Long roomId, String roomNumber) {
        if (reservationRepository.existsByRoomRoomIdAndBookingStatusIn(roomId, ACTIVE_BOOKING_STATUSES)) {
            throw new BusinessRuleException(
                    "Cannot deactivate room '" + roomNumber + "' while it has CONFIRMED or CHECKED_IN reservations.",
                    HttpStatus.CONFLICT
            );
        }
    }
}
