import { Component, EventEmitter, HostListener, Input, OnInit, Output, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { forkJoin } from 'rxjs';
import { Bus, BusRequest } from '../../../models/bus';
import { Conductor } from '../../../models/conductor';
import { BusService } from '../../../services/bus.service';
import { ConductorService } from '../../../services/conductor.service';
import { obtenerMensajeError } from '../../../services/api-error';

@Component({
  selector: 'app-bus-form',
  standalone: true,
  imports: [FormsModule],
  template: `
    <div class="modal-fondo" (click)="cerrarModal()">
      <div class="modal-caja" role="dialog" aria-modal="true" (click)="$event.stopPropagation()">
        <div class="modal-cabecera">
          <h5>
            <i [class]="'bi ' + (bus ? 'bi-pencil-square' : 'bi-plus-circle-fill')"></i>
            {{ bus ? 'Editar bus' : 'Registrar bus' }}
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
            <label for="placa" class="form-label fw-semibold">Placa</label>
            <input id="placa" class="form-control text-uppercase" maxlength="7" placeholder="ABC-123"
                   [class.is-invalid]="errores()['placa']"
                   [ngModel]="placa" (ngModelChange)="placa = $event.toUpperCase()" />
            @if (errores()['placa']) {
              <div class="invalid-feedback d-block">{{ errores()['placa'] }}</div>
            }
          </div>

          <div class="col-12 col-sm-6">
            <label for="asientos" class="form-label fw-semibold">Número de asientos</label>
            <input id="asientos" type="number" class="form-control" min="1" max="80" placeholder="Ej.: 50"
                   [class.is-invalid]="errores()['numeroAsientos']" [(ngModel)]="asientos" />
            @if (errores()['numeroAsientos']) {
              <div class="invalid-feedback d-block">{{ errores()['numeroAsientos'] }}</div>
            }
          </div>

          <div class="col-12 col-sm-6">
            <label for="marca" class="form-label fw-semibold">Marca</label>
            <input id="marca" class="form-control" maxlength="40" placeholder="Ej.: Volvo"
                   [class.is-invalid]="errores()['marca']" [(ngModel)]="marca" />
            @if (errores()['marca']) {
              <div class="invalid-feedback d-block">{{ errores()['marca'] }}</div>
            }
          </div>

          <div class="col-12 col-sm-6">
            <label for="modelo" class="form-label fw-semibold">Modelo</label>
            <input id="modelo" class="form-control" maxlength="40" placeholder="Ej.: 9700"
                   [class.is-invalid]="errores()['modelo']" [(ngModel)]="modelo" />
            @if (errores()['modelo']) {
              <div class="invalid-feedback d-block">{{ errores()['modelo'] }}</div>
            }
          </div>

          <div class="col-12">
            <label for="conductor" class="form-label fw-semibold">Conductor asignado</label>
            @if (cargando()) {
              <div class="text-muted"><span class="spinner-border spinner-border-sm me-2"></span> Cargando conductores...</div>
            } @else {
              <select id="conductor" class="form-select" [class.is-invalid]="errores()['conductor']"
                      [(ngModel)]="idConductor">
                <option [ngValue]="null">Sin conductor asignado</option>
                @for (c of disponibles(); track c.idConductor) {
                  <option [ngValue]="c.idConductor">{{ c.nombres }} {{ c.apellidos }} · DNI {{ c.dni }}</option>
                }
              </select>
              @if (errores()['conductor']) {
                <div class="invalid-feedback d-block">{{ errores()['conductor'] }}</div>
              }
              <div class="ayuda">Solo aparecen los conductores activos que aún no manejan otro bus.</div>
            }
          </div>
        </div>

        @if (idConductor == null) {
          <div class="aviso">
            <i class="bi bi-info-circle-fill"></i>
            @if (!bus) {
              Sin conductor, el bus se registrará como <strong>Inactivo</strong>.
            } @else if (bus.estado === 'ACTIVO') {
              Si lo dejas sin conductor, el bus pasará a <strong>Inactivo</strong>.
            } @else {
              El bus no podrá activarse hasta que tenga un conductor.
            }
          </div>
        } @else if (!bus) {
          <div class="aviso aviso-ok">
            <i class="bi bi-check-circle-fill"></i>
            Con conductor asignado, el bus quedará <strong>Activo</strong>.
          </div>
        }

        <div class="d-flex justify-content-end gap-2 mt-4">
          <button type="button" class="btn btn-outline-secondary px-4" [disabled]="enviando()"
                  (click)="cerrarModal()">Cancelar</button>
          <button type="button" class="btn btn-primary px-4" [disabled]="enviando() || cargando()"
                  (click)="guardar()">
            @if (enviando()) {
              <span class="spinner-border spinner-border-sm me-2" aria-hidden="true"></span>
              Guardando...
            } @else {
              {{ bus ? 'Guardar cambios' : 'Registrar bus' }}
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
    .aviso-ok {
      color: #1e7a46;
      background: rgba(46, 158, 91, 0.12);
    }
  `]
})
export class BusFormComponent implements OnInit {
  private busService = inject(BusService);
  private conductorService = inject(ConductorService);

