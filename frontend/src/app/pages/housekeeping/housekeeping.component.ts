import { Component, OnInit, inject, signal } from '@angular/core';
import { FormBuilder, FormsModule, ReactiveFormsModule, Validators } from '@angular/forms';
import { HousekeepingService } from '../../services/housekeeping.service';
import { RoomService } from '../../services/room.service';
import { ReservationService } from '../../services/reservation.service';
import {
  HousekeepingTask,
  Reservation,
  Room,
  TaskStatus,
  TaskType,
  extractErrorMessage,
} from '../../models/hotel.models';
import { AlertBannerComponent } from '../../shared/components/alert-banner.component';
import { ConfirmDialogComponent } from '../../shared/components/confirm-dialog.component';
import { StatusBadgeComponent } from '../../shared/components/status-badge.component';

@Component({
  selector: 'app-housekeeping',
  imports: [FormsModule, ReactiveFormsModule, AlertBannerComponent, ConfirmDialogComponent, StatusBadgeComponent],
  template: `
    <div class="d-flex flex-wrap justify-content-between align-items-center gap-2 mb-4">
      <div>
        <h1 class="h3 fw-bold mb-1">Housekeeping &amp; Room Readiness</h1>
        <p class="text-secondary mb-0">
          Assign cleaning or maintenance tasks and track room status back to READY.
        </p>
      </div>
      <div class="d-flex gap-2">
        <button type="button" class="btn btn-primary" (click)="openCreate()">
          <i class="bi bi-plus-lg me-1"></i>New Task
        </button>
        <button type="button" class="btn btn-outline-secondary" (click)="loadAll()">
          <i class="bi bi-arrow-clockwise me-1"></i>Refresh
        </button>
      </div>
    </div>

    <app-alert-banner
      [loading]="loading()"
      [error]="error()"
      [success]="success()"
      (dismissError)="error.set(null)"
      (dismissSuccess)="success.set(null)"
    />

    <!-- Room Status Overview Grid -->
    <div class="page-card p-3 mb-4">
      <div class="d-flex justify-content-between align-items-center mb-3">
        <h2 class="h5 fw-semibold mb-0">Live Room Status View</h2>
        <span class="small text-secondary">{{ rooms().length }} rooms</span>
      </div>
      <div class="row g-2">
        @for (room of rooms(); track room.roomId) {
          <div class="col-6 col-md-4 col-lg-3 col-xl-2">
            <div class="room-tile p-2 h-100 d-flex flex-column justify-content-between" [class]="tileClass(room)">
              <div>
                <div class="d-flex justify-content-between align-items-center">
                  <span class="fw-bold">Room {{ room.roomNumber }}</span>
                  <span class="small text-muted">F{{ room.floor }}</span>
                </div>
                <div class="small text-secondary mb-2">{{ room.roomTypeName }}</div>
                <app-status-badge [value]="room.roomStatus" />
              </div>
              <button
                type="button"
                class="btn btn-sm btn-link text-decoration-none p-0 mt-2 text-start"
                (click)="openCreateForRoom(room)"
              >
                + Assign task
              </button>
            </div>
          </div>
        }
      </div>
    </div>

    <!-- Task Board & Form -->
    <div class="row g-4">
      <div class="col-lg-8">
        <div class="page-card p-3">
          <div class="d-flex flex-wrap justify-content-between align-items-center gap-2 mb-3">
            <div class="btn-group btn-group-sm" role="group">
              <button
                type="button"
                class="btn"
                [class]="filterStatus === '' ? 'btn-primary' : 'btn-outline-secondary'"
                (click)="setStatusFilter('')"
              >
                All
              </button>
              @for (st of taskStatuses; track st) {
                <button
                  type="button"
                  class="btn"
                  [class]="filterStatus === st ? 'btn-primary' : 'btn-outline-secondary'"
                  (click)="setStatusFilter(st)"
                >
                  {{ st.replaceAll('_', ' ') }}
                </button>
              }
            </div>
            <div class="input-group input-group-sm" style="max-width: 260px;">
              <input
                type="text"
                class="form-control"
                placeholder="Search room, staff, type..."
                [(ngModel)]="searchTerm"
                (keyup.enter)="loadTasks()"
              />
              <button type="button" class="btn btn-outline-secondary" (click)="loadTasks()">Go</button>
            </div>
          </div>

          <div class="table-responsive">
            <table class="table table-hover mb-0">
              <thead>
                <tr>
                  <th>Room</th>
                  <th>Task</th>
                  <th>Assigned To</th>
                  <th>Date</th>
                  <th>Status</th>
                  <th class="text-end">Actions</th>
                </tr>
              </thead>
              <tbody>
                @for (task of tasks(); track task.taskId) {
                  <tr>
                    <td>
                      <div class="fw-semibold">Room {{ task.roomNumber }}</div>
                      <app-status-badge [value]="task.roomStatus" />
                    </td>
                    <td class="small">
                      <div class="fw-semibold">{{ task.taskType.replaceAll('_', ' ') }}</div>
                      @if (task.reservationNumber) {
                        <div class="text-secondary">Ref: {{ task.reservationNumber }}</div>
                      }
                    </td>
                    <td>{{ task.assignedTo }}</td>
                    <td class="small">{{ task.taskDate }}</td>
                    <td><app-status-badge [value]="task.taskStatus" /></td>
                    <td class="text-end text-nowrap">
                      @if (task.taskStatus === 'PENDING') {
                        <button type="button" class="btn btn-sm btn-outline-info me-1" (click)="startTask(task)">
                          Start
                        </button>
                      }
                      @if (task.taskStatus !== 'COMPLETED') {
                        <button type="button" class="btn btn-sm btn-success me-1" (click)="completeTask(task)">
                          Complete
                        </button>
                      }
                      <button type="button" class="btn btn-sm btn-outline-secondary me-1" (click)="selected.set(task)">
                        Details
                      </button>
                      <button type="button" class="btn btn-sm btn-outline-primary me-1" (click)="openEdit(task)">
                        Edit
                      </button>
                      @if (task.taskStatus !== 'IN_PROGRESS') {
                        <button type="button" class="btn btn-sm btn-outline-danger" (click)="pendingDelete.set(task)">
                          Delete
                        </button>
                      }
                    </td>
                  </tr>
                } @empty {
                  <tr>
                    <td colspan="6" class="text-center text-secondary py-4">No housekeeping tasks found.</td>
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
            <h2 class="h5 fw-semibold mb-3">{{ editingId() ? 'Edit Task' : 'New Housekeeping Task' }}</h2>
            <form [formGroup]="form" (ngSubmit)="save()">
              <div class="mb-2">
                <label class="form-label">Room *</label>
                <select class="form-select" formControlName="roomId">
                  <option [ngValue]="0" disabled>Select room</option>
                  @for (room of rooms(); track room.roomId) {
                    <option [ngValue]="room.roomId">Room {{ room.roomNumber }} ({{ room.roomStatus }})</option>
                  }
                </select>
                @if (hasError('roomId', 'min')) {
                  <div class="field-error">Room is required.</div>
                }
              </div>

              <div class="mb-2">
                <label class="form-label">Linked Reservation (optional)</label>
                <select class="form-select" formControlName="reservationId">
                  <option [ngValue]="null">None</option>
                  @for (res of reservationsForSelectedRoom(); track res.reservationId) {
                    <option [ngValue]="res.reservationId">
                      {{ res.reservationNumber }} — {{ res.guestName }}
                    </option>
                  }
                </select>
              </div>

              <div class="row g-2 mb-2">
                <div class="col-6">
                  <label class="form-label">Task Date *</label>
                  <input type="date" class="form-control" formControlName="taskDate" />
                </div>
                <div class="col-6">
                  <label class="form-label">Task Type *</label>
                  <select class="form-select" formControlName="taskType">
                    @for (tt of taskTypes; track tt) {
                      <option [value]="tt">{{ tt.replaceAll('_', ' ') }}</option>
                    }
                  </select>
                </div>
              </div>

              <div class="row g-2 mb-2">
                <div class="col-7">
                  <label class="form-label">Assigned To *</label>
                  <input type="text" class="form-control" formControlName="assignedTo" placeholder="Staff name" />
                  @if (hasError('assignedTo', 'required')) {
                    <div class="field-error">Assigned staff is required.</div>
                  }
                </div>
                <div class="col-5">
                  <label class="form-label">Status *</label>
                  <select class="form-select" formControlName="taskStatus">
                    @for (st of taskStatuses; track st) {
                      <option [value]="st">{{ st.replaceAll('_', ' ') }}</option>
                    }
                  </select>
                </div>
              </div>

              <div class="mb-3">
                <label class="form-label">Remarks</label>
                <textarea class="form-control" rows="2" formControlName="remarks"></textarea>
              </div>

              <div class="d-flex gap-2">
                <button type="submit" class="btn btn-primary" [disabled]="saving()">
                  {{ saving() ? 'Saving...' : (editingId() ? 'Update' : 'Create Task') }}
                </button>
                <button type="button" class="btn btn-outline-secondary" (click)="showForm.set(false)">Cancel</button>
              </div>
            </form>
          </div>
        }

        @if (selected(); as task) {
          <div class="page-card p-3">
            <div class="d-flex justify-content-between align-items-start mb-2">
              <h2 class="h5 fw-semibold mb-0">Task #{{ task.taskId }} Details</h2>
              <button type="button" class="btn-close" aria-label="Close" (click)="selected.set(null)"></button>
            </div>
            <dl class="row small mb-0">
              <dt class="col-5 text-secondary">Room</dt>
              <dd class="col-7 fw-semibold">Room {{ task.roomNumber }}</dd>
              <dt class="col-5 text-secondary">Reservation</dt>
              <dd class="col-7">{{ task.reservationNumber || 'None' }}</dd>
              <dt class="col-5 text-secondary">Type</dt>
              <dd class="col-7">{{ task.taskType.replaceAll('_', ' ') }}</dd>
              <dt class="col-5 text-secondary">Assigned To</dt>
              <dd class="col-7">{{ task.assignedTo }}</dd>
              <dt class="col-5 text-secondary">Date</dt>
              <dd class="col-7">{{ task.taskDate }}</dd>
              <dt class="col-5 text-secondary">Status</dt>
              <dd class="col-7"><app-status-badge [value]="task.taskStatus" /></dd>
              <dt class="col-5 text-secondary">Remarks</dt>
              <dd class="col-7">{{ task.remarks || '—' }}</dd>
            </dl>
          </div>
        }
      </div>
    </div>

    <app-confirm-dialog
      [open]="pendingDelete() !== null"
      title="Delete Housekeeping Task"
      [message]="'Delete task #' + (pendingDelete()?.taskId ?? '') + ' for Room ' + (pendingDelete()?.roomNumber ?? '') + '?'"
      confirmLabel="Delete"
      variant="danger"
      (confirmed)="executeDelete()"
      (cancelled)="pendingDelete.set(null)"
    />
  `,
})
export class HousekeepingComponent implements OnInit {
  private readonly fb = inject(FormBuilder);
  private readonly taskService = inject(HousekeepingService);
  private readonly roomService = inject(RoomService);
  private readonly reservationService = inject(ReservationService);

