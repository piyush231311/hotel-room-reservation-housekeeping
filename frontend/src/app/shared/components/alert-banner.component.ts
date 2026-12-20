import { Component, input, output } from '@angular/core';

@Component({
  selector: 'app-alert-banner',
  template: `
    @if (loading()) {
      <div class="d-flex align-items-center gap-2 text-secondary py-3">
        <div class="spinner-border spinner-border-sm text-primary" role="status"></div>
        <span>Loading data from server...</span>
      </div>
    }

    @if (error()) {
      <div class="alert alert-danger alert-dismissible fade show d-flex align-items-start gap-2" role="alert">
        <i class="bi bi-exclamation-triangle-fill mt-1"></i>
        <div class="flex-grow-1">{{ error() }}</div>
        <button type="button" class="btn-close" aria-label="Dismiss" (click)="dismissError.emit()"></button>
      </div>
    }

    @if (success()) {
      <div class="alert alert-success alert-dismissible fade show d-flex align-items-start gap-2" role="alert">
        <i class="bi bi-check-circle-fill mt-1"></i>
        <div class="flex-grow-1">{{ success() }}</div>
        <button type="button" class="btn-close" aria-label="Dismiss" (click)="dismissSuccess.emit()"></button>
      </div>
    }
  `,
})
export class AlertBannerComponent {
  readonly loading = input(false);
  readonly error = input<string | null>(null);
  readonly success = input<string | null>(null);

  readonly dismissError = output<void>();
  readonly dismissSuccess = output<void>();
}
