import { Alerta } from './alerta';

export type ResultadoAtencion = 'ALERTA_REAL' | 'FALSA_ALARMA';

export interface AtencionRequest {
  idAlerta: number;
  resultado: ResultadoAtencion;
  comentario: string;
  conductorContactado: boolean;
}

export interface UsuarioResumen {
  idUsuario: number;
  nombres: string;
  apellidos: string;
  email?: string;
}

export interface Atencion {
  idAtencion: number;
  alerta: Alerta;
  operador: UsuarioResumen;
  resultado: ResultadoAtencion;
  comentario: string;
  conductorContactado: boolean;
  fechaAtencion: string;
  fechaRespuesta?: string | null;
  supervisorEscalado?: UsuarioResumen | null;
  fechaEscalamiento?: string | null;
  comentarioSupervisor?: string | null;
  fechaResolucion?: string | null;
}

export interface ResumenEscaladas {
  porResolver: number;
  hoy: number;
}
