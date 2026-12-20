package com.hotel.reservation.repository;

import com.hotel.reservation.entity.Room;
import com.hotel.reservation.enums.RoomStatus;
import java.time.LocalDate;
import java.util.List;
import java.util.Optional;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

public interface RoomRepository extends JpaRepository<Room, Long> {

    boolean existsByRoomNumberIgnoreCase(String roomNumber);

    boolean existsByRoomNumberIgnoreCaseAndRoomIdNot(String roomNumber, Long roomId);

    boolean existsByRoomTypeRoomTypeId(Long roomTypeId);

    long countByActiveTrue();

    long countByRoomStatus(RoomStatus roomStatus);

    @Query("SELECT r FROM Room r JOIN FETCH r.roomType ORDER BY r.roomNumber ASC")
    List<Room> findAllWithRoomType();

    @Query("SELECT r FROM Room r JOIN FETCH r.roomType WHERE r.roomId = :roomId")
    Optional<Room> findByIdWithRoomType(@Param("roomId") Long roomId);

    @Query("SELECT r FROM Room r JOIN FETCH r.roomType WHERE r.roomStatus = :status ORDER BY r.roomNumber ASC")
    List<Room> findByRoomStatusWithRoomType(@Param("status") RoomStatus status);

    @Query("SELECT r FROM Room r JOIN FETCH r.roomType " +
           "WHERE r.active = true " +
           "AND r.roomStatus <> com.hotel.reservation.enums.RoomStatus.OUT_OF_SERVICE " +
           "AND (:roomTypeId IS NULL OR r.roomType.roomTypeId = :roomTypeId) " +
           "AND NOT EXISTS (" +
           "  SELECT res FROM Reservation res " +
           "  WHERE res.room.roomId = r.roomId " +
           "  AND res.bookingStatus IN (com.hotel.reservation.enums.BookingStatus.CONFIRMED, com.hotel.reservation.enums.BookingStatus.CHECKED_IN) " +
           "  AND (:excludeReservationId IS NULL OR res.reservationId <> :excludeReservationId) " +
           "  AND res.checkInDate < :toDate AND res.checkOutDate > :fromDate" +
           ") ORDER BY r.roomNumber ASC")
    List<Room> findAvailableRooms(
            @Param("fromDate") LocalDate fromDate,
            @Param("toDate") LocalDate toDate,
            @Param("roomTypeId") Long roomTypeId,
            @Param("excludeReservationId") Long excludeReservationId
    );
}
