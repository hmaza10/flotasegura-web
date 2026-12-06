import { Component, EventEmitter, HostListener, Input, Output, inject, signal } from '@angular/core';
import { DatePipe } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { Alerta } from '../../../models/alerta';
import { ResultadoAtencion } from '../../../models/atencion';
import { AtencionService } from '../../../services/atencion.service';
import { obtenerMensajeError } from '../../../services/api-error';

@Component({
  selector: 'app-atender-alerta',
  standalone: true,
  imports: [FormsModule, DatePipe],
  template: `
    <div class="modal-fondo" (click)="cerrarModal()">
      <div class="modal-caja" role="dialog" aria-modal="true" (click)="$event.stopPropagation()">
        <div class="modal-cabecera">
          <h5><i class="bi bi-headset"></i> Atender alerta</h5>
          <button type="button" class="btn-cerrar" aria-label="Cerrar" (click)="cerrarModal()">
            <i class="bi bi-x-lg"></i>
          </button>
        </div>

        <div class="resumen">
          <div class="resumen-fila">
            <span class="placa">{{ alerta.bus.placa }}</span>
            <span class="tipo-badge" [class.tipo-velocidad]="alerta.tipo === 'EXCESO_VELOCIDAD'"
                  [class.tipo-frenada]="alerta.tipo === 'FRENADA_BRUSCA'">
              {{ alerta.tipo === 'EXCESO_VELOCIDAD' ? 'Exceso de velocidad' : 'Frenada brusca' }}
            </span>
          </div>
          <div class="resumen-dato">
            <i class="bi bi-speedometer2"></i>
            @if (alerta.tipo === 'EXCESO_VELOCIDAD') {
              {{ alerta.valorRegistrado }} km/h (límite {{ alerta.limiteAplicado }} km/h)
            } @else {
              {{ alerta.valorRegistrado }} frenadas (máx. {{ alerta.limiteAplicado }})
            }
          </div>
          <div class="resumen-dato">
            <i class="bi bi-clock"></i> {{ alerta.fechaGeneracion | date: 'dd/MM/yyyy HH:mm:ss' }}
          </div>
          <div class="resumen-dato">
            <i class="bi bi-person-badge"></i>
            @if (alerta.conductor) {
              {{ alerta.conductor.nombres }} {{ alerta.conductor.apellidos }}
              @if (alerta.conductor.telefono) {
                · <i class="bi bi-telephone-fill"></i> {{ alerta.conductor.telefono }}
              }
            } @else {
              Sin conductor asignado
            }
          </div>
        </div>

        @if (error()) {
          <div class="alert alert-danger d-flex align-items-center py-2" role="alert">
            <i class="bi bi-exclamation-circle-fill me-2"></i>
            <span>{{ error() }}</span>
          </div>
        }

        <label class="form-label fw-semibold">Resultado de la atención</label>
        <div class="opciones">
          <button type="button" class="opcion" [class.activa]="resultado() === 'ALERTA_REAL'"
                  (click)="resultado.set('ALERTA_REAL')">
            <i class="bi bi-exclamation-octagon-fill"></i>
            <strong>Alerta real</strong>
            <span>Contactar al conductor</span>
          </button>
          <button type="button" class="opcion" [class.activa]="resultado() === 'FALSA_ALARMA'"
                  (click)="resultado.set('FALSA_ALARMA')">
            <i class="bi bi-check2-circle"></i>
            <strong>Falsa alarma</strong>
            <span>No hay riesgo real</span>
          </button>
        </div>

        @if (resultado() === 'ALERTA_REAL') {
          <div class="aviso-real">
            <i class="bi bi-stopwatch"></i>
            Se iniciará la espera de la respuesta del conductor. Si no responde a tiempo, podrás escalar la alerta al supervisor.
          </div>
        }

        <div class="mb-1">
          <label for="comentario" class="form-label fw-semibold">Comentario</label>
          <textarea id="comentario" name="comentario" class="form-control" rows="3" maxlength="500"
                    placeholder="Describe qué ocurrió y qué acción se tomó"
                    [(ngModel)]="comentario"></textarea>
          <div class="contador-texto">{{ comentario.length }}/500</div>
        </div>

        <div class="d-flex justify-content-end gap-2 mt-3">
          <button type="button" class="btn btn-outline-secondary px-4" [disabled]="enviando()"
                  (click)="cerrarModal()">Cancelar</button>
          <button type="button" class="btn btn-primary px-4" [disabled]="enviando()" (click)="guardar()">
            @if (enviando()) {
              <span class="spinner-border spinner-border-sm me-2" aria-hidden="true"></span>
              Guardando...
            } @else {
              Guardar atención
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
      font-size: 0.9rem;
      color: #44506b;
      margin-top: 0.25rem;
    }
    .resumen-dato i {
      color: var(--cds-azul-medio);
      margin-right: 0.35rem;
    }
    .opciones {
      display: grid;
      grid-template-columns: 1fr 1fr;
      gap: 0.75rem;
      margin-bottom: 1rem;
    }
    .opcion {
      display: flex;
      flex-direction: column;
      align-items: center;
      gap: 0.15rem;
      padding: 0.85rem 0.5rem;
      text-align: center;
      color: #44506b;
      background: #fff;
      border: 2px solid #dfe5ef;
      border-radius: 12px;
      transition: border-color 0.15s ease, background 0.15s ease;
    }
    .opcion i {
      font-size: 1.5rem;
      color: #8a96ad;
    }
    .opcion span {
      font-size: 0.78rem;
      color: #6b7691;
    }
    .opcion:hover {
      border-color: var(--cds-azul-medio);
    }
    .opcion.activa {
      border-color: var(--cds-azul-medio);
      background: rgba(27, 79, 156, 0.07);
    }
    .opcion.activa i {
      color: var(--cds-azul-medio);
    }
    .contador-texto {
      text-align: right;
      font-size: 0.78rem;
      color: #8a96ad;
    }
    .aviso-real {
      padding: 0.6rem 0.85rem;
      margin-bottom: 1rem;
      font-size: 0.85rem;
      color: #8a6700;
      background: rgba(242, 183, 5, 0.16);
      border-radius: 10px;
    }
    .aviso-real i {
      margin-right: 0.35rem;
    }
  `]
})
export class AtenderAlertaComponent {
  private atencionService = inject(AtencionService);

  @Input({ required: true }) alerta!: Alerta;
  @Output() cerrar = new EventEmitter<void>();
  @Output() atendida = new EventEmitter<void>();

  resultado = signal<ResultadoAtencion | null>(null);
  conductorContactado = false;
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

    const resultado = this.resultado();
    if (!resultado) {
      this.error.set('Selecciona el resultado de la atención.');
      return;
    }
    if (!this.comentario.trim()) {
      this.error.set('El comentario es obligatorio.');
      return;
    }

    this.enviando.set(true);
    this.error.set('');

    this.atencionService
      .registrar({
        idAlerta: this.alerta.idAlerta,
        resultado,
        comentario: this.comentario.trim(),
        conductorContactado: false,
      })
      .subscribe({
        next: () => {
          this.enviando.set(false);
          this.atendida.emit();
        },
        error: (err) => {
          this.enviando.set(false);
          this.error.set(obtenerMensajeError(err));
        }
      });
  }
}
