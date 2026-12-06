export type EstadoBus = 'ACTIVO' | 'MANTENIMIENTO' | 'INACTIVO';

export interface ConductorResumen {
  idConductor: number;
  nombres: string;
  apellidos: string;
  telefono?: string;
}

export interface Bus {
  idBus: number;
  placa: string;
  marca: string;
  modelo: string;
  numeroAsientos: number;
  estado: EstadoBus;
  conductor?: ConductorResumen | null;
}

export interface BusRequest {
  placa: string;
  marca: string;
  modelo: string;
  numeroAsientos: number;
  conductor: { idConductor: number } | null;
}
