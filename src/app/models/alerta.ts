import { Bus, ConductorResumen } from './bus';

export type TipoAlerta = 'EXCESO_VELOCIDAD' | 'FRENADA_BRUSCA';
export type EstadoAlerta = 'PENDIENTE' | 'ATENDIDA' | 'ESCALADA';

export interface Alerta {
  idAlerta: number;
  bus: Bus;
  conductor?: ConductorResumen | null;
  tipo: TipoAlerta;
  valorRegistrado: number;
  limiteAplicado: number;
  estado: EstadoAlerta;
  fechaGeneracion: string;
}

export interface ResumenAlertas {
  pendientes: number;
  atendidas: number;
  escaladas: number;
}
