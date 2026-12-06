import { inject } from '@angular/core';
import { CanActivateFn, Router } from '@angular/router';
import { Auth } from './auth';

export const roleGuard = (roles: string[]): CanActivateFn => () => {
  const auth = inject(Auth);
  const router = inject(Router);
  const rol = auth.usuario()?.rol;
  return rol && roles.includes(rol) ? true : router.createUrlTree(['/dashboard']);
};