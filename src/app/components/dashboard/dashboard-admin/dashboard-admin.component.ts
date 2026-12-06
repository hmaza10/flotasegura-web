import { Component, computed, inject, signal } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { DatePipe } from '@angular/common';
import { catchError, forkJoin, of, switchMap, timer } from 'rxjs';
import { Alerta, EstadoAlerta, ResumenAlertas } from '../../../models/alerta';
import { AlertaService } from '../../../services/alerta.service';
import { BusService } from '../../../services/bus.service';
import { ConductorService } from '../../../services/conductor.service';
import { UsuarioService } from '../../../services/usuario.service';
import { obtenerMensajeError } from '../../../services/api-error';

@Component({
  selector: 'app-dashboard-admin',
  standalone: true,
  imports: [DatePipe],
  templateUrl: './dashboard-admin.component.html',
  styleUrl: './dashboard-admin.component.css'
})
export class DashboardAdminComponent {
  private alertaService = inject(AlertaService);
  private busService = inject(BusService);
  private conductorService = inject(ConductorService);
  private usuarioService = inject(UsuarioService);

  busesActivos = signal(0);
  conductoresActivos = signal(0);
  usuarios = signal(0);
  resumen = signal<ResumenAlertas>({ pendientes: 0, enEspera: 0, atendidas: 0, escaladas: 0 });
  alertas = signal<Alerta[]>([]);
  cargando = signal(true);
  error = signal('');
  actualizado = signal<Date | null>(null);

  alertasAbiertas = computed(() => this.resumen().pendientes + this.resumen().enEspera);

  totalAlertas = computed(() => {
    const r = this.resumen();
    return r.pendientes + r.enEspera + r.atendidas + r.escaladas;
  });

  distribucion = computed(() => {
    const r = this.resumen();
    const total = this.totalAlertas();
    const items = [
      { etiqueta: 'Pendientes', valor: r.pendientes, clase: 'barra-pendiente' },
      { etiqueta: 'En espera del conductor', valor: r.enEspera, clase: 'barra-espera' },
      { etiqueta: 'Atendidas', valor: r.atendidas, clase: 'barra-atendida' },
      { etiqueta: 'Escaladas al supervisor', valor: r.escaladas, clase: 'barra-escalada' }
    ];
    return items.map((item) => ({
      ...item,
      porcentaje: total ? Math.round((item.valor / total) * 100) : 0
    }));
  });

  constructor() {
    timer(0, 15000)
      .pipe(
        switchMap(() =>
          forkJoin({
            buses: this.busService.listarActivos(),
            conductores: this.conductorService.listarActivos(),
            usuarios: this.usuarioService.listarPaginado(0, 1),
            resumen: this.alertaService.resumen(),
            alertas: this.alertaService.listar(0, 6)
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
        this.busesActivos.set(datos.buses.length);
        this.conductoresActivos.set(datos.conductores.length);
        this.usuarios.set(datos.usuarios.totalElements);
        this.resumen.set(datos.resumen);
        this.alertas.set(datos.alertas.content);
        this.actualizado.set(new Date());
      });
  }

  etiquetaTipo(alerta: Alerta): string {
    return alerta.tipo === 'EXCESO_VELOCIDAD' ? 'Exceso de velocidad' : 'Frenada brusca';
  }

  etiquetaEstado(estado: EstadoAlerta): string {
    const etiquetas: Record<EstadoAlerta, string> = {
      PENDIENTE: 'Pendiente',
      EN_ESPERA: 'En espera',
      ATENDIDA: 'Atendida',
      ESCALADA: 'Escalada',
      RESUELTA: 'Resuelta'
    };
    return etiquetas[estado];
  }
}
