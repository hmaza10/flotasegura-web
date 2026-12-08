import { Injectable } from '@angular/core';
import { HttpClient, HttpParams } from '@angular/common/http';
import { Observable } from 'rxjs';
import { Page } from '../models/page';
import { Usuario, UsuarioRequest } from '../models/usuario';

@Injectable({ providedIn: 'root' })
export class UsuarioService {
  private readonly api = 'http://localhost:8080/api/usuarios';

  constructor(private http: HttpClient) {}

  listarPaginado(page = 0, size = 8, idRol?: number | null): Observable<Page<Usuario>> {
    let params = new HttpParams().set('page', page).set('size', size);
    if (idRol != null) {
      params = params.set('idRol', idRol);
    }
    return this.http.get<Page<Usuario>>(this.api, { params });
  }

  crear(usuario: UsuarioRequest): Observable<Usuario> {
    return this.http.post<Usuario>(this.api, usuario);
  }

  actualizar(id: number, usuario: UsuarioRequest): Observable<Usuario> {
    return this.http.put<Usuario>(`${this.api}/${id}`, usuario);
  }

  desactivar(id: number): Observable<Usuario> {
    return this.http.delete<Usuario>(`${this.api}/${id}`);
  }

  activar(id: number): Observable<Usuario> {
    return this.http.patch<Usuario>(`${this.api}/${id}/activar`, {});
  }
}
