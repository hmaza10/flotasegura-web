import { Component, computed, inject, signal } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { DatePipe, DecimalPipe } from '@angular/common';
import { catchError, forkJoin, of, switchMap, timer } from 'rxjs';
import { Bus } from '../../models/bus';
import { Lectura } from '../../models/lectura';
import { BusService } from '../../services/bus.service';
import { LecturaService } from '../../services/lectura.service';
import { obtenerMensajeError } from '../../services/api-error';

type Senal = 'en-linea' | 'sin-senal' | 'sin-lecturas';

interface FilaFlota {
  bus: Bus;
  lectura: Lectura | null;
  senal: Senal;
}

const LIMITE_VELOCIDAD = 90;
const SEGUNDOS_EN_LINEA = 120;

@Component({
  selector: 'app-flota',
  standalone: true,
  imports: [DatePipe, DecimalPipe],
  templateUrl: './flota.component.html',
  styleUrl: './flota.component.css'
})
export class FlotaComponent {
  private busService = inject(BusService);
  private lecturaService = inject(LecturaService);

  filas = signal<FilaFlota[]>([]);
  cargando = signal(true);
  error = signal('');
  actualizado = signal<Date | null>(null);

  enLinea = computed(() => this.filas().filter((f) => f.senal === 'en-linea').length);
  sinSenal = computed(() => this.filas().filter((f) => f.senal === 'sin-senal').length);
  sinLecturas = computed(() => this.filas().filter((f) => f.senal === 'sin-lecturas').length);

  constructor() {
    timer(0, 10000)
      .pipe(
        switchMap(() =>
          forkJoin({
            buses: this.busService.listarActivos(),
            flota: this.lecturaService.flota()
          }).pipe(
            catchError((err) => {
              this.error.set(obtenerMensajeError(err));
              return of(null);
            })
          )
        ),
        takeUntilDestroyed()
      )
      .subscribe((datos) => {
        this.cargando.set(false);
        if (!datos) return;

        const porBus = new Map(datos.flota.map((l) => [l.bus.idBus, l]));
        this.filas.set(
          datos.buses.map((bus) => {
            const lectura = porBus.get(bus.idBus) ?? null;
            return { bus, lectura, senal: this.calcularSenal(lectura) };
          })
        );
        this.error.set('');
        this.actualizado.set(new Date());
      });
  }

  private calcularSenal(lectura: Lectura | null): Senal {
    if (!lectura) return 'sin-lecturas';
    const segundos = (Date.now() - new Date(lectura.fechaHora).getTime()) / 1000;
    return segundos <= SEGUNDOS_EN_LINEA ? 'en-linea' : 'sin-senal';
  }

  etiquetaSenal(senal: Senal): string {
    const etiquetas: Record<Senal, string> = {
      'en-linea': 'En línea',
      'sin-senal': 'Sin señal',
      'sin-lecturas': 'Sin lecturas'
    };
    return etiquetas[senal];
  }

  velocidadAlta(lectura: Lectura): boolean {
    return lectura.velocidad > LIMITE_VELOCIDAD;
  }

  conductor(bus: Bus): string {
    return bus.conductor ? `${bus.conductor.nombres} ${bus.conductor.apellidos}` : 'Sin asignar';
  }

  hace(fechaHora: string): string {
    const segundos = Math.max(0, Math.floor((Date.now() - new Date(fechaHora).getTime()) / 1000));
    if (segundos < 60) return `hace ${segundos} s`;
    const minutos = Math.floor(segundos / 60);
    if (minutos < 60) return `hace ${minutos} min`;
    const horas = Math.floor(minutos / 60);
    if (horas < 24) return `hace ${horas} h`;
    return `hace ${Math.floor(horas / 24)} d`;
  }

  urlMapa(lectura: Lectura): string {
    return `https://www.google.com/maps?q=${lectura.latitud},${lectura.longitud}`;
  }
}
