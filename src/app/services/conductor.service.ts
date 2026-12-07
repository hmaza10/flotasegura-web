import { Injectable } from '@angular/core';
import { HttpClient, HttpParams } from '@angular/common/http';
import { Observable } from 'rxjs';
import { Conductor, ConductorRequest } from '../models/conductor';
import { Page } from '../models/page';

@Injectable({ providedIn: 'root' })
export class ConductorService {
  private readonly api = 'http://localhost:8080/api/conductores';

  constructor(private http: HttpClient) {}

  listarActivos(): Observable<Conductor[]> {
    return this.http.get<Conductor[]>(this.api);
  }

  listarPaginado(page = 0, size = 8, texto = ''): Observable<Page<Conductor>> {
    let params = new HttpParams().set('page', page).set('size', size);
    if (texto) {
      params = params.set('texto', texto);
    }
    return this.http.get<Page<Conductor>>(`${this.api}/paginado`, { params });
  }

  crear(conductor: ConductorRequest): Observable<Conductor> {
    return this.http.post<Conductor>(this.api, conductor);
  }

  actualizar(id: number, conductor: ConductorRequest): Observable<Conductor> {
    return this.http.put<Conductor>(`${this.api}/${id}`, conductor);
  }

  desactivar(id: number): Observable<Conductor> {
    return this.http.delete<Conductor>(`${this.api}/${id}`);
  }

  activar(id: number): Observable<Conductor> {
    return this.http.patch<Conductor>(`${this.api}/${id}/activar`, {});
  }
}
