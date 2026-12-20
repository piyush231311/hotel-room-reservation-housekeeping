import { Injectable, inject } from '@angular/core';
import { HttpClient, HttpParams } from '@angular/common/http';
import { Observable } from 'rxjs';
import { API_BASE_URL } from '../config/api.config';
import { RoomType } from '../models/hotel.models';

@Injectable({ providedIn: 'root' })
export class RoomTypeService {
  private readonly http = inject(HttpClient);
  private readonly baseUrl = `${API_BASE_URL}/room-types`;

  getAll(search?: string): Observable<RoomType[]> {
    let params = new HttpParams();
    if (search && search.trim()) {
      params = params.set('search', search.trim());
    }
    return this.http.get<RoomType[]>(this.baseUrl, { params });
  }

  getById(id: number): Observable<RoomType> {
    return this.http.get<RoomType>(`${this.baseUrl}/${id}`);
  }

  create(payload: RoomType): Observable<RoomType> {
    return this.http.post<RoomType>(this.baseUrl, payload);
  }

  update(id: number, payload: RoomType): Observable<RoomType> {
    return this.http.put<RoomType>(`${this.baseUrl}/${id}`, payload);
  }

  delete(id: number): Observable<void> {
    return this.http.delete<void>(`${this.baseUrl}/${id}`);
  }
}
