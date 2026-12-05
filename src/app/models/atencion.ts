export type ResultadoAtencion = 'ALERTA_REAL' | 'FALSA_ALARMA';

export interface AtencionRequest {
  idAlerta: number;
  resultado: ResultadoAtencion;
  comentario: string;
  conductorContactado: boolean;
}
