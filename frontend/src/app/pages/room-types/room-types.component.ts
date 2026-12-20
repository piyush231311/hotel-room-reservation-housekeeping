import { Component, OnInit, inject, signal } from '@angular/core';
import { CurrencyPipe } from '@angular/common';
import { FormBuilder, FormsModule, ReactiveFormsModule, Validators } from '@angular/forms';
import { RoomTypeService } from '../../services/room-type.service';
import { RoomType, extractErrorMessage } from '../../models/hotel.models';
import { AlertBannerComponent } from '../../shared/components/alert-banner.component';
import { ConfirmDialogComponent } from '../../shared/components/confirm-dialog.component';

@Component({
  selector: 'app-room-types',
  imports: [CurrencyPipe, FormsModule, ReactiveFormsModule, AlertBannerComponent, ConfirmDialogComponent],
  template: `
    <div class="d-flex flex-wrap justify-content-between align-items-center gap-2 mb-4">
      <div>
        <h1 class="h3 fw-bold mb-1">Room Types</h1>
        <p class="text-secondary mb-0">Manage room categories, nightly base rates, and occupancy limits.</p>
      </div>
      <button type="button" class="btn btn-primary" (click)="openCreate()">
        <i class="bi bi-plus-lg me-1"></i>Add Room Type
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
              placeholder="Search room types by name or description..."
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
                  <th>Name</th>
                  <th>Base Rate</th>
                  <th>Max Guests</th>
                  <th class="text-end">Actions</th>
                </tr>
              </thead>
              <tbody>
                @for (rt of items(); track rt.roomTypeId) {
                  <tr>
                    <td>
                      <div class="fw-semibold">{{ rt.typeName }}</div>
                      <div class="small text-secondary">{{ rt.description || 'No description' }}</div>
                    </td>
                    <td>{{ rt.baseRate | currency: 'INR' : 'symbol' : '1.2-2' }}</td>
                    <td>{{ rt.maxOccupancy }}</td>
                    <td class="text-end text-nowrap">
                      <button type="button" class="btn btn-sm btn-outline-secondary me-1" (click)="selected.set(rt)">
                        Details
                      </button>
                      <button type="button" class="btn btn-sm btn-outline-primary me-1" (click)="openEdit(rt)">
                        Edit
                      </button>
                      <button type="button" class="btn btn-sm btn-outline-danger" (click)="confirmDelete(rt)">
                        Delete
                      </button>
                    </td>
                  </tr>
                } @empty {
                  <tr>
                    <td colspan="4" class="text-center text-secondary py-4">No room types found.</td>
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
            <h2 class="h5 fw-semibold mb-3">{{ editingId() ? 'Edit Room Type' : 'New Room Type' }}</h2>
            <form [formGroup]="form" (ngSubmit)="save()">
              <div class="mb-3">
                <label class="form-label">Type Name *</label>
                <input type="text" class="form-control" formControlName="typeName" placeholder="e.g. Deluxe King" />
                @if (hasError('typeName', 'required')) {
                  <div class="field-error">Type name is required.</div>
                }
                @if (hasError('typeName', 'maxlength')) {
                  <div class="field-error">Maximum 80 characters allowed.</div>
                }
              </div>

              <div class="mb-3">
                <label class="form-label">Description</label>
                <textarea class="form-control" rows="3" formControlName="description"></textarea>
                @if (hasError('description', 'maxlength')) {
                  <div class="field-error">Maximum 500 characters allowed.</div>
                }
              </div>

              <div class="row g-2 mb-3">
                <div class="col-6">
                  <label class="form-label">Base Rate (INR) *</label>
                  <input type="number" step="0.01" class="form-control" formControlName="baseRate" />
                  @if (hasError('baseRate', 'required') || hasError('baseRate', 'min')) {
                    <div class="field-error">Enter a rate greater than 0.</div>
                  }
                </div>
                <div class="col-6">
                  <label class="form-label">Max Occupancy *</label>
                  <input type="number" class="form-control" formControlName="maxOccupancy" />
                  @if (hasError('maxOccupancy', 'required') || hasError('maxOccupancy', 'min') || hasError('maxOccupancy', 'max')) {
                    <div class="field-error">Must be between 1 and 20.</div>
                  }
                </div>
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

        @if (selected(); as rt) {
          <div class="page-card p-3">
            <div class="d-flex justify-content-between align-items-start mb-2">
              <h2 class="h5 fw-semibold mb-0">Room Type Details</h2>
              <button type="button" class="btn-close" aria-label="Close" (click)="selected.set(null)"></button>
            </div>
            <dl class="row mb-0 small">
              <dt class="col-5 text-secondary">ID</dt>
              <dd class="col-7">#{{ rt.roomTypeId }}</dd>
              <dt class="col-5 text-secondary">Name</dt>
              <dd class="col-7 fw-semibold">{{ rt.typeName }}</dd>
              <dt class="col-5 text-secondary">Base Rate</dt>
              <dd class="col-7">{{ rt.baseRate | currency: 'INR' : 'symbol' : '1.2-2' }}</dd>
              <dt class="col-5 text-secondary">Max Occupancy</dt>
              <dd class="col-7">{{ rt.maxOccupancy }} guests</dd>
              <dt class="col-5 text-secondary">Description</dt>
              <dd class="col-7">{{ rt.description || '—' }}</dd>
            </dl>
          </div>
        }
      </div>
    </div>

    <app-confirm-dialog
      [open]="pendingDelete() !== null"
      title="Delete Room Type"
      [message]="'Delete room type ' + (pendingDelete()?.typeName ?? '') + '? Deletion is blocked if any room uses this type.'"
      confirmLabel="Delete"
      variant="danger"
      (confirmed)="executeDelete()"
      (cancelled)="pendingDelete.set(null)"
    />
  `,
})
export class RoomTypesComponent implements OnInit {
  private readonly fb = inject(FormBuilder);
  private readonly service = inject(RoomTypeService);

