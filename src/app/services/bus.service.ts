import { Injectable } from '@angular/core';
import { HttpClient, HttpParams } from '@angular/common/http';
import { Observable } from 'rxjs';
import { Bus, BusRequest, EstadoBus } from '../models/bus';
import { Page } from '../models/page';

@Injectable({ providedIn: 'root' })
export class BusService {
  private readonly api = 'http://localhost:8080/api/buses';

  constructor(private http: HttpClient) {}

  listarActivos(): Observable<Bus[]> {
    return this.http.get<Bus[]>(this.api);
  }

  listarPaginado(
    page = 0,
    size = 8,
    criterio = 'placa',
    texto = '',
    estado: EstadoBus | '' = ''
  ): Observable<Page<Bus>> {
    let params = new HttpParams().set('page', page).set('size', size).set('criterio', criterio);
    if (texto) {
      params = params.set('texto', texto);
    }
    if (estado) {
      params = params.set('estado', estado);
    }
    return this.http.get<Page<Bus>>(`${this.api}/paginado`, { params });
  }

  crear(bus: BusRequest): Observable<Bus> {
    return this.http.post<Bus>(this.api, bus);
  }

  actualizar(id: number, bus: BusRequest): Observable<Bus> {
    return this.http.put<Bus>(`${this.api}/${id}`, bus);
  }

  cambiarEstado(id: number, estado: EstadoBus): Observable<Bus> {
    const params = new HttpParams().set('estado', estado);
    return this.http.patch<Bus>(`${this.api}/${id}/estado`, {}, { params });
  }
}
