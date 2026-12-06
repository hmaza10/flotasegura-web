import { Component, computed, inject, signal } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { DatePipe } from '@angular/common';
import { Subject, catchError, merge, of, switchMap, timer } from 'rxjs';
import { Alerta, EstadoAlerta } from '../../models/alerta';
import { Page } from '../../models/page';
import { AlertaService } from '../../services/alerta.service';
import { SesionService } from '../../services/sesion.service';
import { obtenerMensajeError } from '../../services/api-error';
import { AtenderAlertaComponent } from './atender-alerta/atender-alerta.component';
import { RouterLink } from '@angular/router';


@Component({
  selector: 'app-alertas',
  standalone: true,
  imports: [DatePipe, AtenderAlertaComponent, RouterLink],
  templateUrl: './alertas.component.html',
  styleUrl: './alertas.component.css'
})
export class AlertasComponent {
  private alertaService = inject(AlertaService);
  private recargar = new Subject<void>();

  puedeAtender = inject(SesionService).tieneRol('OPERADOR');
  readonly tamano = 8;

  readonly filtros: { valor: EstadoAlerta | ''; texto: string }[] = [
    { valor: 'PENDIENTE', texto: 'Pendientes' },
    { valor: 'EN_ESPERA', texto: 'En espera' },
    { valor: 'ATENDIDA', texto: 'Atendidas' },
    { valor: 'ESCALADA', texto: 'Escaladas' },
    { valor: 'RESUELTA', texto: 'Resueltas' },
    { valor: '', texto: 'Todas' }
  ];

  filtro = signal<EstadoAlerta | ''>('PENDIENTE');
  pagina = signal(0);
  datos = signal<Page<Alerta> | null>(null);
  cargando = signal(true);
  error = signal('');
  exito = signal('');
  actualizado = signal<Date | null>(null);
  alertaSeleccionada = signal<Alerta | null>(null);

  paginas = computed(() => {
    const total = this.datos()?.totalPages ?? 0;
    const inicio = Math.max(0, Math.min(this.pagina() - 2, total - 5));
    const fin = Math.min(total, inicio + 5);
    return Array.from({ length: fin - inicio }, (_, i) => inicio + i);
  });

  constructor() {
    merge(timer(0, 10000), this.recargar)
      .pipe(
        switchMap(() =>
          this.alertaService.listar(this.pagina(), this.tamano, this.filtro() || undefined).pipe(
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
        if (datos.content.length === 0 && this.pagina() > 0) {
          this.pagina.set(this.pagina() - 1);
          this.recargar.next();
          return;
        }
        this.error.set('');
        this.datos.set(datos);
        this.actualizado.set(new Date());
      });
  }

  cambiarFiltro(valor: EstadoAlerta | '') {
    if (this.filtro() === valor) return;
    this.filtro.set(valor);
    this.pagina.set(0);
    this.cargando.set(true);
    this.recargar.next();
  }

  irAPagina(numero: number) {
    const total = this.datos()?.totalPages ?? 0;
    if (numero < 0 || numero >= total || numero === this.pagina()) return;
    this.pagina.set(numero);
    this.recargar.next();
  }

  abrirAtencion(alerta: Alerta) {
    this.alertaSeleccionada.set(alerta);
  }

  cerrarAtencion() {
    this.alertaSeleccionada.set(null);
  }

  alAtender() {
    const alerta = this.alertaSeleccionada();
    this.alertaSeleccionada.set(null);
    this.exito.set(`La alerta del bus ${alerta?.bus.placa} fue atendida correctamente.`);
    setTimeout(() => this.exito.set(''), 4000);
    this.recargar.next();
  }

  etiquetaTipo(alerta: Alerta): string {
    return alerta.tipo === 'EXCESO_VELOCIDAD' ? 'Exceso de velocidad' : 'Frenada brusca';
  }

  detalle(alerta: Alerta): string {
    return alerta.tipo === 'EXCESO_VELOCIDAD'
      ? `${alerta.valorRegistrado} km/h (límite ${alerta.limiteAplicado})`
      : `${alerta.valorRegistrado} frenadas (máx. ${alerta.limiteAplicado})`;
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

  get desde(): number {
    return this.datos() && this.datos()!.totalElements > 0 ? this.pagina() * this.tamano + 1 : 0;
  }

  get hasta(): number {
    const total = this.datos()?.totalElements ?? 0;
    return Math.min((this.pagina() + 1) * this.tamano, total);
  }
}
