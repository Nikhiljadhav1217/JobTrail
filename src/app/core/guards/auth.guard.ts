import { inject } from '@angular/core';
import { CanActivateFn, Router } from '@angular/router';
import { AuthService } from '../services/auth.service';

/** Protects routes until Firebase has restored the session and its role. */
export const authGuard: CanActivateFn = async (_route, state) => {
  const auth = inject(AuthService);
  const router = inject(Router);

  await auth.waitUntilReady();
  if (auth.isLoggedIn()) return true;
  return router.createUrlTree(['/login'], { queryParams: { returnUrl: state.url } });
};

/** Manager-only pages are never granted to technician accounts. */
export const managerGuard: CanActivateFn = async () => {
  const auth = inject(AuthService);
  const router = inject(Router);
  await auth.waitUntilReady();
  if (!auth.isLoggedIn()) return router.createUrlTree(['/login']);
  return auth.isManager() ? true : router.createUrlTree(['/my-work']);
};

/** Technician workspace entry point. Managers are sent back to their dashboard. */
export const technicianGuard: CanActivateFn = async () => {
  const auth = inject(AuthService);
  const router = inject(Router);
  await auth.waitUntilReady();
  if (!auth.isLoggedIn()) return router.createUrlTree(['/login']);
  return auth.isTechnician() ? true : router.createUrlTree(['/dashboard']);
};
