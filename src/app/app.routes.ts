import { Routes } from '@angular/router';
import { authGuard } from './core/guards/auth.guard';
import { LayoutComponent } from './layout/layout.component';

export const routes: Routes = [
  {
    path: '',
    component: LayoutComponent,
    children: [
      {
        path: '',
        pathMatch: 'full',
        // Bảo vệ Home: chỉ tiếp tục khi access token còn hạn sau bước kiểm tra hoặc refresh.
        canActivate: [authGuard],
        loadChildren: () =>
          import('./features/storefront/storefront.routes').then(
            (module) => module.STOREFRONT_ROUTES,
          ),
      },
      {
        path: 'admin',
        canActivate: [authGuard],
        data: { breadcrumb: 'Quản trị' },
        loadChildren: () =>
          import('./features/admin/admin.routes').then((module) => module.ADMIN_ROUTES),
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
