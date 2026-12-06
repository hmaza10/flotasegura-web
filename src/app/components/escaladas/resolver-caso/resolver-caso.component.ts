import { Component, EventEmitter, HostListener, Input, Output, inject, signal } from '@angular/core';
import { DatePipe } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { Atencion } from '../../../models/atencion';
import { AtencionService } from '../../../services/atencion.service';
import { obtenerMensajeError } from '../../../services/api-error';

@Component({
  selector: 'app-resolver-caso',
  standalone: true,
  imports: [FormsModule, DatePipe],
  template: `
    <div class="modal-fondo" (click)="cerrarModal()">
      <div class="modal-caja" role="dialog" aria-modal="true" (click)="$event.stopPropagation()">
        <div class="modal-cabecera">
          <h5><i class="bi bi-check2-circle"></i> Resolver caso</h5>
          <button type="button" class="btn-cerrar" aria-label="Cerrar" (click)="cerrarModal()">
            <i class="bi bi-x-lg"></i>
          </button>
        </div>

        <div class="resumen">
          <div class="resumen-fila">
            <span class="placa">{{ caso.alerta.bus.placa }}</span>
            <span class="tipo-badge" [class.tipo-velocidad]="caso.alerta.tipo === 'EXCESO_VELOCIDAD'"
                  [class.tipo-frenada]="caso.alerta.tipo === 'FRENADA_BRUSCA'">
              {{ caso.alerta.tipo === 'EXCESO_VELOCIDAD' ? 'Exceso de velocidad' : 'Frenada brusca' }}
            </span>
          </div>
          <div class="resumen-dato">
            <i class="bi bi-speedometer2"></i>
            @if (caso.alerta.tipo === 'EXCESO_VELOCIDAD') {
              {{ caso.alerta.valorRegistrado }} km/h (límite {{ caso.alerta.limiteAplicado }} km/h)
            } @else {
              {{ caso.alerta.valorRegistrado }} frenadas (máx. {{ caso.alerta.limiteAplicado }})
            }
          </div>
          <div class="resumen-dato">
            <i class="bi bi-person-badge"></i>
            @if (caso.alerta.conductor) {
              {{ caso.alerta.conductor.nombres }} {{ caso.alerta.conductor.apellidos }}
              @if (caso.alerta.conductor.telefono) {
                · <i class="bi bi-telephone-fill"></i> {{ caso.alerta.conductor.telefono }}
              }
            } @else {
              Sin conductor asignado
            }
          </div>
          <div class="resumen-dato">
            <i class="bi bi-chat-left-text"></i> Operador: {{ caso.comentario }}
          </div>
          <div class="resumen-dato">
            <i class="bi bi-clock"></i> Escalada el {{ caso.fechaEscalamiento | date: 'dd/MM/yyyy HH:mm:ss' }}
          </div>
        </div>

        @if (error()) {
          <div class="alert alert-danger d-flex align-items-center py-2" role="alert">
            <i class="bi bi-exclamation-circle-fill me-2"></i>
            <span>{{ error() }}</span>
          </div>
        }

        <label for="comentario" class="form-label fw-semibold">¿Qué acción tomaste?</label>
        <textarea id="comentario" name="comentario" class="form-control" rows="4" maxlength="500"
                  placeholder="Ej.: Me comuniqué con la empresa y se coordinó la detención del bus en el siguiente paradero"
                  [(ngModel)]="comentario"></textarea>
        <div class="contador-texto">{{ comentario.length }}/500</div>

        <div class="d-flex justify-content-end gap-2 mt-3">
          <button type="button" class="btn btn-outline-secondary px-4" [disabled]="enviando()"
                  (click)="cerrarModal()">Cancelar</button>
          <button type="button" class="btn btn-primary px-4" [disabled]="enviando()" (click)="guardar()">
            @if (enviando()) {
              <span class="spinner-border spinner-border-sm me-2" aria-hidden="true"></span>
              Guardando...
            } @else {
              Resolver caso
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
      max-width: 520px;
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
      color: #1e7a46;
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
      margin-bottom: 1rem;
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
    .contador-texto {
      text-align: right;
      font-size: 0.78rem;
      color: #8a96ad;
    }
  `]
})
export class ResolverCasoComponent {
  private atencionService = inject(AtencionService);

  @Input({ required: true }) caso!: Atencion;
  @Output() cerrar = new EventEmitter<void>();
  @Output() resuelto = new EventEmitter<void>();

  comentario = '';
  enviando = signal(false);
  error = signal('');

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
    if (this.enviando()) return;

    if (!this.comentario.trim()) {
      this.error.set('Indica qué acción tomaste para resolver el caso.');
      return;
    }

    this.enviando.set(true);
    this.error.set('');

    this.atencionService.resolver(this.caso.alerta.idAlerta, this.comentario.trim()).subscribe({
      next: () => {
        this.enviando.set(false);
        this.resuelto.emit();
      },
      error: (err) => {
        this.enviando.set(false);
        this.error.set(obtenerMensajeError(err));
      }
    });
  }
}
