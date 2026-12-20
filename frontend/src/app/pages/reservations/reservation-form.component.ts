import { Component, OnInit, inject, signal } from '@angular/core';
import { CurrencyPipe } from '@angular/common';
import {
  AbstractControl,
  FormBuilder,
  FormsModule,
  ReactiveFormsModule,
  ValidationErrors,
  Validators,
} from '@angular/forms';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import { GuestService } from '../../services/guest.service';
import { RoomService } from '../../services/room.service';
import { RoomTypeService } from '../../services/room-type.service';
import { ReservationService } from '../../services/reservation.service';
import { Guest, Reservation, Room, RoomType, extractErrorMessage } from '../../models/hotel.models';
import { AlertBannerComponent } from '../../shared/components/alert-banner.component';
import { StatusBadgeComponent } from '../../shared/components/status-badge.component';

function dateRangeValidator(group: AbstractControl): ValidationErrors | null {
  const from = group.get('checkInDate')?.value;
  const to = group.get('checkOutDate')?.value;
  if (!from || !to) {
    return null;
  }
  return to > from ? null : { invalidDateRange: true };
}

@Component({
  selector: 'app-reservation-form',
  imports: [CurrencyPipe, FormsModule, ReactiveFormsModule, RouterLink, AlertBannerComponent, StatusBadgeComponent],
  template: `
    <div class="d-flex flex-wrap justify-content-between align-items-center gap-2 mb-4">
      <div>
        <h1 class="h3 fw-bold mb-1">{{ editingId() ? 'Modify Reservation' : 'New Reservation' }}</h1>
        <p class="text-secondary mb-0">
          Select dates and check live availability before confirming a room booking.
        </p>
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

    <div class="row g-4">
      <div class="col-lg-7">
        <div class="page-card p-4">
          <form [formGroup]="form" (ngSubmit)="submit()">
            <div class="row g-3 mb-3">
              <div class="col-md-6">
                <label class="form-label">Guest *</label>
                <select class="form-select" formControlName="guestId">
                  <option [ngValue]="0" disabled>Select a registered guest</option>
                  @for (g of guests(); track g.guestId) {
                    <option [ngValue]="g.guestId">{{ g.fullName }} ({{ g.guestCode }})</option>
                  }
                </select>
                @if (hasError('guestId', 'min')) {
                  <div class="field-error">Please select a guest.</div>
                }
              </div>
              <div class="col-md-6">
                <label class="form-label">Reservation # (optional)</label>
                <input
                  type="text"
                  class="form-control"
                  formControlName="reservationNumber"
                  placeholder="Auto-generated if left blank"
                />
              </div>
            </div>

            <div class="row g-3 mb-3">
              <div class="col-md-4">
                <label class="form-label">Check-In Date *</label>
                <input type="date" class="form-control" formControlName="checkInDate" />
                @if (hasError('checkInDate', 'required')) {
                  <div class="field-error">Check-in date is required.</div>
                }
              </div>
              <div class="col-md-4">
                <label class="form-label">Check-Out Date *</label>
                <input type="date" class="form-control" formControlName="checkOutDate" />
                @if (hasError('checkOutDate', 'required')) {
                  <div class="field-error">Check-out date is required.</div>
                }
              </div>
              <div class="col-md-4">
                <label class="form-label">Guest Count *</label>
                <input type="number" min="1" class="form-control" formControlName="guestCount" />
                @if (hasError('guestCount', 'required') || hasError('guestCount', 'min')) {
                  <div class="field-error">Must be at least 1 guest.</div>
                }
              </div>
            </div>

            @if (form.hasError('invalidDateRange') && (form.controls.checkOutDate.touched || form.controls.checkInDate.touched)) {
              <div class="alert alert-warning py-2 small">
                Check-out date must be after check-in date.
              </div>
            }

            <div class="border rounded p-3 bg-light mb-3">
              <div class="row g-2 align-items-end">
                <div class="col-md-7">
                  <label class="form-label small fw-semibold mb-1">Filter Availability by Room Type</label>
                  <select class="form-select" [(ngModel)]="filterRoomTypeId" [ngModelOptions]="{ standalone: true }">
                    <option value="">All Room Types</option>
                    @for (rt of roomTypes(); track rt.roomTypeId) {
                      <option [value]="rt.roomTypeId">{{ rt.typeName }}</option>
                    }
                  </select>
                </div>
                <div class="col-md-5 d-grid">
                  <button
                    type="button"
                    class="btn btn-outline-primary"
                    (click)="checkAvailability()"
                    [disabled]="checkingAvailability()"
                  >
                    <i class="bi bi-search me-1"></i>
                    {{ checkingAvailability() ? 'Checking...' : 'Check Availability' }}
                  </button>
                </div>
              </div>
              <div class="form-text mt-2">
                Uses <code>GET /api/rooms/availability</code> to exclude rooms with overlapping CONFIRMED or CHECKED_IN reservations.
              </div>
            </div>

            <div class="mb-3">
              <div class="d-flex justify-content-between align-items-center mb-1">
                <label class="form-label mb-0">Room *</label>
                <div class="form-check form-switch mb-0 small">
                  <input
                    class="form-check-input"
                    type="checkbox"
                    id="showAllRoomsToggle"
                    [(ngModel)]="showAllRooms"
                    [ngModelOptions]="{ standalone: true }"
                  />
                  <label class="form-check-label text-secondary" for="showAllRoomsToggle">
                    Show all rooms (to test overlap rejection)
                  </label>
                </div>
              </div>
              <select class="form-select" formControlName="roomId">
                <option [ngValue]="0" disabled>Select a room</option>
                @for (room of roomOptions(); track room.roomId) {
                  <option [ngValue]="room.roomId">
                    Room {{ room.roomNumber }} — {{ room.roomTypeName }} (Floor {{ room.floor }}, Max {{ room.maxOccupancy }}, INR {{ room.baseRate }}/night) [{{ room.roomStatus }}]
                  </option>
                }
              </select>
              @if (hasError('roomId', 'min')) {
                <div class="field-error">Please select a room.</div>
              }
            </div>

            @if (selectedRoom(); as sr) {
              @if (form.controls.guestCount.value > (sr.maxOccupancy ?? 99)) {
                <div class="alert alert-danger py-2 small">
                  Guest count ({{ form.controls.guestCount.value }}) exceeds max occupancy ({{ sr.maxOccupancy }}) for Room {{ sr.roomNumber }}.
                </div>
              }
            }

            <div class="d-flex gap-2 mt-4">
              <button type="submit" class="btn btn-primary" [disabled]="saving()">
                {{ saving() ? 'Saving...' : (editingId() ? 'Save Changes' : 'Confirm Reservation') }}
              </button>
              <a routerLink="/reservations" class="btn btn-outline-secondary">Cancel</a>
            </div>
          </form>
        </div>
      </div>

      <div class="col-lg-5">
        <div class="page-card p-3 mb-3">
          <h2 class="h5 fw-semibold mb-3">Booking Summary</h2>
          <dl class="row small mb-0">
            <dt class="col-5 text-secondary">Selected Room</dt>
            <dd class="col-7 fw-semibold">
              @if (selectedRoom(); as sr) {
                Room {{ sr.roomNumber }} ({{ sr.roomTypeName }})
              } @else {
                —
              }
            </dd>
            <dt class="col-5 text-secondary">Nights</dt>
            <dd class="col-7">{{ nights() }}</dd>
            <dt class="col-5 text-secondary">Nightly Rate</dt>
            <dd class="col-7">
              @if (selectedRoom()?.baseRate; as rate) {
                {{ rate | currency: 'INR' : 'symbol' : '1.2-2' }}
              } @else {
                —
              }
            </dd>
            <dt class="col-5 text-secondary">Estimated Total</dt>
            <dd class="col-7 h5 text-primary fw-bold mb-0">
              {{ estimatedTotal() | currency: 'INR' : 'symbol' : '1.2-2' }}
            </dd>
          </dl>
        </div>

        <div class="page-card p-3">
          <h2 class="h6 fw-semibold mb-2">
            Available Rooms for Selected Dates
            @if (availabilityChecked()) {
              <span class="badge bg-success-subtle text-success-emphasis ms-1">{{ availableRooms().length }}</span>
            }
          </h2>
          @if (!availabilityChecked()) {
            <p class="small text-secondary mb-0">
              Click <strong>Check Availability</strong> to load rooms free for the chosen check-in and check-out dates.
            </p>
          } @else if (availableRooms().length === 0) {
            <p class="small text-danger mb-0">No rooms are available for the selected date range.</p>
          } @else {
            <div class="list-group list-group-flush">
              @for (room of availableRooms(); track room.roomId) {
                <button
                  type="button"
                  class="list-group-item list-group-item-action px-2 d-flex justify-content-between align-items-center"
                  [class.active]="form.controls.roomId.value === room.roomId"
                  (click)="form.controls.roomId.setValue(room.roomId ?? 0)"
                >
                  <div class="text-start">
                    <div class="fw-semibold">Room {{ room.roomNumber }} · {{ room.roomTypeName }}</div>
                    <div class="small opacity-75">Floor {{ room.floor }} · Max {{ room.maxOccupancy }} · INR {{ room.baseRate }}/night</div>
                  </div>
                  <app-status-badge [value]="room.roomStatus" />
                </button>
              }
            </div>
          }
        </div>
      </div>
    </div>
  `,
})
export class ReservationFormComponent implements OnInit {
  private readonly fb = inject(FormBuilder);
  private readonly route = inject(ActivatedRoute);
  private readonly router = inject(Router);
  private readonly guestService = inject(GuestService);
  private readonly roomService = inject(RoomService);
  private readonly roomTypeService = inject(RoomTypeService);
  private readonly reservationService = inject(ReservationService);

