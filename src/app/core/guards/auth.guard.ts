import { inject } from '@angular/core';
import { CanActivateFn, Router } from '@angular/router';
import { AuthService } from '@platform/shared';
import { isAccessTokenExpiringSoon } from '../auth/auth-token.utils';
import { AUTH_LOGIN_ROUTE } from '../constants/auth.constants';

// Home chỉ tiếp tục khi access token còn hạn hoặc đã được làm mới thành công.
export const authGuard: CanActivateFn = async () => {
  const authService = inject(AuthService);
  const router = inject(Router);
  // Trả UrlTree để Router chuyển sang đăng nhập trong cùng lần điều hướng bị chặn.
  const loginUrlTree = router.parseUrl(AUTH_LOGIN_ROUTE);

  // Bước 1: Chuyển người dùng chưa có access token tới trang đăng nhập.
  const accessToken = authService.getToken();
  if (!accessToken) return loginUrlTree;

  // Bước 2: Cho phép vào Home nếu access token chưa tới ngưỡng cần refresh.
  if (!isAccessTokenExpiringSoon(accessToken)) return true;

  try {
    // Bước 3: Làm mới access token sắp hết hạn; token cũ không đủ để vượt qua guard.
    const refreshedToken = await authService.ensureValidToken(true);
    return refreshedToken && !isAccessTokenExpiringSoon(refreshedToken) ? true : loginUrlTree;
  } catch {
    // Bước 4: Không mở Home khi thao tác xác minh phiên phát sinh lỗi.
    return loginUrlTree;
  }
};
