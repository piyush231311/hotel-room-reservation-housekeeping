import { Component, OnInit, inject, signal } from '@angular/core';
import { CurrencyPipe } from '@angular/common';
import { RouterLink } from '@angular/router';
import { DashboardService } from '../../services/dashboard.service';
import { DashboardSummary, extractErrorMessage } from '../../models/hotel.models';
import { AlertBannerComponent } from '../../shared/components/alert-banner.component';
import { StatusBadgeComponent } from '../../shared/components/status-badge.component';

@Component({
  selector: 'app-dashboard',
  imports: [RouterLink, CurrencyPipe, AlertBannerComponent, StatusBadgeComponent],
  template: `
    <div class="d-flex flex-wrap justify-content-between align-items-center gap-2 mb-4">
      <div>
        <h1 class="h3 fw-bold mb-1">Hotel Operations Dashboard</h1>
        <p class="text-secondary mb-0">Live occupancy, reservation activity, and rooms awaiting housekeeping.</p>
      </div>
      <div class="d-flex gap-2">
        <a routerLink="/reservations/new" class="btn btn-primary">
          <i class="bi bi-plus-lg me-1"></i>New Reservation
        </a>
        <button type="button" class="btn btn-outline-secondary" (click)="loadSummary()">
          <i class="bi bi-arrow-clockwise me-1"></i>Refresh
        </button>
      </div>
    </div>

    <app-alert-banner
      [loading]="loading()"
      [error]="error()"
      (dismissError)="error.set(null)"
    />

    @if (summary(); as s) {
      <div class="row g-3 mb-4">
        <div class="col-6 col-md-4 col-xl-2">
          <div class="kpi-card">
            <div class="text-secondary small">Occupancy Rate</div>
            <div class="kpi-value text-primary">{{ s.occupancyRate }}%</div>
            <div class="small text-muted">{{ s.occupiedRooms }} / {{ s.activeRooms }} active rooms</div>
          </div>
        </div>
        <div class="col-6 col-md-4 col-xl-2">
          <div class="kpi-card">
            <div class="text-secondary small">Ready Rooms</div>
            <div class="kpi-value text-success">{{ s.readyRooms }}</div>
            <div class="small text-muted">Available for check-in</div>
          </div>
        </div>
        <div class="col-6 col-md-4 col-xl-2">
          <div class="kpi-card">
            <div class="text-secondary small">Occupied</div>
            <div class="kpi-value text-primary">{{ s.occupiedRooms }}</div>
            <div class="small text-muted">Checked-in guests</div>
          </div>
        </div>
        <div class="col-6 col-md-4 col-xl-2">
          <div class="kpi-card">
            <div class="text-secondary small">Needs Cleaning</div>
            <div class="kpi-value text-warning">{{ s.cleaningRooms }}</div>
            <div class="small text-muted">{{ s.pendingTasks }} pending tasks</div>
          </div>
        </div>
        <div class="col-6 col-md-4 col-xl-2">
          <div class="kpi-card">
            <div class="text-secondary small">Out of Service</div>
            <div class="kpi-value text-danger">{{ s.outOfServiceRooms }}</div>
            <div class="small text-muted">{{ s.totalRooms }} total rooms</div>
          </div>
        </div>
        <div class="col-6 col-md-4 col-xl-2">
          <div class="kpi-card">
            <div class="text-secondary small">Registered Guests</div>
            <div class="kpi-value text-dark">{{ s.totalGuests }}</div>
            <div class="small text-muted">{{ s.confirmedReservations }} confirmed stays</div>
          </div>
        </div>
      </div>

      <div class="row g-3 mb-4">
        <div class="col-md-4">
          <div class="kpi-card d-flex justify-content-between align-items-center">
            <div>
              <div class="text-secondary small">Today's Arrivals</div>
              <div class="h4 fw-bold mb-0">{{ s.todayArrivals }}</div>
            </div>
            <i class="bi bi-box-arrow-in-right fs-2 text-info"></i>
          </div>
        </div>
        <div class="col-md-4">
          <div class="kpi-card d-flex justify-content-between align-items-center">
            <div>
              <div class="text-secondary small">Today's Departures</div>
              <div class="h4 fw-bold mb-0">{{ s.todayDepartures }}</div>
            </div>
            <i class="bi bi-box-arrow-right fs-2 text-secondary"></i>
          </div>
        </div>
        <div class="col-md-4">
          <div class="kpi-card d-flex justify-content-between align-items-center">
            <div>
              <div class="text-secondary small">Open Housekeeping Tasks</div>
              <div class="h4 fw-bold mb-0">{{ s.pendingTasks + s.inProgressTasks }}</div>
            </div>
            <i class="bi bi-stars fs-2 text-warning"></i>
          </div>
        </div>
      </div>

      <div class="row g-4">
        <div class="col-lg-5">
          <div class="page-card p-3 h-100">
            <div class="d-flex justify-content-between align-items-center mb-3">
              <h2 class="h5 fw-semibold mb-0">Rooms Requiring Cleaning</h2>
              <a routerLink="/housekeeping" class="btn btn-sm btn-outline-primary">Open Housekeeping</a>
            </div>
            @if (s.roomsRequiringCleaning.length === 0) {
              <div class="text-center text-secondary py-4">
                <i class="bi bi-check2-circle fs-2 text-success d-block mb-2"></i>
                All rooms are clean and ready.
              </div>
            } @else {
              <div class="table-responsive">
                <table class="table table-hover mb-0">
                  <thead>
                    <tr>
                      <th>Room</th>
                      <th>Floor</th>
                      <th>Type</th>
                      <th>Status</th>
                    </tr>
                  </thead>
                  <tbody>
                    @for (room of s.roomsRequiringCleaning; track room.roomId) {
                      <tr>
                        <td class="fw-semibold">{{ room.roomNumber }}</td>
                        <td>{{ room.floor }}</td>
                        <td>{{ room.roomTypeName }}</td>
                        <td><app-status-badge [value]="room.roomStatus" /></td>
                      </tr>
                    }
                  </tbody>
                </table>
              </div>
            }
          </div>
        </div>

        <div class="col-lg-7">
          <div class="page-card p-3 h-100">
            <div class="d-flex justify-content-between align-items-center mb-3">
              <h2 class="h5 fw-semibold mb-0">Recent Reservations</h2>
              <a routerLink="/reservations" class="btn btn-sm btn-outline-primary">View All</a>
            </div>
            @if (s.recentReservations.length === 0) {
              <div class="text-center text-secondary py-4">No reservations recorded yet.</div>
            } @else {
              <div class="table-responsive">
                <table class="table table-hover mb-0">
                  <thead>
                    <tr>
                      <th>Res #</th>
                      <th>Guest</th>
                      <th>Room</th>
                      <th>Stay Dates</th>
                      <th>Amount</th>
                      <th>Status</th>
                    </tr>
                  </thead>
                  <tbody>
                    @for (res of s.recentReservations; track res.reservationId) {
                      <tr>
                        <td>
                          <a [routerLink]="['/reservations', res.reservationId]" class="fw-semibold text-decoration-none">
                            {{ res.reservationNumber }}
                          </a>
                        </td>
                        <td>{{ res.guestName }}</td>
                        <td>{{ res.roomNumber }}</td>
                        <td class="small">{{ res.checkInDate }} → {{ res.checkOutDate }}</td>
                        <td>{{ res.totalAmount | currency: 'INR' : 'symbol' : '1.0-2' }}</td>
                        <td><app-status-badge [value]="res.bookingStatus" /></td>
                      </tr>
                    }
                  </tbody>
                </table>
              </div>
            }
          </div>
        </div>
      </div>
    }
  `,
})
export class DashboardComponent implements OnInit {
  private readonly dashboardService = inject(DashboardService);

  readonly summary = signal<DashboardSummary | null>(null);
  readonly loading = signal(false);
  readonly error = signal<string | null>(null);

  ngOnInit(): void {
    this.loadSummary();
  }

  loadSummary(): void {
    this.loading.set(true);
    this.error.set(null);
    this.dashboardService.getSummary().subscribe({
      next: (data) => {
        this.summary.set(data);
        this.loading.set(false);
      },
      error: (err) => {
        this.error.set(extractErrorMessage(err));
        this.loading.set(false);
      },
    });
  }
}