  readonly guests = signal<Guest[]>([]);
  readonly roomTypes = signal<RoomType[]>([]);
  readonly allRooms = signal<Room[]>([]);
  readonly availableRooms = signal<Room[]>([]);
  readonly availabilityChecked = signal(false);
  readonly checkingAvailability = signal(false);
  readonly editingId = signal<number | null>(null);
  readonly loading = signal(false);
  readonly saving = signal(false);
  readonly error = signal<string | null>(null);
  readonly success = signal<string | null>(null);

  filterRoomTypeId = '';
  showAllRooms = false;

  readonly form = this.fb.nonNullable.group(
    {
      reservationNumber: ['', [Validators.maxLength(30)]],
      guestId: [0, [Validators.required, Validators.min(1)]],
      roomId: [0, [Validators.required, Validators.min(1)]],
      checkInDate: [this.offsetDate(0), [Validators.required]],
      checkOutDate: [this.offsetDate(2), [Validators.required]],
      guestCount: [1, [Validators.required, Validators.min(1)]],
    },
    { validators: [dateRangeValidator] }
  );

  ngOnInit(): void {
    this.guestService.getAll().subscribe({ next: (data) => this.guests.set(data) });
    this.roomTypeService.getAll().subscribe({ next: (data) => this.roomTypes.set(data) });
    this.roomService.getAll().subscribe({ next: (data) => this.allRooms.set(data) });

    const idParam = this.route.snapshot.paramMap.get('id');
    if (idParam) {
      const id = Number(idParam);
      this.editingId.set(id);
      this.loading.set(true);
      this.reservationService.getById(id).subscribe({
        next: (res) => {
          this.form.patchValue({
            reservationNumber: res.reservationNumber ?? '',
            guestId: res.guestId,
            roomId: res.roomId,
            checkInDate: res.checkInDate,
            checkOutDate: res.checkOutDate,
            guestCount: res.guestCount,
          });
          this.loading.set(false);
          this.checkAvailability();
        },
        error: (err) => {
          this.error.set(extractErrorMessage(err));
          this.loading.set(false);
        },
      });
    } else {
      this.checkAvailability();
    }
  }

