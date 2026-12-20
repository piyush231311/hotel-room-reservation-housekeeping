package com.hotel.reservation.repository;

import com.hotel.reservation.entity.Reservation;
import com.hotel.reservation.enums.BookingStatus;
import java.time.LocalDate;
import java.util.Collection;
import java.util.List;
import java.util.Optional;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

public interface ReservationRepository extends JpaRepository<Reservation, Long> {

    boolean existsByReservationNumberIgnoreCase(String reservationNumber);

    boolean existsByReservationNumberIgnoreCaseAndReservationIdNot(String reservationNumber, Long reservationId);

    boolean existsByRoomRoomId(Long roomId);

    boolean existsByGuestGuestId(Long guestId);

    boolean existsByRoomRoomIdAndBookingStatusIn(Long roomId, Collection<BookingStatus> statuses);

    long countByBookingStatus(BookingStatus bookingStatus);

    long countByCheckInDateAndBookingStatus(LocalDate checkInDate, BookingStatus bookingStatus);

    long countByCheckOutDateAndBookingStatus(LocalDate checkOutDate, BookingStatus bookingStatus);

    @Query("SELECT r FROM Reservation r JOIN FETCH r.guest JOIN FETCH r.room rm JOIN FETCH rm.roomType " +
           "ORDER BY r.reservationId DESC")
    List<Reservation> findAllWithDetails();

    @Query("SELECT r FROM Reservation r JOIN FETCH r.guest JOIN FETCH r.room rm JOIN FETCH rm.roomType " +
           "WHERE r.reservationId = :id")
    Optional<Reservation> findByIdWithDetails(@Param("id") Long id);

    @Query("SELECT r FROM Reservation r JOIN FETCH r.guest JOIN FETCH r.room rm JOIN FETCH rm.roomType " +
           "WHERE r.guest.guestId = :guestId ORDER BY r.checkInDate DESC")
    List<Reservation> findByGuestIdWithDetails(@Param("guestId") Long guestId);

    @Query("SELECT r FROM Reservation r JOIN FETCH r.guest JOIN FETCH r.room rm JOIN FETCH rm.roomType " +
           "ORDER BY r.reservationId DESC")
    List<Reservation> findRecentWithDetails(Pageable pageable);

    @Query("SELECT COUNT(r) > 0 FROM Reservation r " +
           "WHERE r.room.roomId = :roomId " +
           "AND r.bookingStatus IN :activeStatuses " +
           "AND (:excludeReservationId IS NULL OR r.reservationId <> :excludeReservationId) " +
           "AND r.checkInDate < :checkOutDate AND r.checkOutDate > :checkInDate")
    boolean existsOverlappingActiveReservation(
            @Param("roomId") Long roomId,
            @Param("checkInDate") LocalDate checkInDate,
            @Param("checkOutDate") LocalDate checkOutDate,
            @Param("activeStatuses") Collection<BookingStatus> activeStatuses,
            @Param("excludeReservationId") Long excludeReservationId
    );
}
