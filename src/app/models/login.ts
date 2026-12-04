export type Rol = 'ADMINISTRADOR' | 'OPERADOR' | 'SUPERVISOR';

export interface LoginRequest {
  email: string;
  password: string;
}

export interface LoginResponse {
  idUsuario: number;
  nombres: string;
  apellidos: string;
  email: string;
  rol: Rol;
}
