import { Component, EventEmitter, HostListener, Input, OnInit, Output, inject, signal } from '@angular/core';
import { DatePipe } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { Atencion, UsuarioResumen } from '../../../models/atencion';
import { AlertaService } from '../../../services/alerta.service';
import { AtencionService } from '../../../services/atencion.service';
import { obtenerMensajeError } from '../../../services/api-error';

@Component({
  selector: 'app-escalar-alerta',
  standalone: true,
  imports: [FormsModule, DatePipe],
  template: `
    <div class="modal-fondo" (click)="cerrarModal()">
      <div class="modal-caja" role="dialog" aria-modal="true" (click)="$event.stopPropagation()">
        <div class="modal-cabecera">
          <h5><i class="bi bi-arrow-up-circle-fill"></i> Escalar al supervisor</h5>
          <button type="button" class="btn-cerrar" aria-label="Cerrar" (click)="cerrarModal()">
            <i class="bi bi-x-lg"></i>
          </button>
        </div>

        <div class="resumen">
          <div class="resumen-fila">
            <span class="placa">{{ atencion.alerta.bus.placa }}</span>
            <span class="tipo-badge" [class.tipo-velocidad]="atencion.alerta.tipo === 'EXCESO_VELOCIDAD'"
                  [class.tipo-frenada]="atencion.alerta.tipo === 'FRENADA_BRUSCA'">
              {{ atencion.alerta.tipo === 'EXCESO_VELOCIDAD' ? 'Exceso de velocidad' : 'Frenada brusca' }}
            </span>
          </div>
          <div class="resumen-dato">
            <i class="bi bi-clock"></i> Atendida el {{ atencion.fechaAtencion | date: 'dd/MM/yyyy HH:mm:ss' }}
          </div>
          <div class="resumen-dato">
            <i class="bi bi-chat-left-text"></i> {{ atencion.comentario }}
          </div>
        </div>

        <div class="aviso">
          <i class="bi bi-info-circle-fill"></i>
          Solo se escala cuando el conductor no respondió dentro del tiempo definido desde la atención.
        </div>

        @if (error()) {
          <div class="alert alert-danger d-flex align-items-center py-2" role="alert">
            <i class="bi bi-exclamation-circle-fill me-2"></i>
            <span>{{ error() }}</span>
          </div>
        }

        <label for="supervisor" class="form-label fw-semibold">Supervisor</label>
        @if (cargando()) {
          <div class="text-muted"><span class="spinner-border spinner-border-sm me-2"></span> Cargando supervisores...</div>
        } @else {
          <select id="supervisor" name="supervisor" class="form-select" [(ngModel)]="idSupervisor">
            <option [ngValue]="null">Selecciona un supervisor</option>
            @for (s of supervisores(); track s.idUsuario) {
              <option [ngValue]="s.idUsuario">{{ s.nombres }} {{ s.apellidos }}</option>
            }
          </select>
        }

        <div class="d-flex justify-content-end gap-2 mt-4">
          <button type="button" class="btn btn-outline-secondary px-4" [disabled]="enviando()"
                  (click)="cerrarModal()">Cancelar</button>
          <button type="button" class="btn btn-primary px-4" [disabled]="enviando() || cargando()"
                  (click)="escalar()">
            @if (enviando()) {
              <span class="spinner-border spinner-border-sm me-2" aria-hidden="true"></span>
              Escalando...
            } @else {
              Escalar alerta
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
      max-width: 500px;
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
      margin-bottom: 1rem;
    }
    .modal-cabecera h5 {
      margin: 0;
      font-weight: 800;
      color: var(--cds-azul);
    }
    .modal-cabecera h5 i {
      color: #c0392b;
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
    .resumen {
      padding: 0.9rem 1rem;
      margin-bottom: 0.85rem;
      background: #f7f9fc;
      border: 1px solid #e8edf5;
      border-radius: 12px;
    }
    .resumen-fila {
      display: flex;
      align-items: center;
      gap: 0.6rem;
      margin-bottom: 0.5rem;
    }
    .resumen-dato {
      margin-top: 0.25rem;
      font-size: 0.9rem;
      color: #44506b;
    }
    .resumen-dato i {
      margin-right: 0.35rem;
      color: var(--cds-azul-medio);
    }
    .aviso {
      padding: 0.6rem 0.85rem;
      margin-bottom: 1rem;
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
export class EscalarAlertaComponent implements OnInit {
  private alertaService = inject(AlertaService);
  private atencionService = inject(AtencionService);

  @Input({ required: true }) atencion!: Atencion;
  @Output() cerrar = new EventEmitter<void>();
  @Output() escalada = new EventEmitter<void>();

  supervisores = signal<UsuarioResumen[]>([]);
  idSupervisor: number | null = null;
  cargando = signal(true);
  enviando = signal(false);
  error = signal('');

  ngOnInit() {
    this.atencionService.listarSupervisores().subscribe({
      next: (lista) => {
        if (lista.length === 1) {
          this.idSupervisor = lista[0].idUsuario;
        }
        this.supervisores.set(lista);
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

  escalar() {
    if (this.enviando()) return;

    if (this.idSupervisor == null) {
      this.error.set('Selecciona el supervisor al que se escalará la alerta.');
      return;
    }

    this.enviando.set(true);
    this.error.set('');

    this.alertaService.escalar(this.atencion.alerta.idAlerta, this.idSupervisor).subscribe({
      next: () => {
        this.enviando.set(false);
        this.escalada.emit();
      },
      error: (err) => {
        this.enviando.set(false);
        this.error.set(obtenerMensajeError(err));
      }
    });
  }
}
