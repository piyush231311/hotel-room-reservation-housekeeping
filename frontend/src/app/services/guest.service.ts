import { Injectable, inject } from '@angular/core';
import { HttpClient, HttpParams } from '@angular/common/http';
import { Observable } from 'rxjs';
import { API_BASE_URL } from '../config/api.config';
import { Guest } from '../models/hotel.models';

@Injectable({ providedIn: 'root' })
export class GuestService {
  private readonly http = inject(HttpClient);
  private readonly baseUrl = `${API_BASE_URL}/guests`;

  getAll(search?: string): Observable<Guest[]> {
    let params = new HttpParams();
    if (search && search.trim()) {
      params = params.set('search', search.trim());
    }
    return this.http.get<Guest[]>(this.baseUrl, { params });
  }

  getById(id: number): Observable<Guest> {
    return this.http.get<Guest>(`${this.baseUrl}/${id}`);
  }

  create(payload: Guest): Observable<Guest> {
    return this.http.post<Guest>(this.baseUrl, payload);
  }

  update(id: number, payload: Guest): Observable<Guest> {
    return this.http.put<Guest>(`${this.baseUrl}/${id}`, payload);
  }

  delete(id: number): Observable<void> {
    return this.http.delete<void>(`${this.baseUrl}/${id}`);
  }
}
