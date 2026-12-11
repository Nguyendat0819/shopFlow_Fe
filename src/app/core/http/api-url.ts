import { environment } from '../../../environments/environment';
import { AUTH_API_PATHS } from '../constants/auth.constants';

export type ApiModule =
  | 'account'
  | 'admin'
  | 'catalog'
  | 'inventory'
  | 'cart'
  | 'order'
  | 'payment'
  | 'chat'
  | 'analytics';

// Môi trường có thể cấu hình host kèm dấu `/` cuối; bỏ nó để ghép route không tạo `//`.
const API_BASE_URL = environment.apiUrl.replace(/\/+$/, '');

export const API_URL = {
  auth: {
    register: `${API_BASE_URL}${AUTH_API_PATHS.register}`,
    login: `${API_BASE_URL}${AUTH_API_PATHS.login}`,
    refresh: `${API_BASE_URL}${AUTH_API_PATHS.refresh}`,
    me: `${API_BASE_URL}${AUTH_API_PATHS.me}`,
    logout: `${API_BASE_URL}${AUTH_API_PATHS.logout}`,
  },
} as const;

// ShopFlow hiện chạy một backend monolith nên module chưa quyết định host riêng.
export function apiHost(_module: ApiModule): string {
  return API_BASE_URL;
}

// Không thêm tên module vào path vì backend hiện khai báo route như `/api/auth`.
export function apiRoot(module: ApiModule): string {
  return apiHost(module);
}

export function apiOrigins(): string[] {
  return [API_BASE_URL];
}