  readonly items = signal<RoomType[]>([]);
  readonly selected = signal<RoomType | null>(null);
  readonly pendingDelete = signal<RoomType | null>(null);
  readonly showForm = signal(false);
  readonly editingId = signal<number | null>(null);
  readonly loading = signal(false);
  readonly saving = signal(false);
  readonly error = signal<string | null>(null);
  readonly success = signal<string | null>(null);

  searchTerm = '';

  readonly form = this.fb.nonNullable.group({
    typeName: ['', [Validators.required, Validators.maxLength(80)]],
    description: ['', [Validators.maxLength(500)]],
    baseRate: [2500, [Validators.required, Validators.min(0.01)]],
    maxOccupancy: [2, [Validators.required, Validators.min(1), Validators.max(20)]],
  });

  ngOnInit(): void {
    this.load();
  }

  load(): void {
    this.loading.set(true);
    this.error.set(null);
    this.service.getAll(this.searchTerm).subscribe({
      next: (data) => {
        this.items.set(data);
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
    this.form.reset({ typeName: '', description: '', baseRate: 2500, maxOccupancy: 2 });
    this.showForm.set(true);
    this.success.set(null);
    this.error.set(null);
  }

  openEdit(rt: RoomType): void {
    this.editingId.set(rt.roomTypeId ?? null);
    this.form.reset({
      typeName: rt.typeName,
      description: rt.description ?? '',
      baseRate: rt.baseRate,
      maxOccupancy: rt.maxOccupancy,
    });
    this.showForm.set(true);
    this.success.set(null);
    this.error.set(null);
  }

  save(): void {
    if (this.form.invalid) {
      this.form.markAllAsTouched();
      return;
    }
    this.saving.set(true);
    this.error.set(null);
    const payload: RoomType = {
      typeName: this.form.controls.typeName.value.trim(),
      description: this.form.controls.description.value.trim() || null,
      baseRate: Number(this.form.controls.baseRate.value),
      maxOccupancy: Number(this.form.controls.maxOccupancy.value),
    };
    const id = this.editingId();
    const request$ = id ? this.service.update(id, payload) : this.service.create(payload);
    request$.subscribe({
      next: (saved) => {
        this.saving.set(false);
        this.showForm.set(false);
        this.selected.set(saved);
        this.success.set(id ? 'Room type updated successfully.' : 'Room type created successfully.');
        this.load();
      },
      error: (err) => {
        this.saving.set(false);
        this.error.set(extractErrorMessage(err));
      },
    });
  }

  confirmDelete(rt: RoomType): void {
    this.pendingDelete.set(rt);
  }

  executeDelete(): void {
    const target = this.pendingDelete();
    this.pendingDelete.set(null);
    if (!target?.roomTypeId) return;
    this.service.delete(target.roomTypeId).subscribe({
      next: () => {
        this.success.set(`Deleted room type "${target.typeName}".`);
        if (this.selected()?.roomTypeId === target.roomTypeId) {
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
