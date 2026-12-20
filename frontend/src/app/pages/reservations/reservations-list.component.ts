import { Component, OnInit, inject, signal } from '@angular/core';
import { CurrencyPipe } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { RouterLink } from '@angular/router';
import { ReservationService } from '../../services/reservation.service';
import { BookingStatus, Reservation, extractErrorMessage } from '../../models/hotel.models';
import { AlertBannerComponent } from '../../shared/components/alert-banner.component';
import { ConfirmDialogComponent } from '../../shared/components/confirm-dialog.component';
import { StatusBadgeComponent } from '../../shared/components/status-badge.component';

@Component({
  selector: 'app-reservations-list',
  imports: [CurrencyPipe, FormsModule, RouterLink, AlertBannerComponent, ConfirmDialogComponent, StatusBadgeComponent],
  template: `
    <div class="d-flex flex-wrap justify-content-between align-items-center gap-2 mb-4">
      <div>
        <h1 class="h3 fw-bold mb-1">Reservations</h1>
        <p class="text-secondary mb-0">Manage bookings, date modifications, check-ins, check-outs, and cancellations.</p>
      </div>
      <a routerLink="/reservations/new" class="btn btn-primary">
        <i class="bi bi-calendar-plus me-1"></i>New Reservation
      </a>
    </div>

    <app-alert-banner
      [loading]="loading()"
      [error]="error()"
      [success]="success()"
      (dismissError)="error.set(null)"
      (dismissSuccess)="success.set(null)"
    />

    <div class="page-card p-3">
      <div class="row g-2 mb-3">
        <div class="col-md-6">
          <input
            type="text"
            class="form-control"
            placeholder="Search by reservation #, guest name/code, or room #..."
            [(ngModel)]="searchTerm"
            (keyup.enter)="load()"
          />
        </div>
        <div class="col-md-4">
          <select class="form-select" [(ngModel)]="filterStatus" (change)="load()">
            <option value="">All Booking Statuses</option>
            @for (st of statuses; track st) {
              <option [value]="st">{{ st.replaceAll('_', ' ') }}</option>
            }
          </select>
        </div>
        <div class="col-md-2 d-grid">
          <button type="button" class="btn btn-outline-secondary" (click)="load()">Search</button>
        </div>
      </div>

      <div class="table-responsive">
        <table class="table table-hover mb-0">
          <thead>
            <tr>
              <th>Reservation #</th>
              <th>Guest</th>
              <th>Room</th>
              <th>Check-In</th>
              <th>Check-Out</th>
              <th>Guests</th>
              <th>Amount</th>
              <th>Status</th>
              <th class="text-end">Actions</th>
            </tr>
          </thead>
          <tbody>
            @for (res of reservations(); track res.reservationId) {
              <tr>
                <td>
                  <a [routerLink]="['/reservations', res.reservationId]" class="fw-semibold text-decoration-none">
                    {{ res.reservationNumber }}
                  </a>
                </td>
                <td>
                  <div>{{ res.guestName }}</div>
                  <div class="small text-secondary">{{ res.guestCode }}</div>
                </td>
                <td>
                  <div class="fw-semibold">{{ res.roomNumber }}</div>
                  <div class="small text-secondary">{{ res.roomTypeName }}</div>
                </td>
                <td>{{ res.checkInDate }}</td>
                <td>{{ res.checkOutDate }}</td>
                <td>{{ res.guestCount }}</td>
                <td>{{ res.totalAmount | currency: 'INR' : 'symbol' : '1.0-2' }}</td>
                <td><app-status-badge [value]="res.bookingStatus" /></td>
                <td class="text-end text-nowrap">
                  <a [routerLink]="['/reservations', res.reservationId]" class="btn btn-sm btn-outline-secondary me-1">
                    View
                  </a>
                  @if (res.bookingStatus === 'CONFIRMED') {
                    <button type="button" class="btn btn-sm btn-success me-1" (click)="checkIn(res)">Check In</button>
                    <a [routerLink]="['/reservations', res.reservationId, 'edit']" class="btn btn-sm btn-outline-primary me-1">
                      Edit
                    </a>
                    <button type="button" class="btn btn-sm btn-outline-warning me-1" (click)="pendingCancel.set(res)">
                      Cancel
                    </button>
                  }
                  @if (res.bookingStatus === 'CHECKED_IN') {
                    <button type="button" class="btn btn-sm btn-primary me-1" (click)="checkOut(res)">Check Out</button>
                    <a [routerLink]="['/reservations', res.reservationId, 'edit']" class="btn btn-sm btn-outline-primary me-1">
                      Edit
                    </a>
                  }
                  @if (res.bookingStatus === 'CONFIRMED' || res.bookingStatus === 'CANCELLED') {
                    <button type="button" class="btn btn-sm btn-outline-danger" (click)="pendingDelete.set(res)">
                      Delete
                    </button>
                  }
                </td>
              </tr>
            } @empty {
              <tr>
                <td colspan="9" class="text-center text-secondary py-4">No reservations found.</td>
              </tr>
            }
          </tbody>
        </table>
      </div>
    </div>

    <app-confirm-dialog
      [open]="pendingCancel() !== null"
      title="Cancel Reservation"
      [message]="'Cancel reservation ' + (pendingCancel()?.reservationNumber ?? '') + '? This will free the room for new bookings.'"
      confirmLabel="Cancel Booking"
      variant="warning"
      (confirmed)="executeCancel()"
      (cancelled)="pendingCancel.set(null)"
    />

    <app-confirm-dialog
      [open]="pendingDelete() !== null"
      title="Delete Reservation"
      [message]="'Permanently delete reservation ' + (pendingDelete()?.reservationNumber ?? '') + '?'"
      confirmLabel="Delete"
      variant="danger"
      (confirmed)="executeDelete()"
      (cancelled)="pendingDelete.set(null)"
    />
  `,
})
export class ReservationsListComponent implements OnInit {
  private readonly service = inject(ReservationService);

