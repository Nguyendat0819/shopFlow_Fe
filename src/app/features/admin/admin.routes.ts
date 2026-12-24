import { Routes } from '@angular/router';
import { MenuPageComponent } from './pages/menu-page.component';
import { RolePageComponent } from './pages/role-page.component';

export const ADMIN_ROUTES: Routes = [
  {
    path: 'roles',
    component: RolePageComponent,
    data: { breadcrumb: 'Quản lý vai trò' },
  },
  {
    path: 'menus',
    component: MenuPageComponent,
    data: { breadcrumb: 'Quản lý menu' },
  },
];
