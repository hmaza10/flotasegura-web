import { Component, computed, inject, signal } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { FormsModule } from '@angular/forms';
import { Subject, catchError, merge, of, switchMap, timer } from 'rxjs';
import { Bus, EstadoBus } from '../../models/bus';
import { Page } from '../../models/page';
import { BusService } from '../../services/bus.service';
import { obtenerMensajeError } from '../../services/api-error';
import { ConfirmacionComponent } from '../confirmacion/confirmacion.component';
import { BusFormComponent } from './bus-form/bus-form.component';

type FiltroEstado = EstadoBus | '';

@Component({
  selector: 'app-buses',
  standalone: true,
  imports: [FormsModule, BusFormComponent, ConfirmacionComponent],
  templateUrl: './buses.component.html',
  styleUrl: './buses.component.css'
})
export class BusesComponent {
  private busService = inject(BusService);
  private recargar = new Subject<void>();

  readonly tamano = 8;

  readonly filtros: { valor: FiltroEstado; texto: string }[] = [
    { valor: '', texto: 'Todos' },
    { valor: 'ACTIVO', texto: 'Activos' },
    { valor: 'MANTENIMIENTO', texto: 'En mantenimiento' },
    { valor: 'INACTIVO', texto: 'Inactivos' }
  ];

  readonly etiquetas: Record<EstadoBus, string> = {
    ACTIVO: 'Activo',
    MANTENIMIENTO: 'En mantenimiento',
    INACTIVO: 'Inactivo'
  };

  criterio: 'placa' | 'marca' = 'placa';
  texto = '';
  textoAplicado = signal('');
  criterioAplicado = signal<'placa' | 'marca'>('placa');
  filtroEstado = signal<FiltroEstado>('');

  pagina = signal(0);
  datos = signal<Page<Bus> | null>(null);
  cargando = signal(true);
  error = signal('');
  exito = signal('');
  actualizado = signal<Date | null>(null);

  formAbierto = signal(false);
  busEnEdicion = signal<Bus | null>(null);
  cambioPendiente = signal<{ bus: Bus; estado: EstadoBus } | null>(null);
  procesando = signal(false);

  mensajeCambio = computed(() => {
    const cambio = this.cambioPendiente();
    if (!cambio) return '';
    const aviso = cambio.estado !== 'ACTIVO' ? ' Dejará de recibir lecturas del GPS.' : '';
    return `¿Cambiar el bus ${cambio.bus.placa} a "${this.etiquetas[cambio.estado]}"?${aviso}`;
  });

  paginas = computed(() => {
    const total = this.datos()?.totalPages ?? 0;
    const inicio = Math.max(0, Math.min(this.pagina() - 2, total - 5));
    const fin = Math.min(total, inicio + 5);
    return Array.from({ length: fin - inicio }, (_, i) => inicio + i);
  });

  constructor() {
    merge(timer(0, 15000), this.recargar)
      .pipe(
        switchMap(() => {
          const texto = this.textoAplicado();
          const estado = this.filtroEstado();
          const criterio = texto ? this.criterioAplicado() : estado ? 'estado' : 'placa';
          return this.busService.listarPaginado(this.pagina(), this.tamano, criterio, texto, estado).pipe(
            catchError((err) => {
              this.error.set(obtenerMensajeError(err));
              return of(null);
            })
          );
        }),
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

  buscar() {
    this.textoAplicado.set(this.texto.trim());
    this.criterioAplicado.set(this.criterio);
    this.filtroEstado.set('');
    this.reiniciar();
  }

  limpiar() {
    this.texto = '';
    this.textoAplicado.set('');
    this.reiniciar();
  }

  cambiarFiltro(valor: FiltroEstado) {
    this.texto = '';
    this.textoAplicado.set('');
    this.filtroEstado.set(valor);
    this.reiniciar();
  }

  private reiniciar() {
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

  abrirNuevo() {
    this.busEnEdicion.set(null);
    this.formAbierto.set(true);
  }

  abrirEdicion(bus: Bus) {
    this.busEnEdicion.set(bus);
    this.formAbierto.set(true);
  }

  cerrarFormulario() {
    this.formAbierto.set(false);
  }

  alGuardar(bus: Bus) {
    const edicion = this.busEnEdicion() !== null;
    this.formAbierto.set(false);
    const estado = this.etiquetas[bus.estado].toLowerCase();
    this.mostrarExito(
      edicion
        ? `Los datos del bus ${bus.placa} se actualizaron. Estado actual: ${estado}.`
        : `El bus ${bus.placa} se registró correctamente y quedó ${estado}.`
    );
    this.recargar.next();
  }

  pedirCambioEstado(bus: Bus, evento: Event) {
    const select = evento.target as HTMLSelectElement;
    const nuevo = select.value as EstadoBus;
    select.value = bus.estado;
    if (nuevo === bus.estado) return;
    this.cambioPendiente.set({ bus, estado: nuevo });
  }

  cancelarCambio() {
    this.cambioPendiente.set(null);
  }

  confirmarCambio() {
    const cambio = this.cambioPendiente();
    if (!cambio || this.procesando()) return;

    this.procesando.set(true);
    this.busService.cambiarEstado(cambio.bus.idBus, cambio.estado).subscribe({
      next: () => {
        this.procesando.set(false);
        this.cambioPendiente.set(null);
        this.mostrarExito(`El bus ${cambio.bus.placa} ahora está "${this.etiquetas[cambio.estado]}".`);
        this.recargar.next();
      },
      error: (err) => {
        this.procesando.set(false);
        this.cambioPendiente.set(null);
        this.error.set(obtenerMensajeError(err));
      }
    });
  }

  private mostrarExito(mensaje: string) {
    this.exito.set(mensaje);
    setTimeout(() => this.exito.set(''), 4000);
  }

  conductor(bus: Bus): string {
    return bus.conductor ? `${bus.conductor.nombres} ${bus.conductor.apellidos}` : 'Sin asignar';
  }

  get desde(): number {
    return this.datos() && this.datos()!.totalElements > 0 ? this.pagina() * this.tamano + 1 : 0;
  }

  get hasta(): number {
    const total = this.datos()?.totalElements ?? 0;
    return Math.min((this.pagina() + 1) * this.tamano, total);
  }
}
