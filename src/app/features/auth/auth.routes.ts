import { Routes } from '@angular/router';
import { AuthPageComponent } from '@features/auth/pages/auth-page.component';

export const AUTH_ROUTES: Routes = [
  {
    path: '',
    component: AuthPageComponent,
  },
];
