import { Component } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { Router } from '@angular/router';
import { LoginService } from '../../services/login.service';
import { SesionService } from '../../services/sesion.service';
import { obtenerMensajeError } from '../../services/api-error';

@Component({
  selector: 'app-login',
  standalone: true,
  imports: [FormsModule],
  templateUrl: './login.component.html',
  styleUrl: './login.component.css'
})
export class LoginComponent {
  email = '';
  password = '';
  verPassword = false;
  cargando = false;
  mensajeError = '';
  logoError = false;

  constructor(
    private loginService: LoginService,
    private sesionService: SesionService,
    private router: Router
  ) {
    if (this.sesionService.estaLogueado()) {
      this.router.navigate(['/dashboard']);
    }
  }

  iniciarSesion() {
    if (this.cargando) return;

    if (!this.email.trim() || !this.password.trim()) {
      this.mensajeError = 'Ingresa tu correo y tu contraseña.';
      return;
    }

    this.cargando = true;
    this.mensajeError = '';

    this.loginService.login({ email: this.email.trim(), password: this.password }).subscribe({
      next: (usuario) => {
        this.sesionService.guardar(usuario, this.password);
        this.cargando = false;
        this.router.navigate(['/dashboard']);
      },
      error: (err) => {
        this.cargando = false;
        this.mensajeError = obtenerMensajeError(err);
      }
    });
  }
}
