import {
  ApplicationConfig,
  provideZoneChangeDetection,
} from '@angular/core';
import { provideHttpClient, withInterceptors } from '@angular/common/http';
import { provideAnimationsAsync } from '@angular/platform-browser/animations/async';
import { provideRouter, withComponentInputBinding } from '@angular/router';
import { vi_VN, provideNzI18n } from 'ng-zorro-antd/i18n';
import { provideNzIcons } from 'ng-zorro-antd/icon';
import {
  HomeOutline,
  LeftCircleOutline,
  MenuOutline,
  RightCircleOutline,
} from '@ant-design/icons-angular/icons';
import { AUTH_CONFIG } from '@platform/shared';
import { SS_DEFAULT_ERROR_MESSAGES, SS_ERROR_MESSAGES } from '@platform/ui-kit';
import { environment } from '@env/environment';
import { authInterceptor } from './core/http/auth.interceptor';
import { routes } from './app.routes';

export const appConfig: ApplicationConfig = {
  providers: [
    provideZoneChangeDetection({ eventCoalescing: true }),
    provideRouter(routes, withComponentInputBinding()),
    provideHttpClient(withInterceptors([authInterceptor])),
    provideAnimationsAsync(),
    provideNzI18n(vi_VN),
    provideNzIcons([HomeOutline, LeftCircleOutline, MenuOutline, RightCircleOutline]),
    {
      provide: AUTH_CONFIG,
      useValue: environment.auth,
    },
    {
      provide: SS_ERROR_MESSAGES,
      useValue: SS_DEFAULT_ERROR_MESSAGES,
    },
  ],
};
