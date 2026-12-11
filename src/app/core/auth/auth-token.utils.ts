import { MILLISECONDS_PER_SECOND, TOKEN_REFRESH_EARLY_SECONDS } from '../constants/auth.constants';

// Dùng chung ngưỡng hết hạn để route guard và interceptor không đánh giá token khác nhau.
export const isAccessTokenExpiringSoon = (token: string | null): boolean => {
  // Bước 1: Không yêu cầu refresh khi chưa có access token.
  if (!token) return false;

  try {
    // Bước 2: Bù padding vì JWT Base64URL thường bỏ dấu `=` mà atob cần.
    const payload = token.split('.')[1];
    if (!payload) return true;
    const base64 = payload.replace(/-/g, '+').replace(/_/g, '/');
    const paddedBase64 = base64.padEnd(Math.ceil(base64.length / 4) * 4, '=');
    const claims = JSON.parse(atob(paddedBase64)) as { exp?: unknown };

    // Bước 3: JWT exp dùng giây; thiếu/sai kiểu hoặc còn dưới ngưỡng an toàn thì refresh.
    return (
      typeof claims.exp !== 'number' ||
      claims.exp <= Date.now() / MILLISECONDS_PER_SECOND + TOKEN_REFRESH_EARLY_SECONDS
    );
  } catch {
    // Bước 4: Coi token không giải mã được là cần refresh để xác minh phiên.
    return true;
  }
};
