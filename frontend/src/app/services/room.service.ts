import { Injectable, inject } from '@angular/core';
import { HttpClient, HttpParams } from '@angular/common/http';
import { Observable } from 'rxjs';
import { API_BASE_URL } from '../config/api.config';
import { Room, RoomStatus } from '../models/hotel.models';

@Injectable({ providedIn: 'root' })
export class RoomService {
  private readonly http = inject(HttpClient);
  private readonly baseUrl = `${API_BASE_URL}/rooms`;

  getAll(filters?: {
    search?: string;
    status?: RoomStatus | '';
    roomTypeId?: number | null;
    active?: boolean | null;
  }): Observable<Room[]> {
    let params = new HttpParams();
    if (filters?.search && filters.search.trim()) {
      params = params.set('search', filters.search.trim());
    }
    if (filters?.status) {
      params = params.set('status', filters.status);
    }
    if (filters?.roomTypeId != null) {
      params = params.set('roomTypeId', String(filters.roomTypeId));
    }
    if (filters?.active != null) {
      params = params.set('active', String(filters.active));
    }
    return this.http.get<Room[]>(this.baseUrl, { params });
  }

  getById(id: number): Observable<Room> {
    return this.http.get<Room>(`${this.baseUrl}/${id}`);
  }

  checkAvailability(
    from: string,
    to: string,
    roomTypeId?: number | null,
    excludeReservationId?: number | null
  ): Observable<Room[]> {
    let params = new HttpParams().set('from', from).set('to', to);
    if (roomTypeId != null) {
      params = params.set('roomTypeId', String(roomTypeId));
    }
    if (excludeReservationId != null) {
      params = params.set('excludeReservationId', String(excludeReservationId));
    }
    return this.http.get<Room[]>(`${this.baseUrl}/availability`, { params });
  }

  create(payload: Room): Observable<Room> {
    return this.http.post<Room>(this.baseUrl, payload);
  }

  update(id: number, payload: Room): Observable<Room> {
    return this.http.put<Room>(`${this.baseUrl}/${id}`, payload);
  }

  toggleActive(id: number, active: boolean): Observable<Room> {
    const params = new HttpParams().set('active', String(active));
    return this.http.patch<Room>(`${this.baseUrl}/${id}/active`, null, { params });
  }

  delete(id: number): Observable<void> {
    return this.http.delete<void>(`${this.baseUrl}/${id}`);
  }
}
