import type { AuthConfigOptions } from '@platform/shared';
import { AUTH_API_PATHS, AUTH_STORAGE_KEY } from '../app/core/constants/auth.constants';

const apiUrl = 'http://localhost:8080';

const auth: AuthConfigOptions = {
  apiBaseUrl: apiUrl,
  loginPath: AUTH_API_PATHS.login,
  refreshPath: AUTH_API_PATHS.refresh,
  mePath: AUTH_API_PATHS.me,
  logoutPath: AUTH_API_PATHS.logout,
  storageKey: AUTH_STORAGE_KEY,
};

export const environment = {
  production: false,
  apiUrl,
  logEnabled: true,
  auth,
};
