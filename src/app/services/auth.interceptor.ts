import { HttpInterceptorFn } from '@angular/common/http';
import { inject } from '@angular/core';
import { Router } from '@angular/router';
import { catchError, throwError } from 'rxjs';
import { SesionService } from './sesion.service';

const API = 'http://localhost:8080/api';

export const authInterceptor: HttpInterceptorFn = (req, next) => {
  const sesion = inject(SesionService);
  const router = inject(Router);

  const esApi = req.url.startsWith(API);
  const esLogin = req.url.includes('/auth/login');
  const credenciales = sesion.credenciales();

  if (esApi && !esLogin && credenciales) {
    req = req.clone({ setHeaders: { Authorization: `Basic ${credenciales}` } });
  }

  return next(req).pipe(
    catchError((err) => {
      if (err.status === 401 && esApi && !esLogin) {
        sesion.cerrar();
        router.navigate(['/login']);
      }
      return throwError(() => err);
    })
  );
};
