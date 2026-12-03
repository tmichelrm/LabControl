import { inject } from '@angular/core';
import { CanActivateFn, Router } from '@angular/router';
import { AuthService } from '../Servicios/auth';

export const soloLogueado: CanActivateFn = () => {
  const auth = inject(AuthService);
  return auth.logueado() || inject(Router).createUrlTree(['/login']);
};

export const soloResponsable: CanActivateFn = () => {
  const auth = inject(AuthService);
  const router = inject(Router);
  if (!auth.logueado()) return router.createUrlTree(['/login']);
  return auth.esResponsable() || router.createUrlTree(['/prestamos']);
};