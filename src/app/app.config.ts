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
  CalendarOutline,
  CaretDownOutline,
  CaretUpOutline,
  CheckCircleFill,
  CheckCircleOutline,
  CloseCircleFill,
  CloseCircleOutline,
  CloseOutline,
  DeleteOutline,
  DoubleLeftOutline,
  DoubleRightOutline,
  DownOutline,
  EditOutline,
  EllipsisOutline,
  ExclamationCircleFill,
  ExclamationCircleOutline,
  EyeInvisibleOutline,
  EyeOutline,
  FilterOutline,
  FolderOpenOutline,
  HomeOutline,
  InfoCircleFill,
  InfoCircleOutline,
  LeftCircleOutline,
  LeftOutline,
  LoadingOutline,
  LogoutOutline,
  MenuOutline,
  MoreOutline,
  PlusOutline,
  QuestionCircleFill,
  QuestionCircleOutline,
  ReloadOutline,
  RightCircleOutline,
  RightOutline,
  SearchOutline,
  SettingOutline,
  TeamOutline,
  UpOutline,
} from '@ant-design/icons-angular/icons';
import { AUTH_CONFIG } from '@platform/shared';
import { SS_DEFAULT_ERROR_MESSAGES, SS_ERROR_MESSAGES } from '@platform/ui-kit';
import { environment } from '@env/environment';
import { MENU_ICON_DEFINITIONS } from './core/constants/menu-icons.constant';
import { authInterceptor } from './core/http/auth.interceptor';
import { routes } from './app.routes';

const REGISTERED_ICONS = Array.from(
  new Map(
    [
      CalendarOutline,
      CaretDownOutline,
      CaretUpOutline,
      CheckCircleFill,
      CheckCircleOutline,
      CloseCircleFill,
      CloseCircleOutline,
      CloseOutline,
      DeleteOutline,
      DoubleLeftOutline,
      DoubleRightOutline,
      DownOutline,
      EditOutline,
      EllipsisOutline,
      ExclamationCircleFill,
      ExclamationCircleOutline,
      EyeInvisibleOutline,
      EyeOutline,
      FilterOutline,
      FolderOpenOutline,
      HomeOutline,
      InfoCircleFill,
      InfoCircleOutline,
      LeftCircleOutline,
      LeftOutline,
      LoadingOutline,
      LogoutOutline,
      MenuOutline,
      MoreOutline,
      PlusOutline,
      QuestionCircleFill,
      QuestionCircleOutline,
      ReloadOutline,
      RightCircleOutline,
      RightOutline,
      SearchOutline,
      SettingOutline,
      TeamOutline,
      UpOutline,
      ...MENU_ICON_DEFINITIONS,
    ].map((icon) => [`${icon.theme}:${icon.name}`, icon]),
  ).values(),
);

export const appConfig: ApplicationConfig = {
  providers: [
    provideZoneChangeDetection({ eventCoalescing: true }),
    provideRouter(routes, withComponentInputBinding()),
    provideHttpClient(withInterceptors([authInterceptor])),
    provideAnimationsAsync(),
    provideNzI18n(vi_VN),
    provideNzIcons(REGISTERED_ICONS),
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
