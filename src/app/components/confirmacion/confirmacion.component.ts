import { Component, EventEmitter, HostListener, Input, Output } from '@angular/core';

@Component({
  selector: 'app-confirmacion',
  standalone: true,
  template: `
    @if (visible) {
      <div class="confirmacion-fondo" (click)="cancelar.emit()">
        <div class="confirmacion-caja" role="dialog" aria-modal="true" (click)="$event.stopPropagation()">
          <div class="confirmacion-icono"><i [class]="'bi ' + icono"></i></div>
          <h5 class="confirmacion-titulo">{{ titulo }}</h5>
          <p class="confirmacion-mensaje">{{ mensaje }}</p>
          <div class="d-flex gap-2 justify-content-center">
            <button type="button" class="btn btn-outline-secondary px-4" (click)="cancelar.emit()">
              {{ textoCancelar }}
            </button>
            <button type="button" class="btn btn-primary px-4" (click)="confirmar.emit()">
              {{ textoConfirmar }}
            </button>
          </div>
        </div>
      </div>
    }
  `,
  styles: [`
    .confirmacion-fondo {
      position: fixed;
      inset: 0;
      z-index: 2000;
      display: flex;
      align-items: center;
      justify-content: center;
      padding: 1rem;
      background: rgba(11, 42, 91, 0.55);
      backdrop-filter: blur(3px);
      animation: aparecer 0.15s ease-out;
    }
    .confirmacion-caja {
      width: 100%;
      max-width: 400px;
      padding: 2rem 1.75rem 1.5rem;
      text-align: center;
      background: #fff;
      border-radius: 16px;
      border-top: 4px solid var(--cds-dorado);
      box-shadow: 0 20px 50px rgba(11, 42, 91, 0.35);
      animation: subir 0.18s ease-out;
    }
    .confirmacion-icono {
      width: 60px;
      height: 60px;
      margin: 0 auto 1rem;
      border-radius: 50%;
      display: flex;
      align-items: center;
      justify-content: center;
      font-size: 1.8rem;
      color: #b98a00;
      background: rgba(242, 183, 5, 0.18);
    }
    .confirmacion-titulo {
      font-weight: 700;
      color: var(--cds-azul);
    }
    .confirmacion-mensaje {
      color: #5b6780;
      margin-bottom: 1.5rem;
    }
    @keyframes aparecer {
      from { opacity: 0; }
      to { opacity: 1; }
    }
    @keyframes subir {
      from { opacity: 0; transform: translateY(12px) scale(0.97); }
      to { opacity: 1; transform: none; }
    }
  `]
})
export class ConfirmacionComponent {
  @Input() visible = false;
  @Input() titulo = '¿Estás seguro?';
  @Input() mensaje = '';
  @Input() icono = 'bi-question-circle';
  @Input() textoConfirmar = 'Aceptar';
  @Input() textoCancelar = 'Cancelar';

  @Output() confirmar = new EventEmitter<void>();
  @Output() cancelar = new EventEmitter<void>();

  @HostListener('document:keydown.escape')
  alPresionarEscape() {
    if (this.visible) {
      this.cancelar.emit();
    }
  }
}