  readonly taskTypes: TaskType[] = [
    'CHECKOUT_CLEANING',
    'ROUTINE_CLEANING',
    'DEEP_CLEANING',
    'MAINTENANCE',
  ];
  readonly taskStatuses: TaskStatus[] = ['PENDING', 'IN_PROGRESS', 'COMPLETED'];

  readonly tasks = signal<HousekeepingTask[]>([]);
  readonly rooms = signal<Room[]>([]);
  readonly reservations = signal<Reservation[]>([]);
  readonly selected = signal<HousekeepingTask | null>(null);
  readonly pendingDelete = signal<HousekeepingTask | null>(null);
  readonly showForm = signal(false);
  readonly editingId = signal<number | null>(null);
  readonly loading = signal(false);
  readonly saving = signal(false);
  readonly error = signal<string | null>(null);
  readonly success = signal<string | null>(null);

  searchTerm = '';
  filterStatus: TaskStatus | '' = '';

  readonly form = this.fb.group({
    roomId: this.fb.nonNullable.control(0, [Validators.required, Validators.min(1)]),
    reservationId: this.fb.control<number | null>(null),
    taskDate: this.fb.nonNullable.control(new Date().toISOString().slice(0, 10), [Validators.required]),
    taskType: this.fb.nonNullable.control<TaskType>('ROUTINE_CLEANING', [Validators.required]),
    assignedTo: this.fb.nonNullable.control('', [Validators.required, Validators.maxLength(100)]),
    taskStatus: this.fb.nonNullable.control<TaskStatus>('PENDING', [Validators.required]),
    remarks: this.fb.nonNullable.control('', [Validators.maxLength(500)]),
  });

