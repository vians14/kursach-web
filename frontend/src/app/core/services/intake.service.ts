import { Injectable, inject } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable } from 'rxjs';
import type { Intake, IntakePayload } from '../models/intake.model';

@Injectable({ providedIn: 'root' })
export class IntakeService {
  private readonly http = inject(HttpClient);

  list(): Observable<Intake[]> {
    return this.http.get<Intake[]>('/api/intakes');
  }

  create(payload: IntakePayload): Observable<Intake> {
    return this.http.post<Intake>('/api/intakes', payload);
  }

  remove(id: number): Observable<void> {
    return this.http.delete<void>(`/api/intakes/${id}`);
  }
}