  readonly statuses: BookingStatus[] = ['CONFIRMED', 'CHECKED_IN', 'CHECKED_OUT', 'CANCELLED'];
  readonly reservations = signal<Reservation[]>([]);
  readonly pendingCancel = signal<Reservation | null>(null);
  readonly pendingDelete = signal<Reservation | null>(null);
  readonly loading = signal(false);
  readonly error = signal<string | null>(null);
  readonly success = signal<string | null>(null);

  searchTerm = '';
  filterStatus: BookingStatus | '' = '';

  ngOnInit(): void {
    this.load();
  }

  load(): void {
    this.loading.set(true);
    this.error.set(null);
    this.service.getAll({ search: this.searchTerm, status: this.filterStatus }).subscribe({
      next: (data) => {
        this.reservations.set(data);
        this.loading.set(false);
      },
      error: (err) => {
        this.error.set(extractErrorMessage(err));
        this.loading.set(false);
      },
    });
  }

  checkIn(res: Reservation): void {
    if (!res.reservationId) return;
    this.service.checkIn(res.reservationId).subscribe({
      next: () => {
        this.success.set(`Checked in ${res.reservationNumber}. Room ${res.roomNumber} is now OCCUPIED.`);
        this.load();
      },
      error: (err) => this.error.set(extractErrorMessage(err)),
    });
  }

  checkOut(res: Reservation): void {
    if (!res.reservationId) return;
    this.service.checkOut(res.reservationId).subscribe({
      next: () => {
        this.success.set(
          `Checked out ${res.reservationNumber}. Room ${res.roomNumber} set to CLEANING and housekeeping task created/updated.`
        );
        this.load();
      },
      error: (err) => this.error.set(extractErrorMessage(err)),
    });
  }

  executeCancel(): void {
    const target = this.pendingCancel();
    this.pendingCancel.set(null);
    if (!target?.reservationId) return;
    this.service.cancel(target.reservationId).subscribe({
      next: () => {
        this.success.set(`Cancelled reservation ${target.reservationNumber}.`);
        this.load();
      },
      error: (err) => this.error.set(extractErrorMessage(err)),
    });
  }

  executeDelete(): void {
    const target = this.pendingDelete();
    this.pendingDelete.set(null);
    if (!target?.reservationId) return;
    this.service.delete(target.reservationId).subscribe({
      next: () => {
        this.success.set(`Deleted reservation ${target.reservationNumber}.`);
        this.load();
      },
      error: (err) => this.error.set(extractErrorMessage(err)),
    });
  }
}