  ngOnInit(): void {
    this.loadAll();
  }

  loadAll(): void {
    this.loading.set(true);
    this.error.set(null);
    this.roomService.getAll().subscribe({
      next: (r) => this.rooms.set(r),
      error: (err) => this.error.set(extractErrorMessage(err)),
    });
    this.reservationService.getAll().subscribe({
      next: (res) => this.reservations.set(res),
    });
    this.loadTasks();
  }

  loadTasks(): void {
    this.loading.set(true);
    this.taskService.getAll({ search: this.searchTerm, status: this.filterStatus }).subscribe({
      next: (data) => {
        this.tasks.set(data);
        this.loading.set(false);
      },
      error: (err) => {
        this.error.set(extractErrorMessage(err));
        this.loading.set(false);
      },
    });
  }

  setStatusFilter(status: TaskStatus | ''): void {
    this.filterStatus = status;
    this.loadTasks();
  }

  reservationsForSelectedRoom(): Reservation[] {
    const roomId = Number(this.form.controls.roomId.value);
    if (!roomId) {
      return [];
    }
    return this.reservations().filter((r) => r.roomId === roomId);
  }

  openCreate(): void {
    this.editingId.set(null);
    this.form.reset({
      roomId: this.rooms()[0]?.roomId ?? 0,
      reservationId: null,
      taskDate: new Date().toISOString().slice(0, 10),
      taskType: 'ROUTINE_CLEANING',
      assignedTo: '',
      taskStatus: 'PENDING',
      remarks: '',
    });
    this.showForm.set(true);
  }

