import { Component, EventEmitter, HostListener, Input, OnInit, Output, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { Conductor, ConductorRequest } from '../../../models/conductor';
import { ConductorService } from '../../../services/conductor.service';
import { obtenerMensajeError } from '../../../services/api-error';

@Component({
  selector: 'app-conductor-form',
  standalone: true,
  imports: [FormsModule],
  template: `
    <div class="modal-fondo" (click)="cerrarModal()">
      <div class="modal-caja" role="dialog" aria-modal="true" (click)="$event.stopPropagation()">
        <div class="modal-cabecera">
          <h5>
            <i [class]="'bi ' + (conductor ? 'bi-pencil-square' : 'bi-person-plus-fill')"></i>
            {{ conductor ? 'Editar conductor' : 'Registrar conductor' }}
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
            <input id="nombres" class="form-control" maxlength="80" placeholder="Ej.: Carlos Alberto"
                   [class.is-invalid]="errores()['nombres']" [(ngModel)]="nombres" />
            @if (errores()['nombres']) {
              <div class="invalid-feedback d-block">{{ errores()['nombres'] }}</div>
            }
          </div>

          <div class="col-12 col-sm-6">
            <label for="apellidos" class="form-label fw-semibold">Apellidos</label>
            <input id="apellidos" class="form-control" maxlength="80" placeholder="Ej.: Mendoza Díaz"
                   [class.is-invalid]="errores()['apellidos']" [(ngModel)]="apellidos" />
            @if (errores()['apellidos']) {
              <div class="invalid-feedback d-block">{{ errores()['apellidos'] }}</div>
            }
          </div>

          <div class="col-12 col-sm-6">
            <label for="dni" class="form-label fw-semibold">DNI</label>
            <input id="dni" class="form-control" inputmode="numeric" maxlength="8" placeholder="8 dígitos"
                   [class.is-invalid]="errores()['dni']" [value]="dni"
                   (input)="dni = soloDigitos($event, 8)" />
            @if (errores()['dni']) {
              <div class="invalid-feedback d-block">{{ errores()['dni'] }}</div>
            }
          </div>

          <div class="col-12 col-sm-6">
            <label for="licencia" class="form-label fw-semibold">Licencia de conducir</label>
            <input id="licencia" class="form-control" maxlength="9" placeholder="Q12345678"
                   [class.is-invalid]="errores()['licencia']" [value]="licencia"
                   (input)="licencia = licenciaValida($event)" />
            @if (errores()['licencia']) {
              <div class="invalid-feedback d-block">{{ errores()['licencia'] }}</div>
            }
          </div>

          <div class="col-12 col-sm-6">
            <label for="telefono" class="form-label fw-semibold">Teléfono</label>
            <input id="telefono" class="form-control" inputmode="numeric" maxlength="9" placeholder="9XXXXXXXX"
                   [class.is-invalid]="errores()['telefono']" [value]="telefono"
                   (input)="telefono = soloDigitos($event, 9)" />
            @if (errores()['telefono']) {
              <div class="invalid-feedback d-block">{{ errores()['telefono'] }}</div>
            } @else {
              <div class="ayuda">El centro de control llamará a este número ante una alerta.</div>
            }
          </div>
        </div>

        <div class="d-flex justify-content-end gap-2 mt-4">
          <button type="button" class="btn btn-outline-secondary px-4" [disabled]="enviando()"
                  (click)="cerrarModal()">Cancelar</button>
          <button type="button" class="btn btn-primary px-4" [disabled]="enviando()" (click)="guardar()">
            @if (enviando()) {
              <span class="spinner-border spinner-border-sm me-2" aria-hidden="true"></span>
              Guardando...
            } @else {
              {{ conductor ? 'Guardar cambios' : 'Registrar conductor' }}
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
      max-width: 560px;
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
  `]
})
export class ConductorFormComponent implements OnInit {
  private conductorService = inject(ConductorService);

  @Input() conductor: Conductor | null = null;
  @Output() cerrar = new EventEmitter<void>();
  @Output() guardado = new EventEmitter<Conductor>();

  nombres = '';
  apellidos = '';
  dni = '';
  licencia = '';
  telefono = '';

  enviando = signal(false);
  error = signal('');
  errores = signal<Record<string, string>>({});

  ngOnInit() {
    if (this.conductor) {
      this.nombres = this.conductor.nombres;
      this.apellidos = this.conductor.apellidos;
      this.dni = this.conductor.dni;
      this.licencia = this.conductor.licencia;
      this.telefono = this.conductor.telefono;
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

  soloDigitos(evento: Event, maximo: number): string {
    const campo = evento.target as HTMLInputElement;
    campo.value = campo.value.replace(/\D/g, '').slice(0, maximo);
    return campo.value;
  }

  licenciaValida(evento: Event): string {
    const campo = evento.target as HTMLInputElement;
    campo.value = campo.value.toUpperCase().replace(/[^A-Z0-9]/g, '').slice(0, 9);
    return campo.value;
  }

  guardar() {
    if (this.enviando() || !this.validar()) return;

    const datos: ConductorRequest = {
      nombres: this.nombres.trim(),
      apellidos: this.apellidos.trim(),
      dni: this.dni,
      licencia: this.licencia,
      telefono: this.telefono
    };

    this.enviando.set(true);
    this.error.set('');

    const peticion = this.conductor
      ? this.conductorService.actualizar(this.conductor.idConductor, datos)
      : this.conductorService.crear(datos);

    peticion.subscribe({
      next: (conductor) => {
        this.enviando.set(false);
        this.guardado.emit(conductor);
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

    if (!this.nombres.trim()) {
      errores['nombres'] = 'Los nombres son obligatorios';
    }
    if (!this.apellidos.trim()) {
      errores['apellidos'] = 'Los apellidos son obligatorios';
    }
    if (!/^\d{8}$/.test(this.dni)) {
      errores['dni'] = 'El DNI debe tener 8 dígitos';
    }
    if (!/^[A-Z]\d{8}$/.test(this.licencia)) {
      errores['licencia'] = 'La licencia debe tener una letra seguida de 8 dígitos';
    }
    if (!/^9\d{8}$/.test(this.telefono)) {
      errores['telefono'] = 'El teléfono debe tener 9 dígitos y empezar con 9';
    }

    this.errores.set(errores);
    return Object.keys(errores).length === 0;
  }
}
