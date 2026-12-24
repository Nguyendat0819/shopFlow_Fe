export const ROLE_API_ENDPOINTS = {
  ROOT: 'api/admin/roles',
  SEARCH: '',
  CREATE: '',
  DETAIL: (code: string) => `/${encodeURIComponent(code.trim())}`,
  IMPACT: (code: string) => `/${encodeURIComponent(code.trim())}/impact`,
  UPDATE: (code: string) => `/${encodeURIComponent(code.trim())}`,
  DELETE: (code: string) => `/${encodeURIComponent(code.trim())}`,
} as const;
