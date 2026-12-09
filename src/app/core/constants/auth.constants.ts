export const AUTH_API_PATHS = {
  register: '/api/auth/register',
  login: '/api/auth/login',
  refresh: '/api/auth/refresh',
  me: '/api/auth/me',
  logout: '/api/auth/logout',
} as const;

export const AUTH_PUBLIC_SESSION_PATHS = [
  AUTH_API_PATHS.register,
  AUTH_API_PATHS.login,
  AUTH_API_PATHS.refresh,
  AUTH_API_PATHS.logout,
] as const;

export const AUTH_LOGIN_ROUTE = '/user-access?mode=login';
export const AUTHORIZATION_SCHEME = 'Bearer';
export const AUTH_STORAGE_KEY = 'shopflow.auth';
export const TOKEN_REFRESH_EARLY_SECONDS = 15;
export const MILLISECONDS_PER_SECOND = 1_000;
export const AUTH_UNAUTHORIZED_STATUS_CODE = 401;
export const AUTH_UNAUTHORIZED_STATUS_TEXT = 'Unauthorized';
