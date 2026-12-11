import { Routes } from '@angular/router';
import { HomePageComponent } from './pages/home-page.component';

export const STOREFRONT_ROUTES: Routes = [
  {
    path: '',
    component: HomePageComponent,
    data: { breadcrumb: 'Trang chủ' },
  },
];
