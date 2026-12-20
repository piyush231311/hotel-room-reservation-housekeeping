import { Component, computed, input } from '@angular/core';

@Component({
  selector: 'app-status-badge',
  template: `
    <span class="badge rounded-pill px-2 py-1 fw-medium" [class]="badgeClass()">
      {{ label() }}
    </span>
  `,
})
export class StatusBadgeComponent {
  readonly value = input.required<string | boolean | undefined | null>();

  readonly label = computed(() => {
    const raw = this.value();
    if (typeof raw === 'boolean') {
      return raw ? 'ACTIVE' : 'INACTIVE';
    }
    if (!raw) {
      return '—';
    }
    return raw.replaceAll('_', ' ');
  });

  readonly badgeClass = computed(() => {
    const raw = this.value();
    if (typeof raw === 'boolean') {
      return raw ? 'bg-success-subtle text-success-emphasis border border-success-subtle' : 'bg-secondary-subtle text-secondary-emphasis border border-secondary-subtle';
    }
    switch (raw) {
      case 'READY':
      case 'COMPLETED':
        return 'bg-success-subtle text-success-emphasis border border-success-subtle';
      case 'OCCUPIED':
      case 'CHECKED_IN':
        return 'bg-primary-subtle text-primary-emphasis border border-primary-subtle';
      case 'CLEANING':
      case 'PENDING':
        return 'bg-warning-subtle text-warning-emphasis border border-warning-subtle';
      case 'IN_PROGRESS':
      case 'CONFIRMED':
        return 'bg-info-subtle text-info-emphasis border border-info-subtle';
      case 'OUT_OF_SERVICE':
      case 'CANCELLED':
        return 'bg-danger-subtle text-danger-emphasis border border-danger-subtle';
      case 'CHECKED_OUT':
        return 'bg-secondary-subtle text-secondary-emphasis border border-secondary-subtle';
      default:
        return 'bg-light text-dark border';
    }
  });
}
