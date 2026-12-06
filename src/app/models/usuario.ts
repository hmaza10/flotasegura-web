import { Rol } from './login';

export interface RolUsuario {
  idRol: number;
  nombre: Rol;
  descripcion?: string;
  activo?: boolean;
}

export interface Usuario {
  idUsuario: number;
  nombres: string;
  apellidos: string;
  email: string;
  rol: RolUsuario;
  activo: boolean;
}
