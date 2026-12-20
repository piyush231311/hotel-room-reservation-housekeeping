package com.hotel.reservation.service;

import com.hotel.reservation.dto.DashboardSummaryDto;
import com.hotel.reservation.enums.BookingStatus;
import com.hotel.reservation.enums.RoomStatus;
import com.hotel.reservation.enums.TaskStatus;
import com.hotel.reservation.repository.GuestRepository;
import com.hotel.reservation.repository.HousekeepingTaskRepository;
import com.hotel.reservation.repository.ReservationRepository;
import com.hotel.reservation.repository.RoomRepository;
import java.time.LocalDate;
import org.springframework.data.domain.PageRequest;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

@Service
@Transactional(readOnly = true)
public class DashboardService {

    private final RoomRepository roomRepository;
    private final RoomService roomService;
    private final GuestRepository guestRepository;
    private final ReservationRepository reservationRepository;
    private final ReservationService reservationService;
    private final HousekeepingTaskRepository housekeepingTaskRepository;

    public DashboardService(
            RoomRepository roomRepository,
            RoomService roomService,
            GuestRepository guestRepository,
            ReservationRepository reservationRepository,
            ReservationService reservationService,
            HousekeepingTaskRepository housekeepingTaskRepository
    ) {
        this.roomRepository = roomRepository;
        this.roomService = roomService;
        this.guestRepository = guestRepository;
        this.reservationRepository = reservationRepository;
        this.reservationService = reservationService;
        this.housekeepingTaskRepository = housekeepingTaskRepository;
    }

    public DashboardSummaryDto getSummary() {
        DashboardSummaryDto summary = new DashboardSummaryDto();

        long totalRooms = roomRepository.count();
        long activeRooms = roomRepository.countByActiveTrue();
        long readyRooms = roomRepository.countByRoomStatus(RoomStatus.READY);
        long occupiedRooms = roomRepository.countByRoomStatus(RoomStatus.OCCUPIED);
        long cleaningRooms = roomRepository.countByRoomStatus(RoomStatus.CLEANING);
        long outOfServiceRooms = roomRepository.countByRoomStatus(RoomStatus.OUT_OF_SERVICE);

        double occupancyRate = activeRooms > 0
                ? Math.round((occupiedRooms * 1000.0) / activeRooms) / 10.0
                : 0.0;

        LocalDate today = LocalDate.now();

        summary.setTotalRooms(totalRooms);
        summary.setActiveRooms(activeRooms);
        summary.setReadyRooms(readyRooms);
        summary.setOccupiedRooms(occupiedRooms);
        summary.setCleaningRooms(cleaningRooms);
        summary.setOutOfServiceRooms(outOfServiceRooms);
        summary.setOccupancyRate(occupancyRate);
        summary.setTotalGuests(guestRepository.count());
        summary.setConfirmedReservations(reservationRepository.countByBookingStatus(BookingStatus.CONFIRMED));
        summary.setCheckedInReservations(reservationRepository.countByBookingStatus(BookingStatus.CHECKED_IN));
        summary.setPendingTasks(housekeepingTaskRepository.countByTaskStatus(TaskStatus.PENDING));
        summary.setInProgressTasks(housekeepingTaskRepository.countByTaskStatus(TaskStatus.IN_PROGRESS));
        summary.setTodayArrivals(reservationRepository.countByCheckInDateAndBookingStatus(today, BookingStatus.CONFIRMED));
        summary.setTodayDepartures(reservationRepository.countByCheckOutDateAndBookingStatus(today, BookingStatus.CHECKED_IN));

        summary.setRoomsRequiringCleaning(
                roomRepository.findByRoomStatusWithRoomType(RoomStatus.CLEANING).stream()
                        .map(roomService::toDto)
                        .toList()
        );
        summary.setRecentReservations(
                reservationRepository.findRecentWithDetails(PageRequest.of(0, 6)).stream()
                        .map(reservationService::toDto)
                        .toList()
        );

        return summary;
    }
}