  openCreateForRoom(room: Room): void {
    this.editingId.set(null);
    this.form.reset({
      roomId: room.roomId ?? 0,
      reservationId: null,
      taskDate: new Date().toISOString().slice(0, 10),
      taskType: room.roomStatus === 'OUT_OF_SERVICE' ? 'MAINTENANCE' : 'ROUTINE_CLEANING',
      assignedTo: 'Housekeeping Team',
      taskStatus: 'PENDING',
      remarks: '',
    });
    this.showForm.set(true);
  }

  openEdit(task: HousekeepingTask): void {
    this.editingId.set(task.taskId ?? null);
    this.form.reset({
      roomId: task.roomId,
      reservationId: task.reservationId ?? null,
      taskDate: task.taskDate,
      taskType: task.taskType,
      assignedTo: task.assignedTo,
      taskStatus: task.taskStatus ?? 'PENDING',
      remarks: task.remarks ?? '',
    });
    this.showForm.set(true);
  }

  save(): void {
    if (this.form.invalid) {
      this.form.markAllAsTouched();
      return;
    }
    const val = this.form.getRawValue();
    const payload: HousekeepingTask = {
      roomId: Number(val.roomId),
      reservationId: val.reservationId ? Number(val.reservationId) : null,
      taskDate: val.taskDate,
      taskType: val.taskType,
      assignedTo: val.assignedTo.trim(),
      taskStatus: val.taskStatus,
      remarks: val.remarks.trim() || null,
    };
    this.saving.set(true);
    this.error.set(null);
    const id = this.editingId();
    const request$ = id ? this.taskService.update(id, payload) : this.taskService.create(payload);
    request$.subscribe({
      next: (saved) => {
        this.saving.set(false);
        this.showForm.set(false);
        this.selected.set(saved);
        this.success.set(id ? 'Housekeeping task updated.' : 'Housekeeping task created.');
        this.loadAll();
      },
      error: (err) => {
        this.saving.set(false);
        this.error.set(extractErrorMessage(err));
      },
    });
  }

  startTask(task: HousekeepingTask): void {
    if (!task.taskId) return;
    const payload: HousekeepingTask = {
      roomId: task.roomId,
      reservationId: task.reservationId ?? null,
      taskDate: task.taskDate,
      taskType: task.taskType,
      assignedTo: task.assignedTo,
      taskStatus: 'IN_PROGRESS',
      remarks: task.remarks ?? null,
    };
    this.taskService.update(task.taskId, payload).subscribe({
      next: () => {
        this.success.set(`Task #${task.taskId} for Room ${task.roomNumber} moved to IN PROGRESS.`);
        this.loadAll();
      },
      error: (err) => this.error.set(extractErrorMessage(err)),
    });
  }

  completeTask(task: HousekeepingTask): void {
    if (!task.taskId) return;
    this.taskService.completeTask(task.taskId).subscribe({
      next: (updated) => {
        this.selected.set(updated);
        this.success.set(
          `Task completed. Room ${updated.roomNumber} status is now ${updated.roomStatus}.`
        );
        this.loadAll();
      },
      error: (err) => this.error.set(extractErrorMessage(err)),
    });
  }

  executeDelete(): void {
    const target = this.pendingDelete();
    this.pendingDelete.set(null);
    if (!target?.taskId) return;
    this.taskService.delete(target.taskId).subscribe({
      next: () => {
        this.success.set(`Deleted task #${target.taskId}.`);
        if (this.selected()?.taskId === target.taskId) {
          this.selected.set(null);
        }
        this.loadAll();
      },
      error: (err) => this.error.set(extractErrorMessage(err)),
    });
  }

  tileClass(room: Room): string {
    switch (room.roomStatus) {
      case 'READY':
        return 'room-tile-ready';
      case 'OCCUPIED':
        return 'room-tile-occupied';
      case 'CLEANING':
        return 'room-tile-cleaning';
      case 'OUT_OF_SERVICE':
        return 'room-tile-out';
      default:
        return '';
    }
  }

  hasError(controlName: keyof typeof this.form.controls, errorKey: string): boolean {
    const ctrl = this.form.controls[controlName];
    return ctrl.touched && ctrl.hasError(errorKey);
  }
}
