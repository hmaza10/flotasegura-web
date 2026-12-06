import { Component, computed, inject, signal } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { DatePipe } from '@angular/common';
import { Subject, catchError, merge, of, switchMap, timer } from 'rxjs';
import { Atencion, ResultadoAtencion, UsuarioResumen } from '../../models/atencion';
import { Page } from '../../models/page';
import { AlertaService } from '../../services/alerta.service';
import { AtencionService } from '../../services/atencion.service';
import { SesionService } from '../../services/sesion.service';
import { obtenerMensajeError } from '../../services/api-error';
import { ConfirmacionComponent } from '../confirmacion/confirmacion.component';
import { EscalarAlertaComponent } from './escalar-alerta/escalar-alerta.component';

@Component({
  selector: 'app-historial',
  standalone: true,
  imports: [DatePipe, EscalarAlertaComponent, ConfirmacionComponent],
  templateUrl: './historial.component.html',
  styleUrl: './historial.component.css'
})
export class HistorialComponent {
  private atencionService = inject(AtencionService);
  private alertaService = inject(AlertaService);
  private recargar = new Subject<void>();

  puedeGestionar = inject(SesionService).tieneRol('OPERADOR');
  readonly tamano = 8;

  readonly filtros: { valor: ResultadoAtencion | ''; texto: string }[] = [
    { valor: '', texto: 'Todas' },
    { valor: 'ALERTA_REAL', texto: 'Alertas reales' },
    { valor: 'FALSA_ALARMA', texto: 'Falsas alarmas' }
  ];

  filtro = signal<ResultadoAtencion | ''>('');
  pagina = signal(0);
  datos = signal<Page<Atencion> | null>(null);
  cargando = signal(true);
  error = signal('');
  exito = signal('');
  actualizado = signal<Date | null>(null);
  minutosEscalamiento = signal(2);
  ahora = signal(Date.now());

  atencionAEscalar = signal<Atencion | null>(null);
  atencionRespuesta = signal<Atencion | null>(null);
  procesando = signal(false);

  mensajeRespuesta = computed(() => {
    const atencion = this.atencionRespuesta();
    return atencion
      ? `¿Confirmas que el conductor del bus ${atencion.alerta.bus.placa} respondió y que el riesgo fue controlado?`
      : '';
  });

  paginas = computed(() => {
    const total = this.datos()?.totalPages ?? 0;
    const inicio = Math.max(0, Math.min(this.pagina() - 2, total - 5));
    const fin = Math.min(total, inicio + 5);
    return Array.from({ length: fin - inicio }, (_, i) => inicio + i);
  });

  constructor() {
    this.alertaService.configuracion().subscribe({
      next: (config) => this.minutosEscalamiento.set(config.minutosEscalamiento),
      error: () => {}
    });

    timer(0, 1000)
      .pipe(takeUntilDestroyed())
      .subscribe(() => this.ahora.set(Date.now()));

    merge(timer(0, 10000), this.recargar)
      .pipe(
        switchMap(() =>
          this.atencionService.listar(this.pagina(), this.tamano, this.filtro() || undefined).pipe(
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
        this.datos.set(datos);
        this.actualizado.set(new Date());
      });
  }

  cambiarFiltro(valor: ResultadoAtencion | '') {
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

  segundosRestantes(atencion: Atencion): number {
    const limite = new Date(atencion.fechaAtencion).getTime() + this.minutosEscalamiento() * 60000;
    return Math.max(0, Math.ceil((limite - this.ahora()) / 1000));
  }

  puedeEscalarYa(atencion: Atencion): boolean {
    return this.segundosRestantes(atencion) === 0;
  }

  tiempoRestante(atencion: Atencion): string {
    const total = this.segundosRestantes(atencion);
    const minutos = Math.floor(total / 60);
    const segundos = total % 60;
    return `${minutos}:${segundos.toString().padStart(2, '0')}`;
  }

  pedirConfirmacionRespuesta(atencion: Atencion) {
    this.atencionRespuesta.set(atencion);
  }

  cancelarRespuesta() {
    this.atencionRespuesta.set(null);
  }

  confirmarRespuesta() {
    const atencion = this.atencionRespuesta();
    if (!atencion || this.procesando()) return;

    this.procesando.set(true);
    this.atencionService.confirmarRespuesta(atencion.alerta.idAlerta).subscribe({
      next: () => {
        this.procesando.set(false);
        this.atencionRespuesta.set(null);
        this.mostrarExito(`El conductor del bus ${atencion.alerta.bus.placa} respondió. La alerta quedó atendida.`);
        this.recargar.next();
      },
      error: (err) => {
        this.procesando.set(false);
        this.atencionRespuesta.set(null);
        this.error.set(obtenerMensajeError(err));
        this.recargar.next();
      }
    });
  }

  abrirEscalamiento(atencion: Atencion) {
    this.atencionAEscalar.set(atencion);
  }

  cerrarEscalamiento() {
    this.atencionAEscalar.set(null);
  }

  alEscalar() {
    const atencion = this.atencionAEscalar();
    this.atencionAEscalar.set(null);
    this.mostrarExito(`La alerta del bus ${atencion?.alerta.bus.placa} fue escalada al supervisor.`);
    this.recargar.next();
  }

  private mostrarExito(mensaje: string) {
    this.exito.set(mensaje);
    setTimeout(() => this.exito.set(''), 4000);
  }

  nombre(usuario: UsuarioResumen): string {
    return `${usuario.nombres} ${usuario.apellidos}`;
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

  get desde(): number {
    return this.datos() && this.datos()!.totalElements > 0 ? this.pagina() * this.tamano + 1 : 0;
  }

  get hasta(): number {
    const total = this.datos()?.totalElements ?? 0;
    return Math.min((this.pagina() + 1) * this.tamano, total);
  }
}
