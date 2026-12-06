import { Injectable } from '@angular/core';
import { HttpClient, HttpParams } from '@angular/common/http';
import { Observable } from 'rxjs';
import { Alerta, ConfigAlertas, EstadoAlerta, ResumenAlertas } from '../models/alerta';
import { Page } from '../models/page';

@Injectable({ providedIn: 'root' })
export class AlertaService {
  private readonly api = 'http://localhost:8080/api/alertas';

  constructor(private http: HttpClient) {}

  resumen(): Observable<ResumenAlertas> {
    return this.http.get<ResumenAlertas>(`${this.api}/resumen`);
  }

  listar(page = 0, size = 5, estado?: EstadoAlerta, idBus?: number): Observable<Page<Alerta>> {
    let params = new HttpParams().set('page', page).set('size', size);
    if (estado) {
      params = params.set('estado', estado);
    }
    if (idBus != null) {
      params = params.set('idBus', idBus);
    }
    return this.http.get<Page<Alerta>>(this.api, { params });
  }

  escalar(idAlerta: number, idSupervisor: number): Observable<unknown> {
    return this.http.patch<unknown>(`${this.api}/${idAlerta}/escalar`, { idSupervisor });
  }

  configuracion(): Observable<ConfigAlertas> {
    return this.http.get<ConfigAlertas>(`${this.api}/config`);
  }
}
