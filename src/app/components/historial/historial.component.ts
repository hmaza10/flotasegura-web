import { Component, computed, inject, signal } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { DatePipe } from '@angular/common';
import { Subject, catchError, merge, of, switchMap, timer } from 'rxjs';
import { Atencion, ResultadoAtencion, UsuarioResumen } from '../../models/atencion';
import { Page } from '../../models/page';
import { AtencionService } from '../../services/atencion.service';
import { obtenerMensajeError } from '../../services/api-error';

@Component({
  selector: 'app-historial',
  standalone: true,
  imports: [DatePipe],
  templateUrl: './historial.component.html',
  styleUrl: './historial.component.css'
})
export class HistorialComponent {
  private atencionService = inject(AtencionService);
  private recargar = new Subject<void>();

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
  actualizado = signal<Date | null>(null);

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
