import { Bus } from './bus';

export interface Lectura {
  idLectura: number;
  bus: Bus;
  latitud: number;
  longitud: number;
  velocidad: number;
  frenadasBruscas: number;
  fechaHora: string;
  fechaRecepcion?: string;
}
