import { Injectable, inject } from '@angular/core';
import { HttpClient, HttpParams } from '@angular/common/http';
import { Observable } from 'rxjs';
import { API_BASE_URL } from '../config/api.config';
import { BookingStatus, Reservation } from '../models/hotel.models';

@Injectable({ providedIn: 'root' })
export class ReservationService {
  private readonly http = inject(HttpClient);
  private readonly baseUrl = `${API_BASE_URL}/reservations`;

  getAll(filters?: {
    search?: string;
    status?: BookingStatus | '';
    guestId?: number | null;
  }): Observable<Reservation[]> {
    let params = new HttpParams();
    if (filters?.search && filters.search.trim()) {
      params = params.set('search', filters.search.trim());
    }
    if (filters?.status) {
      params = params.set('status', filters.status);
    }
    if (filters?.guestId != null) {
      params = params.set('guestId', String(filters.guestId));
    }
    return this.http.get<Reservation[]>(this.baseUrl, { params });
  }

  getById(id: number): Observable<Reservation> {
    return this.http.get<Reservation>(`${this.baseUrl}/${id}`);
  }

  create(payload: Reservation): Observable<Reservation> {
    return this.http.post<Reservation>(this.baseUrl, payload);
  }

  update(id: number, payload: Reservation): Observable<Reservation> {
    return this.http.put<Reservation>(`${this.baseUrl}/${id}`, payload);
  }

  checkIn(id: number): Observable<Reservation> {
    return this.http.put<Reservation>(`${this.baseUrl}/${id}/check-in`, {});
  }

  checkOut(id: number): Observable<Reservation> {
    return this.http.put<Reservation>(`${this.baseUrl}/${id}/check-out`, {});
  }

  cancel(id: number): Observable<Reservation> {
    return this.http.put<Reservation>(`${this.baseUrl}/${id}/cancel`, {});
  }

  delete(id: number): Observable<void> {
    return this.http.delete<void>(`${this.baseUrl}/${id}`);
  }
}
