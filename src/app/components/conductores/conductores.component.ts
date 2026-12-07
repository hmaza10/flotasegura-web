import { Component, computed, inject, signal } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { FormsModule } from '@angular/forms';
import { Subject, catchError, forkJoin, merge, of, switchMap, timer } from 'rxjs';
import { Bus } from '../../models/bus';
import { Conductor } from '../../models/conductor';
import { Page } from '../../models/page';
import { BusService } from '../../services/bus.service';
import { ConductorService } from '../../services/conductor.service';
import { obtenerMensajeError } from '../../services/api-error';
import { ConfirmacionComponent } from '../confirmacion/confirmacion.component';
import { ConductorFormComponent } from './conductor-form/conductor-form.component';

@Component({
  selector: 'app-conductores',
  standalone: true,
  imports: [FormsModule, ConductorFormComponent, ConfirmacionComponent],
  templateUrl: './conductores.component.html',
  styleUrl: './conductores.component.css'
})
export class ConductoresComponent {
  private conductorService = inject(ConductorService);
  private busService = inject(BusService);
  private recargar = new Subject<void>();

  readonly tamano = 8;

  texto = '';
  textoAplicado = signal('');

  pagina = signal(0);
  datos = signal<Page<Conductor> | null>(null);
  buses = signal<Bus[]>([]);
  cargando = signal(true);
  error = signal('');
  exito = signal('');

  formAbierto = signal(false);
  conductorEnEdicion = signal<Conductor | null>(null);
  cambioPendiente = signal<{ conductor: Conductor; activar: boolean } | null>(null);
  procesando = signal(false);

  mensajeCambio = computed(() => {
    const cambio = this.cambioPendiente();
    if (!cambio) return '';
    const nombre = `${cambio.conductor.nombres} ${cambio.conductor.apellidos}`;
    return cambio.activar
      ? `¿Activar nuevamente a ${nombre}? Volverá a estar disponible para asignarle un bus.`
      : `¿Desactivar a ${nombre}? Dejará de estar disponible para asignarle un bus.`;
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
        switchMap(() =>
          forkJoin({
            conductores: this.conductorService.listarPaginado(this.pagina(), this.tamano, this.textoAplicado()),
            buses: this.busService.listarPaginado(0, 50)
          }).pipe(
            catchError((err) => {
              this.error.set(obtenerMensajeError(err));
              return of(null);
            })
          )
        ),
        takeUntilDestroyed()
      )
      .subscribe((resultado) => {
        this.cargando.set(false);
        if (!resultado) return;
        if (resultado.conductores.content.length === 0 && this.pagina() > 0) {
          this.pagina.set(this.pagina() - 1);
          this.recargar.next();
          return;
        }
        this.error.set('');
        this.datos.set(resultado.conductores);
        this.buses.set(resultado.buses.content);
      });
  }

  busDe(conductor: Conductor): Bus | null {
    return this.buses().find((b) => b.conductor?.idConductor === conductor.idConductor) ?? null;
  }

  buscar() {
    this.textoAplicado.set(this.texto.trim());
    this.reiniciar();
  }

  limpiar() {
    this.texto = '';
    this.textoAplicado.set('');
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
    this.conductorEnEdicion.set(null);
    this.formAbierto.set(true);
  }

  abrirEdicion(conductor: Conductor) {
    this.conductorEnEdicion.set(conductor);
    this.formAbierto.set(true);
  }

  cerrarFormulario() {
    this.formAbierto.set(false);
  }

  alGuardar(conductor: Conductor) {
    const edicion = this.conductorEnEdicion() !== null;
    this.formAbierto.set(false);
    const nombre = `${conductor.nombres} ${conductor.apellidos}`;
    this.mostrarExito(
      edicion
        ? `Los datos de ${nombre} se actualizaron correctamente.`
        : `${nombre} se registró correctamente y ya puede asignarse a un bus.`
    );
    this.recargar.next();
  }

  pedirCambio(conductor: Conductor, activar: boolean) {
    this.cambioPendiente.set({ conductor, activar });
  }

  cancelarCambio() {
    this.cambioPendiente.set(null);
  }

  confirmarCambio() {
    const cambio = this.cambioPendiente();
    if (!cambio || this.procesando()) return;

    this.procesando.set(true);
    const id = cambio.conductor.idConductor;
    const peticion = cambio.activar ? this.conductorService.activar(id) : this.conductorService.desactivar(id);

    peticion.subscribe({
      next: () => {
        this.procesando.set(false);
        this.cambioPendiente.set(null);
        const nombre = `${cambio.conductor.nombres} ${cambio.conductor.apellidos}`;
        this.mostrarExito(cambio.activar ? `${nombre} fue activado.` : `${nombre} fue desactivado.`);
        this.recargar.next();
      },
      error: (err) => {
        this.procesando.set(false);
        this.cambioPendiente.set(null);
        this.error.set(obtenerMensajeError(err));
        this.recargar.next();
      }
    });
  }

  private mostrarExito(mensaje: string) {
    this.exito.set(mensaje);
    setTimeout(() => this.exito.set(''), 4000);
  }

  get desde(): number {
    return this.datos() && this.datos()!.totalElements > 0 ? this.pagina() * this.tamano + 1 : 0;
  }

  get hasta(): number {
    const total = this.datos()?.totalElements ?? 0;
    return Math.min((this.pagina() + 1) * this.tamano, total);
  }
}
