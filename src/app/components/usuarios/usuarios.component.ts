import { Component, computed, inject, signal } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { Subject, catchError, merge, of, switchMap, timer } from 'rxjs';
import { Page } from '../../models/page';
import { RolUsuario, Usuario } from '../../models/usuario';
import { RolService } from '../../services/rol.service';
import { SesionService } from '../../services/sesion.service';
import { UsuarioService } from '../../services/usuario.service';
import { obtenerMensajeError } from '../../services/api-error';
import { ConfirmacionComponent } from '../confirmacion/confirmacion.component';
import { UsuarioFormComponent } from './usuario-form/usuario-form.component';

@Component({
  selector: 'app-usuarios',
  standalone: true,
  imports: [UsuarioFormComponent, ConfirmacionComponent],
  templateUrl: './usuarios.component.html',
  styleUrl: './usuarios.component.css'
})
export class UsuariosComponent {
  private usuarioService = inject(UsuarioService);
  private rolService = inject(RolService);
  private recargar = new Subject<void>();

  readonly tamano = 8;
  readonly miId = inject(SesionService).usuario()?.idUsuario;

  readonly etiquetas: Record<string, string> = {
    ADMINISTRADOR: 'Administrador',
    OPERADOR: 'Operador',
    SUPERVISOR: 'Supervisor'
  };

  roles = signal<RolUsuario[]>([]);
  filtroRol = signal<number | null>(null);

  pagina = signal(0);
  datos = signal<Page<Usuario> | null>(null);
  cargando = signal(true);
  error = signal('');
  exito = signal('');

  formAbierto = signal(false);
  usuarioEnEdicion = signal<Usuario | null>(null);
  cambioPendiente = signal<{ usuario: Usuario; activar: boolean } | null>(null);
  procesando = signal(false);

  mensajeCambio = computed(() => {
    const cambio = this.cambioPendiente();
    if (!cambio) return '';
    const nombre = `${cambio.usuario.nombres} ${cambio.usuario.apellidos}`;
    return cambio.activar
      ? `¿Activar nuevamente a ${nombre}? Podrá volver a iniciar sesión.`
      : `¿Desactivar a ${nombre}? Ya no podrá iniciar sesión en el sistema.`;
  });

  paginas = computed(() => {
    const total = this.datos()?.totalPages ?? 0;
    const inicio = Math.max(0, Math.min(this.pagina() - 2, total - 5));
    const fin = Math.min(total, inicio + 5);
    return Array.from({ length: fin - inicio }, (_, i) => inicio + i);
  });

  constructor() {
    this.rolService.listarActivos().subscribe({
      next: (roles) => this.roles.set(roles),
      error: (err) => this.error.set(obtenerMensajeError(err))
    });

    merge(timer(0, 15000), this.recargar)
      .pipe(
        switchMap(() =>
          this.usuarioService.listarPaginado(this.pagina(), this.tamano, this.filtroRol()).pipe(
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
      });
  }

  esPropio(usuario: Usuario): boolean {
    return usuario.idUsuario === this.miId;
  }

  etiquetaRol(nombre: string): string {
    return this.etiquetas[nombre] ?? nombre;
  }

  iniciales(usuario: Usuario): string {
    return (usuario.nombres.charAt(0) + usuario.apellidos.charAt(0)).toUpperCase();
  }

  cambiarFiltro(idRol: number | null) {
    if (this.filtroRol() === idRol) return;
    this.filtroRol.set(idRol);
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
    this.usuarioEnEdicion.set(null);
    this.formAbierto.set(true);
  }

  abrirEdicion(usuario: Usuario) {
    this.usuarioEnEdicion.set(usuario);
    this.formAbierto.set(true);
  }

  cerrarFormulario() {
    this.formAbierto.set(false);
  }

  alGuardar(usuario: Usuario) {
    const edicion = this.usuarioEnEdicion() !== null;
    this.formAbierto.set(false);
    const nombre = `${usuario.nombres} ${usuario.apellidos}`;
    this.mostrarExito(
      edicion
        ? `Los datos de ${nombre} se actualizaron correctamente.`
        : `${nombre} se registró correctamente como ${this.etiquetaRol(usuario.rol.nombre).toLowerCase()}.`
    );
    this.recargar.next();
  }

  pedirCambio(usuario: Usuario, activar: boolean) {
    this.cambioPendiente.set({ usuario, activar });
  }

  cancelarCambio() {
    this.cambioPendiente.set(null);
  }

  confirmarCambio() {
    const cambio = this.cambioPendiente();
    if (!cambio || this.procesando()) return;

    this.procesando.set(true);
    const id = cambio.usuario.idUsuario;
    const peticion = cambio.activar ? this.usuarioService.activar(id) : this.usuarioService.desactivar(id);

    peticion.subscribe({
      next: () => {
        this.procesando.set(false);
        this.cambioPendiente.set(null);
        const nombre = `${cambio.usuario.nombres} ${cambio.usuario.apellidos}`;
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
