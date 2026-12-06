import { Injectable } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable } from 'rxjs';
import { Conductor } from '../models/conductor';

@Injectable({ providedIn: 'root' })
export class ConductorService {
  private readonly api = 'http://localhost:8080/api/conductores';

  constructor(private http: HttpClient) {}

  listarActivos(): Observable<Conductor[]> {
    return this.http.get<Conductor[]>(this.api);
  }
}
