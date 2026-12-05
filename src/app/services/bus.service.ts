import { Injectable } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable } from 'rxjs';
import { Bus } from '../models/bus';

@Injectable({ providedIn: 'root' })
export class BusService {
  private readonly api = 'http://localhost:8080/api/buses';

  constructor(private http: HttpClient) {}

  listarActivos(): Observable<Bus[]> {
    return this.http.get<Bus[]>(this.api);
  }
}
