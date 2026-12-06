import { Injectable } from '@angular/core';
import { HttpClient, HttpParams } from '@angular/common/http';
import { Observable } from 'rxjs';
import { Atencion, AtencionRequest, ResultadoAtencion, ResumenEscaladas, UsuarioResumen } from '../models/atencion';
import { Page } from '../models/page';

@Injectable({ providedIn: 'root' })
export class AtencionService {
  private readonly api = 'http://localhost:8080/api/atenciones';

  constructor(private http: HttpClient) {}

  registrar(datos: AtencionRequest): Observable<unknown> {
    return this.http.post<unknown>(this.api, datos);
  }

  listar(page = 0, size = 8, resultado?: ResultadoAtencion): Observable<Page<Atencion>> {
    let params = new HttpParams().set('page', page).set('size', size);
    if (resultado) {
      params = params.set('resultado', resultado);
    }
    return this.http.get<Page<Atencion>>(this.api, { params });
  }

  listarSupervisores(): Observable<UsuarioResumen[]> {
    return this.http.get<UsuarioResumen[]>(`${this.api}/supervisores`);
  }

  confirmarRespuesta(idAlerta: number): Observable<unknown> {
    return this.http.patch<unknown>(`${this.api}/${idAlerta}/respuesta`, {});
  }

  escaladas(page = 0, size = 6, estado?: string): Observable<Page<Atencion>> {
    let params = new HttpParams().set('page', page).set('size', size);
    if (estado) {
      params = params.set('estado', estado);
    }
    return this.http.get<Page<Atencion>>(`${this.api}/escaladas`, { params });
  }

  resolver(idAlerta: number, comentario: string): Observable<unknown> {
    return this.http.patch<unknown>(`${this.api}/${idAlerta}/resolucion`, { comentario });
  }

  resumenEscaladas(): Observable<ResumenEscaladas> {
    return this.http.get<ResumenEscaladas>(`${this.api}/escaladas/resumen`);
  }
}
