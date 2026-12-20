import { Component, OnInit, inject, signal } from '@angular/core';
import { CurrencyPipe } from '@angular/common';
import { FormBuilder, FormsModule, ReactiveFormsModule, Validators } from '@angular/forms';
import { RoomService } from '../../services/room.service';
import { RoomTypeService } from '../../services/room-type.service';
import { Room, RoomStatus, RoomType, extractErrorMessage } from '../../models/hotel.models';
import { AlertBannerComponent } from '../../shared/components/alert-banner.component';
import { ConfirmDialogComponent } from '../../shared/components/confirm-dialog.component';
import { StatusBadgeComponent } from '../../shared/components/status-badge.component';

@Component({
  selector: 'app-rooms',
  imports: [CurrencyPipe, FormsModule, ReactiveFormsModule, AlertBannerComponent, ConfirmDialogComponent, StatusBadgeComponent],
  template: `
    <div class="d-flex flex-wrap justify-content-between align-items-center gap-2 mb-4">
      <div>
        <h1 class="h3 fw-bold mb-1">Room Inventory</h1>
        <p class="text-secondary mb-0">Track room numbers, floors, categories, operational status, and active state.</p>
      </div>
      <button type="button" class="btn btn-primary" (click)="openCreate()">
        <i class="bi bi-plus-lg me-1"></i>Add Room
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
          <div class="row g-2 mb-3">
            <div class="col-md-4">
              <input
                type="text"
                class="form-control"
                placeholder="Search room #, floor, type..."
                [(ngModel)]="searchTerm"
                (keyup.enter)="load()"
              />
            </div>
            <div class="col-md-3">
              <select class="form-select" [(ngModel)]="filterStatus" (change)="load()">
                <option value="">All Statuses</option>
                @for (st of statuses; track st) {
                  <option [value]="st">{{ st.replaceAll('_', ' ') }}</option>
                }
              </select>
            </div>
            <div class="col-md-3">
              <select class="form-select" [(ngModel)]="filterTypeId" (change)="load()">
                <option value="">All Room Types</option>
                @for (rt of roomTypes(); track rt.roomTypeId) {
                  <option [value]="rt.roomTypeId">{{ rt.typeName }}</option>
                }
              </select>
            </div>
            <div class="col-md-2 d-grid">
              <button type="button" class="btn btn-outline-secondary" (click)="load()">Filter</button>
            </div>
          </div>

          <div class="table-responsive">
            <table class="table table-hover mb-0">
              <thead>
                <tr>
                  <th>Room #</th>
                  <th>Floor</th>
                  <th>Type</th>
                  <th>Rate</th>
                  <th>Status</th>
                  <th>Active</th>
                  <th class="text-end">Actions</th>
                </tr>
              </thead>
              <tbody>
                @for (room of rooms(); track room.roomId) {
                  <tr>
                    <td class="fw-semibold">{{ room.roomNumber }}</td>
                    <td>{{ room.floor }}</td>
                    <td>{{ room.roomTypeName }}</td>
                    <td>{{ room.baseRate | currency: 'INR' : 'symbol' : '1.0-2' }}</td>
                    <td><app-status-badge [value]="room.roomStatus" /></td>
                    <td><app-status-badge [value]="room.active" /></td>
                    <td class="text-end text-nowrap">
                      <button type="button" class="btn btn-sm btn-outline-secondary me-1" (click)="selected.set(room)">Details</button>
                      <button type="button" class="btn btn-sm btn-outline-primary me-1" (click)="openEdit(room)">Edit</button>
                      <button type="button" class="btn btn-sm btn-outline-warning me-1" (click)="toggleActive(room)">
                        {{ room.active ? 'Deactivate' : 'Activate' }}
                      </button>
                      <button type="button" class="btn btn-sm btn-outline-danger" (click)="pendingDelete.set(room)">Delete</button>
                    </td>
                  </tr>
                } @empty {
                  <tr>
                    <td colspan="7" class="text-center text-secondary py-4">No rooms match the current filters.</td>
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
            <h2 class="h5 fw-semibold mb-3">{{ editingId() ? 'Edit Room' : 'Add Room' }}</h2>
            <form [formGroup]="form" (ngSubmit)="save()">
              <div class="row g-2 mb-3">
                <div class="col-6">
                  <label class="form-label">Room Number *</label>
                  <input type="text" class="form-control" formControlName="roomNumber" placeholder="e.g. 204" />
                  @if (hasError('roomNumber', 'required')) {
                    <div class="field-error">Required.</div>
                  }
                </div>
                <div class="col-6">
                  <label class="form-label">Floor *</label>
                  <input type="number" class="form-control" formControlName="floor" />
                  @if (hasError('floor', 'required') || hasError('floor', 'min')) {
                    <div class="field-error">Floor must be 0 or higher.</div>
                  }
                </div>
              </div>

              <div class="mb-3">
                <label class="form-label">Room Type *</label>
                <select class="form-select" formControlName="roomTypeId">
                  <option [ngValue]="0" disabled>Select room type</option>
                  @for (rt of roomTypes(); track rt.roomTypeId) {
                    <option [ngValue]="rt.roomTypeId">{{ rt.typeName }} (max {{ rt.maxOccupancy }})</option>
                  }
                </select>
                @if (hasError('roomTypeId', 'min')) {
                  <div class="field-error">Please select a room type.</div>
                }
              </div>

              <div class="mb-3">
                <label class="form-label">Room Status *</label>
                <select class="form-select" formControlName="roomStatus">
                  @for (st of statuses; track st) {
                    <option [value]="st">{{ st.replaceAll('_', ' ') }}</option>
                  }
                </select>
              </div>

              <div class="form-check form-switch mb-3">
                <input class="form-check-input" type="checkbox" id="roomActiveSwitch" formControlName="active" />
                <label class="form-check-label" for="roomActiveSwitch">Room is active for bookings</label>
              </div>

              <div class="d-flex gap-2">
                <button type="submit" class="btn btn-primary" [disabled]="saving()">
                  {{ saving() ? 'Saving...' : (editingId() ? 'Update' : 'Create') }}
                </button>
                <button type="button" class="btn btn-outline-secondary" (click)="showForm.set(false)">Cancel</button>
              </div>
            </form>
          </div>
        }

        @if (selected(); as room) {
          <div class="page-card p-3">
            <div class="d-flex justify-content-between align-items-start mb-2">
              <h2 class="h5 fw-semibold mb-0">Room {{ room.roomNumber }} Details</h2>
              <button type="button" class="btn-close" aria-label="Close" (click)="selected.set(null)"></button>
            </div>
            <dl class="row mb-0 small">
              <dt class="col-5 text-secondary">Room ID</dt>
              <dd class="col-7">#{{ room.roomId }}</dd>
              <dt class="col-5 text-secondary">Floor</dt>
              <dd class="col-7">{{ room.floor }}</dd>
              <dt class="col-5 text-secondary">Type</dt>
              <dd class="col-7">{{ room.roomTypeName }}</dd>
              <dt class="col-5 text-secondary">Base Rate</dt>
              <dd class="col-7">{{ room.baseRate | currency: 'INR' : 'symbol' : '1.2-2' }}</dd>
              <dt class="col-5 text-secondary">Max Occupancy</dt>
              <dd class="col-7">{{ room.maxOccupancy }} guests</dd>
              <dt class="col-5 text-secondary">Status</dt>
              <dd class="col-7"><app-status-badge [value]="room.roomStatus" /></dd>
              <dt class="col-5 text-secondary">Active</dt>
              <dd class="col-7"><app-status-badge [value]="room.active" /></dd>
            </dl>
          </div>
        }
      </div>
    </div>

    <app-confirm-dialog
      [open]="pendingDelete() !== null"
      title="Delete Room"
      [message]="'Delete room ' + (pendingDelete()?.roomNumber ?? '') + '? Rooms with reservations or tasks cannot be deleted.'"
      confirmLabel="Delete"
      variant="danger"
      (confirmed)="executeDelete()"
      (cancelled)="pendingDelete.set(null)"
    />
  `,
})
export class RoomsComponent implements OnInit {
  private readonly fb = inject(FormBuilder);
  private readonly roomService = inject(RoomService);
  private readonly roomTypeService = inject(RoomTypeService);

