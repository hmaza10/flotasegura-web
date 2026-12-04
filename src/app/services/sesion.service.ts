import { Injectable } from '@angular/core';
import { LoginResponse, Rol } from '../models/login';

interface Sesion {
  usuario: LoginResponse;
  credenciales: string;
}

@Injectable({ providedIn: 'root' })
export class SesionService {
  private readonly clave = 'flotasegura_sesion';

  guardar(usuario: LoginResponse, password: string): void {
    const credenciales = btoa(`${usuario.email}:${password}`);
    sessionStorage.setItem(this.clave, JSON.stringify({ usuario, credenciales }));
  }

  usuario(): LoginResponse | null {
    return this.leer()?.usuario ?? null;
  }

  credenciales(): string | null {
    return this.leer()?.credenciales ?? null;
  }

  estaLogueado(): boolean {
    return this.leer() !== null;
  }

  tieneRol(...roles: Rol[]): boolean {
    const usuario = this.usuario();
    return !!usuario && roles.includes(usuario.rol);
  }

  cerrar(): void {
    sessionStorage.removeItem(this.clave);
  }

  private leer(): Sesion | null {
    const texto = sessionStorage.getItem(this.clave);
    if (!texto) {
      return null;
    }
    try {
      return JSON.parse(texto) as Sesion;
    } catch {
      return null;
    }
  }
}
