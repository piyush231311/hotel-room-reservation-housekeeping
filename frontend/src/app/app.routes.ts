import { Routes } from '@angular/router';
import { DashboardComponent } from './pages/dashboard/dashboard.component';
import { RoomTypesComponent } from './pages/room-types/room-types.component';
import { RoomsComponent } from './pages/rooms/rooms.component';
import { GuestsComponent } from './pages/guests/guests.component';
import { ReservationsListComponent } from './pages/reservations/reservations-list.component';
import { ReservationFormComponent } from './pages/reservations/reservation-form.component';
import { ReservationDetailComponent } from './pages/reservations/reservation-detail.component';
import { HousekeepingComponent } from './pages/housekeeping/housekeeping.component';

export const routes: Routes = [
  { path: '', redirectTo: 'dashboard', pathMatch: 'full' },
  { path: 'dashboard', component: DashboardComponent },
  { path: 'room-types', component: RoomTypesComponent },
  { path: 'rooms', component: RoomsComponent },
  { path: 'guests', component: GuestsComponent },
  { path: 'reservations', component: ReservationsListComponent },
  { path: 'reservations/new', component: ReservationFormComponent },
  { path: 'reservations/:id/edit', component: ReservationFormComponent },
  { path: 'reservations/:id', component: ReservationDetailComponent },
  { path: 'housekeeping', component: HousekeepingComponent },
  { path: '**', redirectTo: 'dashboard' },
];
