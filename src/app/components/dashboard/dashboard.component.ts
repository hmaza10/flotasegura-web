import { Component, inject } from '@angular/core';
import { SesionService } from '../../services/sesion.service';
import { DashboardOperadorComponent } from './dashboard-operador/dashboard-operador.component';
import { DashboardSupervisorComponent } from './dashboard-supervisor/dashboard-supervisor.component';

@Component({
  selector: 'app-dashboard',
  standalone: true,
  imports: [DashboardOperadorComponent, DashboardSupervisorComponent],
  template: `
    @switch (rol) {
      @case ('OPERADOR') {
        <app-dashboard-operador />
      }
      @case ('SUPERVISOR') {
        <app-dashboard-supervisor />
      }
      @default {
        <div class="card border-0 shadow-sm">
          <div class="card-body p-4 text-center text-muted">
            <i class="bi bi-tools fs-1 d-block mb-2"></i>
            El dashboard del rol {{ rol }} está en construcción.
          </div>
        </div>
      }
    }
  `
})
export class DashboardComponent {
  rol = inject(SesionService).usuario()?.rol;
}
