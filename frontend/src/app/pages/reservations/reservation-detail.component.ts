import { Component, OnInit, inject, signal } from '@angular/core';
import { CurrencyPipe } from '@angular/common';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import { ReservationService } from '../../services/reservation.service';
import { Reservation, extractErrorMessage } from '../../models/hotel.models';
import { AlertBannerComponent } from '../../shared/components/alert-banner.component';
import { ConfirmDialogComponent } from '../../shared/components/confirm-dialog.component';
import { StatusBadgeComponent } from '../../shared/components/status-badge.component';

@Component({
  selector: 'app-reservation-detail',
  imports: [CurrencyPipe, RouterLink, AlertBannerComponent, ConfirmDialogComponent, StatusBadgeComponent],
  template: `
    <div class="d-flex flex-wrap justify-content-between align-items-center gap-2 mb-4">
      <div>
        <h1 class="h3 fw-bold mb-1">Reservation Details</h1>
        <p class="text-secondary mb-0">Inspect stay details and execute check-in, check-out, or cancellation workflows.</p>
      </div>
      <a routerLink="/reservations" class="btn btn-outline-secondary">
        <i class="bi bi-arrow-left me-1"></i>Back to Reservations
      </a>
    </div>

    <app-alert-banner
      [loading]="loading()"
      [error]="error()"
      [success]="success()"
      (dismissError)="error.set(null)"
      (dismissSuccess)="success.set(null)"
    />

    @if (reservation(); as res) {
      <div class="page-card p-4">
        <div class="d-flex flex-wrap justify-content-between align-items-start gap-3 pb-3 border-bottom mb-4">
          <div>
            <div class="small text-secondary">Reservation Number</div>
            <h2 class="h4 fw-bold mb-1">{{ res.reservationNumber }}</h2>
            <app-status-badge [value]="res.bookingStatus" />
          </div>
          <div class="d-flex flex-wrap gap-2">
            @if (res.bookingStatus === 'CONFIRMED') {
              <button type="button" class="btn btn-success" (click)="checkIn()">
                <i class="bi bi-box-arrow-in-right me-1"></i>Check In
              </button>
              <a [routerLink]="['/reservations', res.reservationId, 'edit']" class="btn btn-outline-primary">
                <i class="bi bi-pencil me-1"></i>Modify Dates
              </a>
              <button type="button" class="btn btn-outline-warning" (click)="confirmCancelOpen.set(true)">
                Cancel Booking
              </button>
            }
            @if (res.bookingStatus === 'CHECKED_IN') {
              <button type="button" class="btn btn-primary" (click)="checkOut()">
                <i class="bi bi-box-arrow-right me-1"></i>Check Out
              </button>
              <a [routerLink]="['/reservations', res.reservationId, 'edit']" class="btn btn-outline-primary">
                <i class="bi bi-pencil me-1"></i>Modify Dates
              </a>
            }
            @if (res.bookingStatus === 'CHECKED_OUT') {
              <a routerLink="/housekeeping" class="btn btn-outline-primary">
                <i class="bi bi-stars me-1"></i>View Housekeeping Tasks
              </a>
            }
            @if (res.bookingStatus === 'CONFIRMED' || res.bookingStatus === 'CANCELLED') {
              <button type="button" class="btn btn-outline-danger" (click)="confirmDeleteOpen.set(true)">
                Delete
              </button>
            }
          </div>
        </div>

        <div class="row g-4">
          <div class="col-md-6">
            <h3 class="h6 text-uppercase text-secondary fw-semibold mb-3">Guest &amp; Room</h3>
            <dl class="row mb-0">
              <dt class="col-5 text-secondary">Guest</dt>
              <dd class="col-7 fw-semibold">{{ res.guestName }} ({{ res.guestCode }})</dd>
              <dt class="col-5 text-secondary">Room</dt>
              <dd class="col-7 fw-semibold">Room {{ res.roomNumber }}</dd>
              <dt class="col-5 text-secondary">Room Type</dt>
              <dd class="col-7">{{ res.roomTypeName }}</dd>
              <dt class="col-5 text-secondary">Current Room Status</dt>
              <dd class="col-7"><app-status-badge [value]="res.roomStatus" /></dd>
            </dl>
          </div>
          <div class="col-md-6">
            <h3 class="h6 text-uppercase text-secondary fw-semibold mb-3">Stay &amp; Billing Summary</h3>
            <dl class="row mb-0">
              <dt class="col-5 text-secondary">Check-In Date</dt>
              <dd class="col-7">{{ res.checkInDate }}</dd>
              <dt class="col-5 text-secondary">Check-Out Date</dt>
              <dd class="col-7">{{ res.checkOutDate }}</dd>
              <dt class="col-5 text-secondary">Guest Count</dt>
              <dd class="col-7">{{ res.guestCount }}</dd>
              <dt class="col-5 text-secondary">Total Amount</dt>
              <dd class="col-7 h5 text-primary fw-bold mb-0">
                {{ res.totalAmount | currency: 'INR' : 'symbol' : '1.2-2' }}
              </dd>
            </dl>
          </div>
        </div>
      </div>

      <app-confirm-dialog
        [open]="confirmCancelOpen()"
        title="Cancel Reservation"
        [message]="'Cancel reservation ' + res.reservationNumber + '?'"
        confirmLabel="Cancel Booking"
        variant="warning"
        (confirmed)="cancelBooking()"
        (cancelled)="confirmCancelOpen.set(false)"
      />

      <app-confirm-dialog
        [open]="confirmDeleteOpen()"
        title="Delete Reservation"
        [message]="'Delete reservation ' + res.reservationNumber + ' permanently?'"
        confirmLabel="Delete"
        variant="danger"
        (confirmed)="deleteBooking()"
        (cancelled)="confirmDeleteOpen.set(false)"
      />
    }
  `,
})
export class ReservationDetailComponent implements OnInit {
  private readonly route = inject(ActivatedRoute);
  private readonly router = inject(Router);
  private readonly service = inject(ReservationService);

