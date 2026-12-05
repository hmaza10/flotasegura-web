import { Injectable } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable } from 'rxjs';
import { Lectura } from '../models/lectura';

@Injectable({ providedIn: 'root' })
export class LecturaService {
  private readonly api = 'http://localhost:8080/api/lecturas';

  constructor(private http: HttpClient) {}

  flota(): Observable<Lectura[]> {
    return this.http.get<Lectura[]>(`${this.api}/flota`);
  }
}