  readonly statuses: RoomStatus[] = ['READY', 'OCCUPIED', 'CLEANING', 'OUT_OF_SERVICE'];
  readonly rooms = signal<Room[]>([]);
  readonly roomTypes = signal<RoomType[]>([]);
  readonly selected = signal<Room | null>(null);
  readonly pendingDelete = signal<Room | null>(null);
  readonly showForm = signal(false);
  readonly editingId = signal<number | null>(null);
  readonly loading = signal(false);
  readonly saving = signal(false);
  readonly error = signal<string | null>(null);
  readonly success = signal<string | null>(null);

  searchTerm = '';
  filterStatus: RoomStatus | '' = '';
  filterTypeId = '';

  readonly form = this.fb.nonNullable.group({
    roomNumber: ['', [Validators.required, Validators.maxLength(20)]],
    floor: [1, [Validators.required, Validators.min(0)]],
    roomTypeId: [0, [Validators.required, Validators.min(1)]],
    roomStatus: ['READY' as RoomStatus, [Validators.required]],
    active: [true],
  });

  ngOnInit(): void {
    this.roomTypeService.getAll().subscribe({
      next: (types) => this.roomTypes.set(types),
      error: (err) => this.error.set(extractErrorMessage(err)),
    });
    this.load();
  }

  load(): void {
    this.loading.set(true);
    this.error.set(null);
    this.roomService
      .getAll({
        search: this.searchTerm,
        status: this.filterStatus,
        roomTypeId: this.filterTypeId ? Number(this.filterTypeId) : null,
      })
      .subscribe({
        next: (data) => {
          this.rooms.set(data);
          this.loading.set(false);
        },
        error: (err) => {
          this.error.set(extractErrorMessage(err));
          this.loading.set(false);
        },
      });
  }

