import { Component, signal } from '@angular/core';
import { RouterLink, RouterLinkActive } from '@angular/router';

@Component({
  selector: 'app-navbar',
  imports: [RouterLink, RouterLinkActive],
  template: `
    <nav class="navbar navbar-expand-lg navbar-dark hotel-navbar sticky-top shadow-sm">
      <div class="container-fluid px-3 px-lg-4">
        <a class="navbar-brand d-flex align-items-center gap-2 fw-semibold" routerLink="/dashboard">
          <i class="bi bi-building-check fs-4 text-info"></i>
          <span>HarborView Hotel Ops</span>
        </a>

        <button
          class="navbar-toggler"
          type="button"
          (click)="menuOpen.set(!menuOpen())"
          aria-label="Toggle navigation"
        >
          <span class="navbar-toggler-icon"></span>
        </button>

        <div class="collapse navbar-collapse" [class.show]="menuOpen()">
          <ul class="navbar-nav ms-auto gap-lg-1">
            <li class="nav-item">
              <a class="nav-link" routerLink="/dashboard" routerLinkActive="active" (click)="menuOpen.set(false)">
                <i class="bi bi-speedometer2 me-1"></i>Dashboard
              </a>
            </li>
            <li class="nav-item">
              <a class="nav-link" routerLink="/room-types" routerLinkActive="active" (click)="menuOpen.set(false)">
                <i class="bi bi-grid-3x3-gap me-1"></i>Room Types
              </a>
            </li>
            <li class="nav-item">
              <a class="nav-link" routerLink="/rooms" routerLinkActive="active" (click)="menuOpen.set(false)">
                <i class="bi bi-door-open me-1"></i>Rooms
              </a>
            </li>
            <li class="nav-item">
              <a class="nav-link" routerLink="/guests" routerLinkActive="active" (click)="menuOpen.set(false)">
                <i class="bi bi-people me-1"></i>Guests
              </a>
            </li>
            <li class="nav-item">
              <a class="nav-link" routerLink="/reservations" routerLinkActive="active" (click)="menuOpen.set(false)">
                <i class="bi bi-calendar-check me-1"></i>Reservations
              </a>
            </li>
            <li class="nav-item">
              <a class="nav-link" routerLink="/housekeeping" routerLinkActive="active" (click)="menuOpen.set(false)">
                <i class="bi bi-stars me-1"></i>Housekeeping
              </a>
            </li>
          </ul>
        </div>
      </div>
    </nav>
  `,
})
export class NavbarComponent {
  readonly menuOpen = signal(false);
}
