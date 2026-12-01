import type { AuthConfigOptions } from '@platform/shared';

const apiBaseUrl = 'http://localhost:8080';

const auth: AuthConfigOptions = {
  apiBaseUrl,
  storageKey: 'shopflow.auth',
};

export const environment = {
  production: false,
  apiBaseUrl,
  auth,
};
