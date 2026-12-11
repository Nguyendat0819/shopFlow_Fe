import { Routes } from '@angular/router';
import { RolePageComponent } from './pages/role-page.component';

export const ADMIN_ROUTES: Routes = [
  {
    path: 'roles',
    component: RolePageComponent,
    data: { breadcrumb: 'Quản lý vai trò' },
  },
];
