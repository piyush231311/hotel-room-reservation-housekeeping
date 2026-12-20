import { Component, input, output } from '@angular/core';

@Component({
  selector: 'app-confirm-dialog',
  template: `
    @if (open()) {
      <div class="modal-backdrop fade show"></div>
      <div class="modal fade show d-block" tabindex="-1" role="dialog" aria-modal="true">
        <div class="modal-dialog modal-dialog-centered">
          <div class="modal-content shadow border-0">
            <div class="modal-header">
              <h5 class="modal-title fw-semibold">{{ title() }}</h5>
              <button type="button" class="btn-close" aria-label="Close" (click)="cancelled.emit()"></button>
            </div>
            <div class="modal-body">
              <p class="mb-0 text-secondary">{{ message() }}</p>
            </div>
            <div class="modal-footer">
              <button type="button" class="btn btn-outline-secondary" (click)="cancelled.emit()">Cancel</button>
              <button type="button" class="btn" [class]="'btn-' + variant()" (click)="confirmed.emit()">
                {{ confirmLabel() }}
              </button>
            </div>
          </div>
        </div>
      </div>
    }
  `,
})
export class ConfirmDialogComponent {
  readonly open = input(false);
  readonly title = input('Confirm Action');
  readonly message = input('Are you sure you want to proceed?');
  readonly confirmLabel = input('Confirm');
  readonly variant = input<'danger' | 'primary' | 'warning' | 'success'>('danger');

  readonly confirmed = output<void>();
  readonly cancelled = output<void>();
}
