import { Component, OnInit, inject, signal } from '@angular/core';
import { CurrencyPipe } from '@angular/common';
import { RouterLink } from '@angular/router';
import { FormBuilder, FormsModule, ReactiveFormsModule, Validators } from '@angular/forms';
import { GuestService } from '../../services/guest.service';
import { ReservationService } from '../../services/reservation.service';
import { Guest, Reservation, extractErrorMessage } from '../../models/hotel.models';
import { AlertBannerComponent } from '../../shared/components/alert-banner.component';
import { ConfirmDialogComponent } from '../../shared/components/confirm-dialog.component';
import { StatusBadgeComponent } from '../../shared/components/status-badge.component';

@Component({
  selector: 'app-guests',
  imports: [CurrencyPipe, RouterLink, FormsModule, ReactiveFormsModule, AlertBannerComponent, ConfirmDialogComponent, StatusBadgeComponent],
  template: `
    <div class="d-flex flex-wrap justify-content-between align-items-center gap-2 mb-4">
      <div>
        <h1 class="h3 fw-bold mb-1">Guest Registration &amp; Directory</h1>
        <p class="text-secondary mb-0">Register guests, search profiles, and inspect booking history.</p>
      </div>
      <button type="button" class="btn btn-primary" (click)="openCreate()">
        <i class="bi bi-person-plus me-1"></i>Register Guest
      </button>
    </div>

    <app-alert-banner
      [loading]="loading()"
      [error]="error()"
      [success]="success()"
      (dismissError)="error.set(null)"
      (dismissSuccess)="success.set(null)"
    />

    <div class="row g-4">
      <div class="col-lg-8">
        <div class="page-card p-3">
          <div class="input-group mb-3">
            <span class="input-group-text bg-white"><i class="bi bi-search"></i></span>
            <input
              type="text"
              class="form-control"
              placeholder="Search by code, name, phone, email, or ID reference..."
              [(ngModel)]="searchTerm"
              (keyup.enter)="load()"
            />
            <button type="button" class="btn btn-outline-secondary" (click)="load()">Search</button>
            @if (searchTerm) {
              <button type="button" class="btn btn-outline-secondary" (click)="clearSearch()">Clear</button>
            }
          </div>

          <div class="table-responsive">
            <table class="table table-hover mb-0">
              <thead>
                <tr>
                  <th>Code</th>
                  <th>Guest</th>
                  <th>Contact</th>
                  <th>Identity</th>
                  <th class="text-end">Actions</th>
                </tr>
              </thead>
              <tbody>
                @for (guest of guests(); track guest.guestId) {
                  <tr>
                    <td class="fw-semibold text-nowrap">{{ guest.guestCode }}</td>
                    <td>{{ guest.fullName }}</td>
                    <td class="small">
                      <div>{{ guest.phone }}</div>
                      <div class="text-secondary">{{ guest.email }}</div>
                    </td>
                    <td class="small">
                      <div>{{ guest.identityType }}</div>
                      <div class="text-secondary">{{ guest.identityReference }}</div>
                    </td>
                    <td class="text-end text-nowrap">
                      <button type="button" class="btn btn-sm btn-outline-secondary me-1" (click)="viewDetails(guest)">
                        Details
                      </button>
                      <button type="button" class="btn btn-sm btn-outline-primary me-1" (click)="openEdit(guest)">
                        Edit
                      </button>
                      <button type="button" class="btn btn-sm btn-outline-danger" (click)="pendingDelete.set(guest)">
                        Delete
                      </button>
                    </td>
                  </tr>
                } @empty {
                  <tr>
                    <td colspan="5" class="text-center text-secondary py-4">No guests found.</td>
                  </tr>
                }
              </tbody>
            </table>
          </div>
        </div>
      </div>

      <div class="col-lg-4">
        @if (showForm()) {
          <div class="page-card p-3 mb-3">
            <h2 class="h5 fw-semibold mb-3">{{ editingId() ? 'Edit Guest Profile' : 'Register New Guest' }}</h2>
            <form [formGroup]="form" (ngSubmit)="save()">
              <div class="mb-2">
                <label class="form-label">Guest Code (auto-generated if blank)</label>
                <input type="text" class="form-control" formControlName="guestCode" placeholder="e.g. GST-100010" />
              </div>

              <div class="mb-2">
                <label class="form-label">Full Name *</label>
                <input type="text" class="form-control" formControlName="fullName" />
                @if (hasError('fullName', 'required') || hasError('fullName', 'minlength')) {
                  <div class="field-error">Full name must be at least 2 characters.</div>
                }
              </div>

              <div class="row g-2 mb-2">
                <div class="col-6">
                  <label class="form-label">Phone *</label>
                  <input type="text" class="form-control" formControlName="phone" placeholder="+91-9876543210" />
                  @if (hasError('phone', 'required') || hasError('phone', 'pattern')) {
                    <div class="field-error">Enter a valid phone (7-25 chars).</div>
                  }
                </div>
                <div class="col-6">
                  <label class="form-label">Email *</label>
                  <input type="email" class="form-control" formControlName="email" />
                  @if (hasError('email', 'required') || hasError('email', 'email')) {
                    <div class="field-error">Enter a valid email address.</div>
                  }
                </div>
              </div>

              <div class="mb-2">
                <label class="form-label">Address *</label>
                <textarea class="form-control" rows="2" formControlName="address"></textarea>
                @if (hasError('address', 'required') || hasError('address', 'minlength')) {
                  <div class="field-error">Address must be at least 4 characters.</div>
                }
              </div>

              <div class="row g-2 mb-3">
                <div class="col-5">
                  <label class="form-label">ID Type *</label>
                  <select class="form-select" formControlName="identityType">
                    <option value="PASSPORT">PASSPORT</option>
                    <option value="AADHAAR">AADHAAR</option>
                    <option value="DRIVING_LICENSE">DRIVING LICENSE</option>
                    <option value="NATIONAL_ID">NATIONAL ID</option>
                  </select>
                </div>
                <div class="col-7">
                  <label class="form-label">ID Reference *</label>
                  <input type="text" class="form-control" formControlName="identityReference" />
                  @if (hasError('identityReference', 'required') || hasError('identityReference', 'minlength')) {
                    <div class="field-error">Minimum 3 characters required.</div>
                  }
                </div>
              </div>

              <div class="d-flex gap-2">
                <button type="submit" class="btn btn-primary" [disabled]="saving()">
                  {{ saving() ? 'Saving...' : (editingId() ? 'Update' : 'Register') }}
                </button>
                <button type="button" class="btn btn-outline-secondary" (click)="showForm.set(false)">Cancel</button>
              </div>
            </form>
          </div>
        }

        @if (selected(); as guest) {
          <div class="page-card p-3">
            <div class="d-flex justify-content-between align-items-start mb-2">
              <h2 class="h5 fw-semibold mb-0">{{ guest.fullName }}</h2>
              <button type="button" class="btn-close" aria-label="Close" (click)="selected.set(null)"></button>
            </div>
            <dl class="row small mb-3">
              <dt class="col-4 text-secondary">Code</dt>
              <dd class="col-8 fw-semibold">{{ guest.guestCode }}</dd>
              <dt class="col-4 text-secondary">Phone</dt>
              <dd class="col-8">{{ guest.phone }}</dd>
              <dt class="col-4 text-secondary">Email</dt>
              <dd class="col-8">{{ guest.email }}</dd>
              <dt class="col-4 text-secondary">Address</dt>
              <dd class="col-8">{{ guest.address }}</dd>
              <dt class="col-4 text-secondary">ID</dt>
              <dd class="col-8">{{ guest.identityType }} — {{ guest.identityReference }}</dd>
            </dl>

            <h3 class="h6 fw-semibold mb-2">Reservations ({{ guestReservations().length }})</h3>
            @if (guestReservations().length === 0) {
              <p class="small text-secondary mb-0">No reservations for this guest yet.</p>
            } @else {
              <ul class="list-group list-group-flush small">
                @for (res of guestReservations(); track res.reservationId) {
                  <li class="list-group-item px-0 d-flex justify-content-between align-items-center">
                    <div>
                      <a [routerLink]="['/reservations', res.reservationId]" class="fw-semibold text-decoration-none">
                        {{ res.reservationNumber }}
                      </a>
                      <div class="text-secondary">Room {{ res.roomNumber }} · {{ res.checkInDate }} → {{ res.checkOutDate }}</div>
                    </div>
                    <div class="text-end">
                      <app-status-badge [value]="res.bookingStatus" />
                      <div class="text-secondary mt-1">{{ res.totalAmount | currency: 'INR' : 'symbol' : '1.0-2' }}</div>
                    </div>
                  </li>
                }
              </ul>
            }
          </div>
        }
      </div>
    </div>

    <app-confirm-dialog
      [open]="pendingDelete() !== null"
      title="Delete Guest"
      [message]="'Delete guest ' + (pendingDelete()?.fullName ?? '') + '? Guests with existing reservations cannot be deleted.'"
      confirmLabel="Delete"
      variant="danger"
      (confirmed)="executeDelete()"
      (cancelled)="pendingDelete.set(null)"
    />
  `,
})
export class GuestsComponent implements OnInit {
  private readonly fb = inject(FormBuilder);
  private readonly guestService = inject(GuestService);
  private readonly reservationService = inject(ReservationService);

