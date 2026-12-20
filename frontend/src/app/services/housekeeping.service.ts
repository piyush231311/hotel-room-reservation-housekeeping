import { Injectable, inject } from '@angular/core';
import { HttpClient, HttpParams } from '@angular/common/http';
import { Observable } from 'rxjs';
import { API_BASE_URL } from '../config/api.config';
import { HousekeepingTask, TaskStatus } from '../models/hotel.models';

@Injectable({ providedIn: 'root' })
export class HousekeepingService {
  private readonly http = inject(HttpClient);
  private readonly baseUrl = `${API_BASE_URL}/housekeeping-tasks`;

  getAll(filters?: {
    search?: string;
    status?: TaskStatus | '';
    roomId?: number | null;
  }): Observable<HousekeepingTask[]> {
    let params = new HttpParams();
    if (filters?.search && filters.search.trim()) {
      params = params.set('search', filters.search.trim());
    }
    if (filters?.status) {
      params = params.set('status', filters.status);
    }
    if (filters?.roomId != null) {
      params = params.set('roomId', String(filters.roomId));
    }
    return this.http.get<HousekeepingTask[]>(this.baseUrl, { params });
  }

  getById(id: number): Observable<HousekeepingTask> {
    return this.http.get<HousekeepingTask>(`${this.baseUrl}/${id}`);
  }

  create(payload: HousekeepingTask): Observable<HousekeepingTask> {
    return this.http.post<HousekeepingTask>(this.baseUrl, payload);
  }

  update(id: number, payload: HousekeepingTask): Observable<HousekeepingTask> {
    return this.http.put<HousekeepingTask>(`${this.baseUrl}/${id}`, payload);
  }

  completeTask(id: number): Observable<HousekeepingTask> {
    return this.http.put<HousekeepingTask>(`${this.baseUrl}/${id}/complete`, {});
  }

  delete(id: number): Observable<void> {
    return this.http.delete<void>(`${this.baseUrl}/${id}`);
  }
}