  readonly reservation = signal<Reservation | null>(null);
  readonly loading = signal(false);
  readonly error = signal<string | null>(null);
  readonly success = signal<string | null>(null);
  readonly confirmCancelOpen = signal(false);
  readonly confirmDeleteOpen = signal(false);

  private id = 0;

  ngOnInit(): void {
    this.id = Number(this.route.snapshot.paramMap.get('id'));
    this.load();
  }

  load(): void {
    this.loading.set(true);
    this.error.set(null);
    this.service.getById(this.id).subscribe({
      next: (data) => {
        this.reservation.set(data);
        this.loading.set(false);
      },
      error: (err) => {
        this.error.set(extractErrorMessage(err));
        this.loading.set(false);
      },
    });
  }

  checkIn(): void {
    this.service.checkIn(this.id).subscribe({
      next: (updated) => {
        this.reservation.set(updated);
        this.success.set(`Guest checked in. Room ${updated.roomNumber} is now OCCUPIED.`);
      },
      error: (err) => this.error.set(extractErrorMessage(err)),
    });
  }

  checkOut(): void {
    this.service.checkOut(this.id).subscribe({
      next: (updated) => {
        this.reservation.set(updated);
        this.success.set(
          `Guest checked out. Room ${updated.roomNumber} is now CLEANING and a housekeeping task has been created/updated.`
        );
      },
      error: (err) => this.error.set(extractErrorMessage(err)),
    });
  }

  cancelBooking(): void {
    this.confirmCancelOpen.set(false);
    this.service.cancel(this.id).subscribe({
      next: (updated) => {
        this.reservation.set(updated);
        this.success.set('Reservation cancelled. Dates are now free for new bookings.');
      },
      error: (err) => this.error.set(extractErrorMessage(err)),
    });
  }

  deleteBooking(): void {
    this.confirmDeleteOpen.set(false);
    this.service.delete(this.id).subscribe({
      next: () => this.router.navigate(['/reservations']),
      error: (err) => this.error.set(extractErrorMessage(err)),
    });
  }
}
