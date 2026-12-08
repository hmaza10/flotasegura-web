import { Component, EventEmitter, HostListener, Input, OnInit, Output, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { RolUsuario, Usuario, UsuarioRequest } from '../../../models/usuario';
import { SesionService } from '../../../services/sesion.service';
import { UsuarioService } from '../../../services/usuario.service';
import { obtenerMensajeError } from '../../../services/api-error';

@Component({
  selector: 'app-usuario-form',
  standalone: true,
  imports: [FormsModule],
  template: `
    <div class="modal-fondo" (click)="cerrarModal()">
      <div class="modal-caja" role="dialog" aria-modal="true" (click)="$event.stopPropagation()">
        <div class="modal-cabecera">
          <h5>
            <i [class]="'bi ' + (usuario ? 'bi-pencil-square' : 'bi-person-plus-fill')"></i>
            {{ usuario ? 'Editar usuario' : 'Registrar usuario' }}
          </h5>
          <button type="button" class="btn-cerrar" aria-label="Cerrar" (click)="cerrarModal()">
            <i class="bi bi-x-lg"></i>
          </button>
        </div>

        @if (error()) {
          <div class="alert alert-danger d-flex align-items-center py-2" role="alert">
            <i class="bi bi-exclamation-circle-fill me-2"></i>
            <span>{{ error() }}</span>
          </div>
        }

        <div class="row g-3">
          <div class="col-12 col-sm-6">
            <label for="nombres" class="form-label fw-semibold">Nombres</label>
            <input id="nombres" class="form-control" maxlength="80" placeholder="Ej.: Pedro Luis"
                   [class.is-invalid]="errores()['nombres']" [(ngModel)]="nombres" />
            @if (errores()['nombres']) {
              <div class="invalid-feedback d-block">{{ errores()['nombres'] }}</div>
            }
          </div>

          <div class="col-12 col-sm-6">
            <label for="apellidos" class="form-label fw-semibold">Apellidos</label>
            <input id="apellidos" class="form-control" maxlength="80" placeholder="Ej.: Salazar Ruiz"
                   [class.is-invalid]="errores()['apellidos']" [(ngModel)]="apellidos" />
            @if (errores()['apellidos']) {
              <div class="invalid-feedback d-block">{{ errores()['apellidos'] }}</div>
            }
          </div>

          <div class="col-12">
            <label for="email" class="form-label fw-semibold">Correo electrónico</label>
            <input id="email" type="email" class="form-control" maxlength="120" autocomplete="off"
                   placeholder="usuario@flotasegura.com"
                   [class.is-invalid]="errores()['email']" [(ngModel)]="email" />
            @if (errores()['email']) {
              <div class="invalid-feedback d-block">{{ errores()['email'] }}</div>
            }
          </div>

          <div class="col-12">
            <label for="rol" class="form-label fw-semibold">Rol</label>
            <select id="rol" class="form-select" [class.is-invalid]="errores()['rol']"
                    [(ngModel)]="idRol" [disabled]="esPropio">
              <option [ngValue]="null">Selecciona un rol</option>
              @for (r of roles; track r.idRol) {
                <option [ngValue]="r.idRol">{{ etiquetaRol(r) }}</option>
              }
            </select>
            @if (errores()['rol']) {
              <div class="invalid-feedback d-block">{{ errores()['rol'] }}</div>
            } @else if (esPropio) {
              <div class="ayuda">No puedes cambiar tu propio rol.</div>
            } @else if (descripcionRol) {
              <div class="ayuda"><i class="bi bi-info-circle"></i> {{ descripcionRol }}</div>
            }
          </div>

          <div class="col-12 col-sm-6">
            <label for="password" class="form-label fw-semibold">
              {{ usuario ? 'Nueva contraseña' : 'Contraseña' }}
            </label>
            <div class="input-group">
              <input id="password" class="form-control" autocomplete="new-password"
                     [type]="verPassword ? 'text' : 'password'"
                     [placeholder]="usuario ? 'Vacía para no cambiarla' : 'Mínimo 6 caracteres'"
                     [class.is-invalid]="errores()['password']" [(ngModel)]="password" />
              <button type="button" class="btn btn-outline-secondary"
                      [attr.aria-label]="verPassword ? 'Ocultar contraseña' : 'Mostrar contraseña'"
                      (click)="verPassword = !verPassword">
                <i class="bi" [class.bi-eye]="!verPassword" [class.bi-eye-slash]="verPassword"></i>
              </button>
            </div>
            @if (errores()['password']) {
              <div class="invalid-feedback d-block">{{ errores()['password'] }}</div>
            }
          </div>

          <div class="col-12 col-sm-6">
            <label for="confirmar" class="form-label fw-semibold">Confirmar contraseña</label>
            <input id="confirmar" class="form-control" autocomplete="new-password"
                   [type]="verPassword ? 'text' : 'password'" placeholder="Repite la contraseña"
                   [class.is-invalid]="errores()['confirmar']" [(ngModel)]="confirmar" />
            @if (errores()['confirmar']) {
              <div class="invalid-feedback d-block">{{ errores()['confirmar'] }}</div>
            }
          </div>
        </div>

        @if (esPropio) {
          <div class="aviso">
            <i class="bi bi-info-circle-fill"></i>
            Si cambias tu correo o tu contraseña, tendrás que iniciar sesión de nuevo.
          </div>
        }

        <div class="d-flex justify-content-end gap-2 mt-4">
          <button type="button" class="btn btn-outline-secondary px-4" [disabled]="enviando()"
                  (click)="cerrarModal()">Cancelar</button>
          <button type="button" class="btn btn-primary px-4" [disabled]="enviando()" (click)="guardar()">
            @if (enviando()) {
              <span class="spinner-border spinner-border-sm me-2" aria-hidden="true"></span>
              Guardando...
            } @else {
              {{ usuario ? 'Guardar cambios' : 'Registrar usuario' }}
            }
          </button>
        </div>
      </div>
    </div>
  `,
  styles: [`
    .modal-fondo {
      position: fixed;
      inset: 0;
      z-index: 2000;
      display: flex;
      align-items: center;
      justify-content: center;
      padding: 1rem;
      overflow-y: auto;
      background: rgba(11, 42, 91, 0.55);
      backdrop-filter: blur(3px);
    }
    .modal-caja {
      width: 100%;
      max-width: 580px;
      padding: 1.5rem 1.75rem;
      background: #fff;
      border-radius: 16px;
      border-top: 4px solid var(--cds-dorado);
      box-shadow: 0 20px 50px rgba(11, 42, 91, 0.35);
    }
    .modal-cabecera {
      display: flex;
      align-items: center;
      justify-content: space-between;
      margin-bottom: 1.25rem;
    }
    .modal-cabecera h5 {
      margin: 0;
      font-weight: 800;
      color: var(--cds-azul);
    }
    .modal-cabecera h5 i {
      color: var(--cds-dorado);
      margin-right: 0.4rem;
    }
    .btn-cerrar {
      width: 34px;
      height: 34px;
      color: #5b6780;
      background: #eef2f9;
      border: 0;
      border-radius: 8px;
    }
    .ayuda {
      margin-top: 0.3rem;
      font-size: 0.8rem;
      color: #6b7691;
    }
    .aviso {
      padding: 0.6rem 0.85rem;
      margin-top: 1rem;
      font-size: 0.85rem;
      color: #8a6700;
      background: rgba(242, 183, 5, 0.16);
      border-radius: 10px;
    }
    .aviso i {
      margin-right: 0.35rem;
    }
  `]
})
export class UsuarioFormComponent implements OnInit {
  private usuarioService = inject(UsuarioService);
  private sesionService = inject(SesionService);

  @Input() usuario: Usuario | null = null;
  @Input({ required: true }) roles!: RolUsuario[];
  @Output() cerrar = new EventEmitter<void>();
  @Output() guardado = new EventEmitter<Usuario>();

  nombres = '';
  apellidos = '';
  email = '';
  idRol: number | null = null;
  password = '';
  confirmar = '';
  verPassword = false;

  enviando = signal(false);
  error = signal('');
  errores = signal<Record<string, string>>({});

  private readonly etiquetas: Record<string, string> = {
    ADMINISTRADOR: 'Administrador',
    OPERADOR: 'Operador',
    SUPERVISOR: 'Supervisor'
  };

  get esPropio(): boolean {
    return !!this.usuario && this.usuario.idUsuario === this.sesionService.usuario()?.idUsuario;
  }

  get descripcionRol(): string {
    return this.roles.find((r) => r.idRol === this.idRol)?.descripcion ?? '';
  }

  etiquetaRol(rol: RolUsuario): string {
    return this.etiquetas[rol.nombre] ?? rol.nombre;
  }

  ngOnInit() {
    if (this.usuario) {
      this.nombres = this.usuario.nombres;
      this.apellidos = this.usuario.apellidos;
      this.email = this.usuario.email;
      this.idRol = this.usuario.rol.idRol;
    }
  }

  @HostListener('document:keydown.escape')
  alPresionarEscape() {
    this.cerrarModal();
  }

  cerrarModal() {
    if (!this.enviando()) {
      this.cerrar.emit();
    }
  }

  guardar() {
    if (this.enviando() || !this.validar()) return;

    const datos: UsuarioRequest = {
      nombres: this.nombres.trim(),
      apellidos: this.apellidos.trim(),
      email: this.email.trim().toLowerCase(),
      rol: { idRol: this.idRol! }
    };
    if (this.password) {
      datos.password = this.password;
    }

    this.enviando.set(true);
    this.error.set('');

    const peticion = this.usuario
      ? this.usuarioService.actualizar(this.usuario.idUsuario, datos)
      : this.usuarioService.crear(datos);

    peticion.subscribe({
      next: (usuario) => {
        this.enviando.set(false);
        this.guardado.emit(usuario);
      },
      error: (err) => {
        this.enviando.set(false);
        const cuerpo = err?.error;
        if (cuerpo && typeof cuerpo === 'object' && !cuerpo.mensaje && !cuerpo.status) {
          this.errores.set(cuerpo);
        } else {
          this.error.set(obtenerMensajeError(err));
        }
      }
    });
  }

  private validar(): boolean {
    const errores: Record<string, string> = {};
    const email = this.email.trim().toLowerCase();

    if (!this.nombres.trim()) {
      errores['nombres'] = 'Los nombres son obligatorios';
    }
    if (!this.apellidos.trim()) {
      errores['apellidos'] = 'Los apellidos son obligatorios';
    }
    if (!email) {
      errores['email'] = 'El correo es obligatorio';
    } else if (!/^[\w.+-]+@[\w-]+(\.[\w-]+)+$/.test(email)) {
      errores['email'] = 'El correo no tiene un formato válido';
    }
    if (this.idRol == null) {
      errores['rol'] = 'Debes seleccionar un rol';
    }

    const creando = !this.usuario;
    if (creando && !this.password) {
      errores['password'] = 'La contraseña es obligatoria';
    } else if (this.password && this.password.length < 6) {
      errores['password'] = 'La contraseña debe tener al menos 6 caracteres';
    }
    if (this.password && this.password !== this.confirmar) {
      errores['confirmar'] = 'Las contraseñas no coinciden';
    }

    this.errores.set(errores);
    return Object.keys(errores).length === 0;
  }
}
