import { Routes } from '@angular/router';
import { LayoutComponent } from './layout/layout.component';

export const routes: Routes = [
  {
    path: '',
    component: LayoutComponent,
    children: [
      {
        path: '',
        pathMatch: 'full',
        loadChildren: () =>
          import('./features/storefront/storefront.routes').then((module) => module.STOREFRONT_ROUTES),
      },
    ],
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