  roomOptions(): Room[] {
    if (this.showAllRooms) {
      return this.allRooms();
    }
    return this.availabilityChecked() ? this.availableRooms() : this.allRooms();
  }

  selectedRoom(): Room | undefined {
    const id = Number(this.form.controls.roomId.value);
    return this.allRooms().find((r) => r.roomId === id) ?? this.availableRooms().find((r) => r.roomId === id);
  }

  nights(): number {
    const from = this.form.controls.checkInDate.value;
    const to = this.form.controls.checkOutDate.value;
    if (!from || !to || to <= from) {
      return 0;
    }
    const ms = new Date(to).getTime() - new Date(from).getTime();
    return Math.round(ms / (1000 * 60 * 60 * 24));
  }

  estimatedTotal(): number {
    const rate = this.selectedRoom()?.baseRate ?? 0;
    return rate * this.nights();
  }

  checkAvailability(): void {
    const from = this.form.controls.checkInDate.value;
    const to = this.form.controls.checkOutDate.value;
    if (!from || !to || to <= from) {
      this.error.set('Please select a valid check-in and check-out date range first.');
      return;
    }
    this.checkingAvailability.set(true);
    this.error.set(null);
    this.roomService
      .checkAvailability(
        from,
        to,
        this.filterRoomTypeId ? Number(this.filterRoomTypeId) : null,
        this.editingId()
      )
      .subscribe({
        next: (rooms) => {
          this.availableRooms.set(rooms);
          this.availabilityChecked.set(true);
          this.checkingAvailability.set(false);
        },
        error: (err) => {
          this.error.set(extractErrorMessage(err));
          this.checkingAvailability.set(false);
        },
      });
  }

  submit(): void {
    if (this.form.invalid) {
      this.form.markAllAsTouched();
      return;
    }
    const val = this.form.getRawValue();
    const payload: Reservation = {
      reservationNumber: val.reservationNumber.trim() || null,
      guestId: Number(val.guestId),
      roomId: Number(val.roomId),
      checkInDate: val.checkInDate,
      checkOutDate: val.checkOutDate,
      guestCount: Number(val.guestCount),
    };
    this.saving.set(true);
    this.error.set(null);
    const id = this.editingId();
    const request$ = id
      ? this.reservationService.update(id, payload)
      : this.reservationService.create(payload);

    request$.subscribe({
      next: (saved) => {
        this.saving.set(false);
        this.router.navigate(['/reservations', saved.reservationId]);
      },
      error: (err) => {
        this.saving.set(false);
        this.error.set(extractErrorMessage(err));
      },
    });
  }

  hasError(controlName: keyof typeof this.form.controls, errorKey: string): boolean {
    const ctrl = this.form.controls[controlName];
    return ctrl.touched && ctrl.hasError(errorKey);
  }

  private offsetDate(days: number): string {
    const d = new Date();
    d.setDate(d.getDate() + days);
    return d.toISOString().slice(0, 10);
  }
}