  @Input() bus: Bus | null = null;
  @Output() cerrar = new EventEmitter<void>();
  @Output() guardado = new EventEmitter<Bus>();

  placa = '';
  marca = '';
  modelo = '';
  asientos: number | null = null;
  idConductor: number | null = null;

  disponibles = signal<Conductor[]>([]);
  cargando = signal(true);
  enviando = signal(false);
  error = signal('');
  errores = signal<Record<string, string>>({});

  ngOnInit() {
    if (this.bus) {
      this.placa = this.bus.placa;
      this.marca = this.bus.marca;
      this.modelo = this.bus.modelo;
      this.asientos = this.bus.numeroAsientos;
      this.idConductor = this.bus.conductor?.idConductor ?? null;
    }

    forkJoin({
      conductores: this.conductorService.listarActivos(),
      buses: this.busService.listarPaginado(0, 50)
    }).subscribe({
      next: ({ conductores, buses }) => {
        const ocupados = new Set(
          buses.content
            .filter((b) => b.conductor && b.idBus !== this.bus?.idBus)
            .map((b) => b.conductor!.idConductor)
        );
        this.disponibles.set(conductores.filter((c) => !ocupados.has(c.idConductor)));
        this.cargando.set(false);
      },
      error: (err) => {
        this.error.set(obtenerMensajeError(err));
        this.cargando.set(false);
      }
    });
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

    const datos: BusRequest = {
      placa: this.placa.trim().toUpperCase(),
      marca: this.marca.trim(),
      modelo: this.modelo.trim(),
      numeroAsientos: this.asientos!,
      conductor: this.idConductor != null ? { idConductor: this.idConductor } : null
    };

    this.enviando.set(true);
    this.error.set('');

    const peticion = this.bus
      ? this.busService.actualizar(this.bus.idBus, datos)
      : this.busService.crear(datos);

    peticion.subscribe({
      next: (bus) => {
        this.enviando.set(false);
        this.guardado.emit(bus);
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
    const placa = this.placa.trim().toUpperCase();

    if (!placa) {
      errores['placa'] = 'La placa es obligatoria';
    } else if (!/^[A-Z0-9]{3}-[A-Z0-9]{3}$/.test(placa)) {
      errores['placa'] = 'La placa debe tener el formato ABC-123';
    }
    if (!this.marca.trim()) {
      errores['marca'] = 'La marca es obligatoria';
    }
    if (!this.modelo.trim()) {
      errores['modelo'] = 'El modelo es obligatorio';
    }
    if (this.asientos == null || !Number.isInteger(this.asientos) || this.asientos < 1 || this.asientos > 80) {
      errores['numeroAsientos'] = 'El número de asientos debe estar entre 1 y 80';
    }

    if (this.idConductor == null) {
      errores['conductor'] = 'Debes asignar un conductor al bus';
    }

    this.errores.set(errores);
    return Object.keys(errores).length === 0;
  }
}
