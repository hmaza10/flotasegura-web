import { Injectable } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable } from 'rxjs';
import { RolUsuario } from '../models/usuario';

@Injectable({ providedIn: 'root' })
export class RolService {
  private readonly api = 'http://localhost:8080/api/roles';

  constructor(private http: HttpClient) {}

  listarActivos(): Observable<RolUsuario[]> {
    return this.http.get<RolUsuario[]>(this.api);
  }
}
