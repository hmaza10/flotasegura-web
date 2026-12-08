import { Routes } from '@angular/router';
import { LoginComponent } from './components/login/login.component';
import { LayoutComponent } from './components/layout/layout.component';
import { DashboardComponent } from './components/dashboard/dashboard.component';
import { sesionGuard } from './services/sesion.guard';
import { AlertasComponent } from './components/alertas/alertas.component';
import { FlotaComponent } from './components/flota/flota.component';
import { HistorialComponent } from './components/historial/historial.component';
import { EscaladasComponent } from './components/escaladas/escaladas.component';
import { BusesComponent } from './components/buses/buses.component';
import { ConductoresComponent } from './components/conductores/conductores.component';
import { UsuariosComponent } from './components/usuarios/usuarios.component';

export const routes: Routes = [
  { path: 'login', component: LoginComponent },
  {
    path: '',
    component: LayoutComponent,
    canActivate: [sesionGuard],
    children: [
      { path: '', redirectTo: 'dashboard', pathMatch: 'full' },
      { path: 'dashboard', component: DashboardComponent },
      { path: 'alertas', component: AlertasComponent },
      { path: 'flota', component: FlotaComponent },
      { path: 'historial', component: HistorialComponent },
      { path: 'escaladas', component: EscaladasComponent },
      { path: 'buses', component: BusesComponent },
      { path: 'conductores', component: ConductoresComponent },
      { path: 'usuarios', component: UsuariosComponent }
    ]
  },
  { path: '**', redirectTo: 'dashboard' }
];
