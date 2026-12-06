import { Component, computed, inject, signal } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { DatePipe } from '@angular/common';
import { Subject, catchError, merge, of, switchMap, timer } from 'rxjs';
import { Atencion } from '../../models/atencion';
import { Page } from '../../models/page';
import { AtencionService } from '../../services/atencion.service';
import { obtenerMensajeError } from '../../services/api-error';
import { ResolverCasoComponent } from './resolver-caso/resolver-caso.component';

type FiltroCaso = 'ESCALADA' | 'RESUELTA' | '';

@Component({
  selector: 'app-escaladas',
  standalone: true,
  imports: [DatePipe, ResolverCasoComponent],
  templateUrl: './escaladas.component.html',
  styleUrl: './escaladas.component.css'
})
export class EscaladasComponent {
  private atencionService = inject(AtencionService);
  private recargar = new Subject<void>();

  readonly tamano = 8;

  readonly filtros: { valor: FiltroCaso; texto: string }[] = [
    { valor: 'ESCALADA', texto: 'Por resolver' },
    { valor: 'RESUELTA', texto: 'Resueltos' },
    { valor: '', texto: 'Todos' }
  ];

  filtro = signal<FiltroCaso>('ESCALADA');
  pagina = signal(0);
  datos = signal<Page<Atencion> | null>(null);
  cargando = signal(true);
  error = signal('');
  exito = signal('');
  actualizado = signal<Date | null>(null);
  casoSeleccionado = signal<Atencion | null>(null);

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
          this.atencionService.escaladas(this.pagina(), this.tamano, this.filtro() || undefined).pipe(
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

  cambiarFiltro(valor: FiltroCaso) {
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

  abrirResolucion(caso: Atencion) {
    this.casoSeleccionado.set(caso);
  }

  cerrarResolucion() {
    this.casoSeleccionado.set(null);
  }

  alResolver() {
    const caso = this.casoSeleccionado();
    this.casoSeleccionado.set(null);
    this.exito.set(`El caso del bus ${caso?.alerta.bus.placa} fue resuelto.`);
    setTimeout(() => this.exito.set(''), 4000);
    this.recargar.next();
  }

  etiquetaTipo(caso: Atencion): string {
    return caso.alerta.tipo === 'EXCESO_VELOCIDAD' ? 'Exceso de velocidad' : 'Frenada brusca';
  }

  detalle(caso: Atencion): string {
    const alerta = caso.alerta;
    return alerta.tipo === 'EXCESO_VELOCIDAD'
      ? `${alerta.valorRegistrado} km/h (límite ${alerta.limiteAplicado})`
      : `${alerta.valorRegistrado} frenadas (máx. ${alerta.limiteAplicado})`;
  }

  conductor(caso: Atencion): string {
    const conductor = caso.alerta.conductor;
    return conductor ? `${conductor.nombres} ${conductor.apellidos}` : 'Sin asignar';
  }

  operador(caso: Atencion): string {
    return `${caso.operador.nombres} ${caso.operador.apellidos}`;
  }

  get desde(): number {
    return this.datos() && this.datos()!.totalElements > 0 ? this.pagina() * this.tamano + 1 : 0;
  }

  get hasta(): number {
    const total = this.datos()?.totalElements ?? 0;
    return Math.min((this.pagina() + 1) * this.tamano, total);
  }
}