  readonly guests = signal<Guest[]>([]);
  readonly selected = signal<Guest | null>(null);
  readonly guestReservations = signal<Reservation[]>([]);
  readonly pendingDelete = signal<Guest | null>(null);
  readonly showForm = signal(false);
  readonly editingId = signal<number | null>(null);
  readonly loading = signal(false);
  readonly saving = signal(false);
  readonly error = signal<string | null>(null);
  readonly success = signal<string | null>(null);

  searchTerm = '';

  readonly form = this.fb.nonNullable.group({
    guestCode: ['', [Validators.maxLength(30)]],
    fullName: ['', [Validators.required, Validators.minLength(2), Validators.maxLength(120)]],
    phone: ['', [Validators.required, Validators.pattern(/^[0-9+\-\s()]{7,25}$/)]],
    email: ['', [Validators.required, Validators.email, Validators.maxLength(120)]],
    address: ['', [Validators.required, Validators.minLength(4), Validators.maxLength(255)]],
    identityType: ['PASSPORT', [Validators.required]],
    identityReference: ['', [Validators.required, Validators.minLength(3), Validators.maxLength(60)]],
  });

  ngOnInit(): void {
    this.load();
  }

  load(): void {
    this.loading.set(true);
    this.error.set(null);
    this.guestService.getAll(this.searchTerm).subscribe({
      next: (data) => {
        this.guests.set(data);
        this.loading.set(false);
      },
      error: (err) => {
        this.error.set(extractErrorMessage(err));
        this.loading.set(false);
      },
    });
  }

