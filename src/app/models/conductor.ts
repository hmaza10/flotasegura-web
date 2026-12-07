export interface Conductor {
  idConductor: number;
  nombres: string;
  apellidos: string;
  dni: string;
  licencia: string;
  telefono: string;
  activo: boolean;
}

export interface ConductorRequest {
  nombres: string;
  apellidos: string;
  dni: string;
  licencia: string;
  telefono: string;
}
