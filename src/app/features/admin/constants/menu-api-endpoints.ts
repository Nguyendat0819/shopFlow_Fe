export const MENU_API_ENDPOINTS = {
  ROOT: 'api/admin/menus',
  SEARCH: '',
  CREATE: '',
  UPDATE: (code: string) => `/${encodeURIComponent(code.trim())}`,
  UPDATE_STATUS: (code: string) => `/${encodeURIComponent(code.trim())}/status`,
  DELETE: (code: string) => `/${encodeURIComponent(code.trim())}`,
} as const;