  openCreate(): void {
    const firstTypeId = this.roomTypes()[0]?.roomTypeId ?? 0;
    this.editingId.set(null);
    this.form.reset({ roomNumber: '', floor: 1, roomTypeId: firstTypeId, roomStatus: 'READY', active: true });
    this.showForm.set(true);
  }

  openEdit(room: Room): void {
    this.editingId.set(room.roomId ?? null);
    this.form.reset({
      roomNumber: room.roomNumber,
      floor: room.floor,
      roomTypeId: room.roomTypeId,
      roomStatus: room.roomStatus,
      active: room.active,
    });
    this.showForm.set(true);
  }

  save(): void {
    if (this.form.invalid) {
      this.form.markAllAsTouched();
      return;
    }
    this.saving.set(true);
    this.error.set(null);
    const payload: Room = {
      roomNumber: this.form.controls.roomNumber.value.trim(),
      floor: Number(this.form.controls.floor.value),
      roomTypeId: Number(this.form.controls.roomTypeId.value),
      roomStatus: this.form.controls.roomStatus.value,
      active: this.form.controls.active.value,
    };
    const id = this.editingId();
    const request$ = id ? this.roomService.update(id, payload) : this.roomService.create(payload);
    request$.subscribe({
      next: (saved) => {
        this.saving.set(false);
        this.showForm.set(false);
        this.selected.set(saved);
        this.success.set(id ? 'Room updated successfully.' : 'Room created successfully.');
        this.load();
      },
      error: (err) => {
        this.saving.set(false);
        this.error.set(extractErrorMessage(err));
      },
    });
  }

  toggleActive(room: Room): void {
    if (!room.roomId) return;
    this.roomService.toggleActive(room.roomId, !room.active).subscribe({
      next: (updated) => {
        this.success.set(`Room ${updated.roomNumber} is now ${updated.active ? 'ACTIVE' : 'INACTIVE'}.`);
        if (this.selected()?.roomId === updated.roomId) {
          this.selected.set(updated);
        }
        this.load();
      },
      error: (err) => this.error.set(extractErrorMessage(err)),
    });
  }

  executeDelete(): void {
    const target = this.pendingDelete();
    this.pendingDelete.set(null);
    if (!target?.roomId) return;
    this.roomService.delete(target.roomId).subscribe({
      next: () => {
        this.success.set(`Deleted room ${target.roomNumber}.`);
        if (this.selected()?.roomId === target.roomId) {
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