  clearSearch(): void {
    this.searchTerm = '';
    this.load();
  }

  openCreate(): void {
    this.editingId.set(null);
    this.form.reset({
      guestCode: '',
      fullName: '',
      phone: '',
      email: '',
      address: '',
      identityType: 'PASSPORT',
      identityReference: '',
    });
    this.showForm.set(true);
  }

  openEdit(guest: Guest): void {
    this.editingId.set(guest.guestId ?? null);
    this.form.reset({
      guestCode: guest.guestCode ?? '',
      fullName: guest.fullName,
      phone: guest.phone,
      email: guest.email,
      address: guest.address,
      identityType: guest.identityType,
      identityReference: guest.identityReference,
    });
    this.showForm.set(true);
  }

  viewDetails(guest: Guest): void {
    this.selected.set(guest);
    if (!guest.guestId) return;
    this.reservationService.getAll({ guestId: guest.guestId }).subscribe({
      next: (res) => this.guestReservations.set(res),
      error: () => this.guestReservations.set([]),
    });
  }

  save(): void {
    if (this.form.invalid) {
      this.form.markAllAsTouched();
      return;
    }
    this.saving.set(true);
    this.error.set(null);
    const val = this.form.getRawValue();
    const payload: Guest = {
      guestCode: val.guestCode.trim() || null,
      fullName: val.fullName.trim(),
      phone: val.phone.trim(),
      email: val.email.trim(),
      address: val.address.trim(),
      identityType: val.identityType,
      identityReference: val.identityReference.trim(),
    };
    const id = this.editingId();
    const request$ = id ? this.guestService.update(id, payload) : this.guestService.create(payload);
    request$.subscribe({
      next: (saved) => {
        this.saving.set(false);
        this.showForm.set(false);
        this.viewDetails(saved);
        this.success.set(id ? 'Guest profile updated.' : 'Guest registered successfully.');
        this.load();
      },
      error: (err) => {
        this.saving.set(false);
        this.error.set(extractErrorMessage(err));
      },
    });
  }

  executeDelete(): void {
    const target = this.pendingDelete();
    this.pendingDelete.set(null);
    if (!target?.guestId) return;
    this.guestService.delete(target.guestId).subscribe({
      next: () => {
        this.success.set(`Deleted guest "${target.fullName}".`);
        if (this.selected()?.guestId === target.guestId) {
          this.selected.set(null);
        }
        this.load();
      },
      error: (err) => this.error.set(extractErrorMessage(err)),
    });
  }

  hasError(controlName: keyof typeof this.form.controls, errorKey: string): boolean {
    const ctrl = this.form.controls[controlName];
    return ctrl.touched && ctrl.hasError(errorKey);
  }
}
