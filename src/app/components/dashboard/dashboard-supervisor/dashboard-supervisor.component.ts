import { Component, computed, inject, signal } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { DatePipe } from '@angular/common';
import { catchError, forkJoin, of, switchMap, timer } from 'rxjs';
import { ResumenAlertas } from '../../../models/alerta';
import { Atencion, ResumenEscaladas } from '../../../models/atencion';
import { AlertaService } from '../../../services/alerta.service';
import { AtencionService } from '../../../services/atencion.service';
import { BusService } from '../../../services/bus.service';
import { obtenerMensajeError } from '../../../services/api-error';

@Component({
  selector: 'app-dashboard-supervisor',
  standalone: true,
  imports: [DatePipe],
  templateUrl: './dashboard-supervisor.component.html',
  styleUrl: './dashboard-supervisor.component.css'
})
export class DashboardSupervisorComponent {
  private alertaService = inject(AlertaService);
  private atencionService = inject(AtencionService);
  private busService = inject(BusService);

  misCasos = signal<ResumenEscaladas>({ porResolver: 0, hoy: 0 });
  centro = signal<ResumenAlertas>({ pendientes: 0, enEspera: 0, atendidas: 0, escaladas: 0 });
  busesActivos = signal(0);
  casos = signal<Atencion[]>([]);
  cargando = signal(true);
  error = signal('');
  actualizado = signal<Date | null>(null);
  alertasAbiertas = computed(() => this.centro().pendientes + this.centro().enEspera);

  constructor() {
    timer(0, 10000)
      .pipe(
        switchMap(() =>
          forkJoin({
            mios: this.atencionService.resumenEscaladas(),
            casos: this.atencionService.escaladas(0, 6),
            centro: this.alertaService.resumen(),
            buses: this.busService.listarActivos()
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
        this.error.set('');
        this.misCasos.set(datos.mios);
        this.casos.set(datos.casos.content);
        this.centro.set(datos.centro);
        this.busesActivos.set(datos.buses.length);
        this.actualizado.set(new Date());
      });
  }

  etiquetaTipo(atencion: Atencion): string {
    return atencion.alerta.tipo === 'EXCESO_VELOCIDAD' ? 'Exceso de velocidad' : 'Frenada brusca';
  }

  detalle(atencion: Atencion): string {
    const alerta = atencion.alerta;
    return alerta.tipo === 'EXCESO_VELOCIDAD'
      ? `${alerta.valorRegistrado} km/h (límite ${alerta.limiteAplicado})`
      : `${alerta.valorRegistrado} frenadas (máx. ${alerta.limiteAplicado})`;
  }

  conductor(atencion: Atencion): string {
    const conductor = atencion.alerta.conductor;
    return conductor ? `${conductor.nombres} ${conductor.apellidos}` : 'Sin asignar';
  }

  operador(atencion: Atencion): string {
    return `${atencion.operador.nombres} ${atencion.operador.apellidos}`;
  }
}
