import { Routes } from '@angular/router';

export const routes: Routes = [
  {
    path: '',
    pathMatch: 'full',
    redirectTo: 'user-access',
  },
  {
    path: 'auth/login',
    pathMatch: 'full',
    redirectTo: 'user-access',
  },
  {
    path: 'auth/register',
    pathMatch: 'full',
    redirectTo: 'user-access',
  },
  {
    path: 'user-access',
    loadChildren: () => import('./features/auth/auth.routes').then((module) => module.AUTH_ROUTES),
  },
  {
    path: '**',
    redirectTo: 'user-access',
  },
];
