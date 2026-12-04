import { Component, inject } from '@angular/core';
import { Router } from '@angular/router';
import { SesionService } from '../../services/sesion.service';
import { ConfirmacionComponent } from '../confirmacion/confirmacion.component';

@Component({
  selector: 'app-dashboard',
  standalone: true,
  imports: [ConfirmacionComponent],
  template: `
    <div class="container py-5">
      <div class="card border-0 shadow-sm">
        <div class="card-body p-4">
          <h3 class="mb-1">Bienvenido, {{ usuario?.nombres }} {{ usuario?.apellidos }}</h3>
          <p class="text-muted mb-4">
            Rol: <span class="badge text-bg-primary">{{ usuario?.rol }}</span>
          </p>
          <button class="btn btn-outline-secondary" (click)="confirmarSalida = true">
            <i class="bi bi-box-arrow-right me-1"></i> Cerrar sesión
          </button>
        </div>
      </div>
    </div>

    <app-confirmacion
      [visible]="confirmarSalida"
      titulo="Cerrar sesión"
      mensaje="¿Seguro que deseas cerrar tu sesión?"
      icono="bi-box-arrow-right"
      textoConfirmar="Sí, cerrar sesión"
      (confirmar)="cerrarSesion()"
      (cancelar)="confirmarSalida = false" />
  `
})
export class DashboardComponent {
  private sesionService = inject(SesionService);
  private router = inject(Router);

  usuario = this.sesionService.usuario();
  confirmarSalida = false;

  cerrarSesion() {
    this.confirmarSalida = false;
    this.sesionService.cerrar();
    this.router.navigate(['/login']);
  }
}
