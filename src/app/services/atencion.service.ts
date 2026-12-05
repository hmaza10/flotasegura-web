import { Injectable } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable } from 'rxjs';
import { AtencionRequest } from '../models/atencion';

@Injectable({ providedIn: 'root' })
export class AtencionService {
  private readonly api = 'http://localhost:8080/api/atenciones';

  constructor(private http: HttpClient) {}

  registrar(datos: AtencionRequest): Observable<unknown> {
    return this.http.post<unknown>(this.api, datos);
  }
}
