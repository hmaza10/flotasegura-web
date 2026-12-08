import { Component, inject, signal } from '@angular/core';
import { Router, RouterLink, RouterLinkActive, RouterOutlet } from '@angular/router';
import { Rol } from '../../models/login';
import { SesionService } from '../../services/sesion.service';
import { ConfirmacionComponent } from '../confirmacion/confirmacion.component';

interface ItemMenu {
  titulo: string;
  icono: string;
  ruta: string;
  roles: Rol[];
}

@Component({
  selector: 'app-layout',
  standalone: true,
  imports: [RouterOutlet, RouterLink, RouterLinkActive, ConfirmacionComponent],
  templateUrl: './layout.component.html',
  styleUrl: './layout.component.css'
})
export class LayoutComponent {
  private sesionService = inject(SesionService);
  private router = inject(Router);

  usuario = this.sesionService.usuario();
  menuAbierto = signal(false);
  confirmarSalida = signal(false);
  logoError = signal(false);

  fecha = this.formatearFecha();

  private formatearFecha(): string {
    const texto = new Date().toLocaleDateString('es-PE', {
      weekday: 'long',
      day: 'numeric',
      month: 'long',
      year: 'numeric'
    });
    return texto.charAt(0).toUpperCase() + texto.slice(1);
  }

  private readonly etiquetasRol: Record<Rol, string> = {
    ADMINISTRADOR: 'Administrador',
    OPERADOR: 'Operador',
    SUPERVISOR: 'Supervisor'
  };

  private readonly menu: ItemMenu[] = [
    { titulo: 'Dashboard', icono: 'bi-speedometer2', ruta: '/dashboard', roles: ['ADMINISTRADOR', 'OPERADOR', 'SUPERVISOR'] },
    { titulo: 'Alertas', icono: 'bi-bell-fill', ruta: '/alertas', roles: ['ADMINISTRADOR', 'OPERADOR', 'SUPERVISOR'] },
    { titulo: 'Flota', icono: 'bi-geo-alt-fill', ruta: '/flota', roles: ['ADMINISTRADOR', 'OPERADOR', 'SUPERVISOR'] },
    { titulo: 'Historial', icono: 'bi-clock-history', ruta: '/historial', roles: ['ADMINISTRADOR', 'OPERADOR', 'SUPERVISOR'] },
    { titulo: 'Escaladas', icono: 'bi-arrow-up-circle-fill', ruta: '/escaladas', roles: ['SUPERVISOR'] },
    { titulo: 'Buses', icono: 'bi-bus-front-fill', ruta: '/buses', roles: ['ADMINISTRADOR'] },
    { titulo: 'Conductores', icono: 'bi-person-vcard-fill', ruta: '/conductores', roles: ['ADMINISTRADOR'] },
    { titulo: 'Usuarios', icono: 'bi-people-fill', ruta: '/usuarios', roles: ['ADMINISTRADOR'] }
  ];

  itemsVisibles = this.menu.filter((item) => this.sesionService.tieneRol(...item.roles));

  get rolEtiqueta(): string {
    return this.usuario ? this.etiquetasRol[this.usuario.rol] : '';
  }

  get iniciales(): string {
    if (!this.usuario) return '';
    return (this.usuario.nombres.charAt(0) + this.usuario.apellidos.charAt(0)).toUpperCase();
  }

  cerrarSesion() {
    this.confirmarSalida.set(false);
    this.sesionService.cerrar();
    this.router.navigate(['/login']);
  }
}
