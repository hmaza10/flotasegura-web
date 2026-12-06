import { Component, inject } from '@angular/core';
import { SesionService } from '../../services/sesion.service';
import { DashboardAdminComponent } from './dashboard-admin/dashboard-admin.component';
import { DashboardOperadorComponent } from './dashboard-operador/dashboard-operador.component';
import { DashboardSupervisorComponent } from './dashboard-supervisor/dashboard-supervisor.component';

@Component({
  selector: 'app-dashboard',
  standalone: true,
  imports: [DashboardAdminComponent, DashboardOperadorComponent, DashboardSupervisorComponent],
  template: `
    @switch (rol) {
      @case ('ADMINISTRADOR') {
        <app-dashboard-admin />
      }
      @case ('OPERADOR') {
        <app-dashboard-operador />
      }
      @case ('SUPERVISOR') {
        <app-dashboard-supervisor />
      }
    }
  `
})
export class DashboardComponent {
  rol = inject(SesionService).usuario()?.rol;
}
