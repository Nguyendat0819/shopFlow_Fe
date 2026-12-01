import { Routes } from '@angular/router';
import { LayoutComponent } from './layout/layout.component';
import { WorkspacePlaceholderComponent } from './shared/components/workspace-placeholder/workspace-placeholder.component';

export const routes: Routes = [
  {
    path: '',
    component: LayoutComponent,
    children: [
      {
        path: '',
        component: WorkspacePlaceholderComponent,
      },
    ],
  },
  {
    path: '**',
    redirectTo: '',
  },
];
