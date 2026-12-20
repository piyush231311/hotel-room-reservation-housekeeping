package com.hotel.reservation.dto;

import java.util.List;

public class DashboardSummaryDto {

    private long totalRooms;
    private long activeRooms;
    private long readyRooms;
    private long occupiedRooms;
    private long cleaningRooms;
    private long outOfServiceRooms;
    private double occupancyRate;
    private long totalGuests;
    private long confirmedReservations;
    private long checkedInReservations;
    private long pendingTasks;
    private long inProgressTasks;
    private long todayArrivals;
    private long todayDepartures;
    private List<RoomDto> roomsRequiringCleaning;
    private List<ReservationDto> recentReservations;

    public DashboardSummaryDto() {
    }

    public long getTotalRooms() {
        return totalRooms;
    }

    public void setTotalRooms(long totalRooms) {
        this.totalRooms = totalRooms;
    }

    public long getActiveRooms() {
        return activeRooms;
    }

    public void setActiveRooms(long activeRooms) {
        this.activeRooms = activeRooms;
    }

    public long getReadyRooms() {
        return readyRooms;
    }

    public void setReadyRooms(long readyRooms) {
        this.readyRooms = readyRooms;
    }

    public long getOccupiedRooms() {
        return occupiedRooms;
    }

    public void setOccupiedRooms(long occupiedRooms) {
        this.occupiedRooms = occupiedRooms;
    }

    public long getCleaningRooms() {
        return cleaningRooms;
    }

    public void setCleaningRooms(long cleaningRooms) {
        this.cleaningRooms = cleaningRooms;
    }

    public long getOutOfServiceRooms() {
        return outOfServiceRooms;
    }

    public void setOutOfServiceRooms(long outOfServiceRooms) {
        this.outOfServiceRooms = outOfServiceRooms;
    }

    public double getOccupancyRate() {
        return occupancyRate;
    }

    public void setOccupancyRate(double occupancyRate) {
        this.occupancyRate = occupancyRate;
    }

    public long getTotalGuests() {
        return totalGuests;
    }

    public void setTotalGuests(long totalGuests) {
        this.totalGuests = totalGuests;
    }

    public long getConfirmedReservations() {
        return confirmedReservations;
    }

    public void setConfirmedReservations(long confirmedReservations) {
        this.confirmedReservations = confirmedReservations;
    }

    public long getCheckedInReservations() {
        return checkedInReservations;
    }

    public void setCheckedInReservations(long checkedInReservations) {
        this.checkedInReservations = checkedInReservations;
    }

    public long getPendingTasks() {
        return pendingTasks;
    }

    public void setPendingTasks(long pendingTasks) {
        this.pendingTasks = pendingTasks;
    }

    public long getInProgressTasks() {
        return inProgressTasks;
    }

    public void setInProgressTasks(long inProgressTasks) {
        this.inProgressTasks = inProgressTasks;
    }

    public long getTodayArrivals() {
        return todayArrivals;
    }

    public void setTodayArrivals(long todayArrivals) {
        this.todayArrivals = todayArrivals;
    }

    public long getTodayDepartures() {
        return todayDepartures;
    }

    public void setTodayDepartures(long todayDepartures) {
        this.todayDepartures = todayDepartures;
    }

    public List<RoomDto> getRoomsRequiringCleaning() {
        return roomsRequiringCleaning;
    }

    public void setRoomsRequiringCleaning(List<RoomDto> roomsRequiringCleaning) {
        this.roomsRequiringCleaning = roomsRequiringCleaning;
    }

    public List<ReservationDto> getRecentReservations() {
        return recentReservations;
    }

    public void setRecentReservations(List<ReservationDto> recentReservations) {
        this.recentReservations = recentReservations;
    }
}
