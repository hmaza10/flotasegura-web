import { Component, inject, signal } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { DatePipe } from '@angular/common';
import { catchError, forkJoin, of, switchMap, timer } from 'rxjs';
import { Alerta, ResumenAlertas } from '../../../models/alerta';
import { AlertaService } from '../../../services/alerta.service';
import { BusService } from '../../../services/bus.service';
import { obtenerMensajeError } from '../../../services/api-error';
import { RouterLink } from '@angular/router';

@Component({
  selector: 'app-dashboard-operador',
  standalone: true,
  imports: [DatePipe, RouterLink],
  templateUrl: './dashboard-operador.component.html',
  styleUrl: './dashboard-operador.component.css'
})
export class DashboardOperadorComponent {
  private alertaService = inject(AlertaService);
  private busService = inject(BusService);

  resumen = signal<ResumenAlertas>({ pendientes: 0, enEspera: 0, atendidas: 0, escaladas: 0 });
  busesActivos = signal(0);
  alertas = signal<Alerta[]>([]);
  cargando = signal(true);
  error = signal('');
  actualizado = signal<Date | null>(null);

  constructor() {
    timer(0, 10000)
      .pipe(
        switchMap(() =>
          forkJoin({
            resumen: this.alertaService.resumen(),
            pendientes: this.alertaService.listar(0, 6, 'PENDIENTE'),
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
        this.resumen.set(datos.resumen);
        this.alertas.set(datos.pendientes.content);
        this.busesActivos.set(datos.buses.length);
        this.actualizado.set(new Date());
      });
  }

  etiquetaTipo(alerta: Alerta): string {
    return alerta.tipo === 'EXCESO_VELOCIDAD' ? 'Exceso de velocidad' : 'Frenada brusca';
  }

  detalle(alerta: Alerta): string {
    return alerta.tipo === 'EXCESO_VELOCIDAD'
      ? `${alerta.valorRegistrado} km/h (límite ${alerta.limiteAplicado})`
      : `${alerta.valorRegistrado} frenadas (máx. ${alerta.limiteAplicado})`;
  }

  conductor(alerta: Alerta): string {
    return alerta.conductor ? `${alerta.conductor.nombres} ${alerta.conductor.apellidos}` : 'Sin asignar';
  }
}
