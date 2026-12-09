import { HttpErrorResponse, HttpInterceptorFn, HttpRequest } from '@angular/common/http';
import { inject } from '@angular/core';
import { Router } from '@angular/router';
import { AuthService } from '@platform/shared';
import { catchError, from, switchMap, throwError } from 'rxjs';
import {
  AUTH_LOGIN_ROUTE,
  AUTH_PUBLIC_SESSION_PATHS,
  AUTH_UNAUTHORIZED_STATUS_CODE,
  AUTH_UNAUTHORIZED_STATUS_TEXT,
  AUTHORIZATION_SCHEME,
  MILLISECONDS_PER_SECOND,
  TOKEN_REFRESH_EARLY_SECONDS,
} from '../constants/auth.constants';

// Các endpoint công khai không được tự gọi refresh để tránh vòng lặp xác thực.
const sessionEndpointPaths = new Set<string>(AUTH_PUBLIC_SESSION_PATHS);

// Lấy origin của URL để giới hạn interceptor vào các API thuộc ứng dụng.
const originOf = (url: string): string | null => {
  // Bước 1: Phân giải URL tuyệt đối hoặc tương đối theo origin hiện tại.
  try {
    return new URL(url, window.location.origin).origin;
  } catch {
    // Bước 2: Đánh dấu URL không phân giải được để interceptor bỏ qua.
    return null;
  }
};

// Lấy pathname để nhận diện endpoint xác thực công khai.
const pathnameOf = (url: string): string | null => {
  // Bước 1: Chuẩn hóa URL trước khi so sánh đường dẫn.
  try {
    return new URL(url, window.location.origin).pathname;
  } catch {
    // Bước 2: Không nhận diện endpoint khi URL sai định dạng.
    return null;
  }
};

// Kiểm tra access token có nằm trong khoảng cần làm mới sớm hay không.
const tokenExpiresSoon = (token: string | null): boolean => {
  // Bước 1: Bỏ qua khi chưa có token.
  if (!token) return false;

  try {
    // Bước 2: Đọc claim exp từ payload JWT để so sánh thời hạn.
    const payload = token.split('.')[1];
    if (!payload) return false;
    const base64 = payload.replace(/-/g, '+').replace(/_/g, '/');
    const claims = JSON.parse(atob(base64)) as { exp?: unknown };
    // JWT ghi `exp` theo giây; làm mới sớm để tránh request bắt đầu đúng lúc token hết hạn.
    // Bước 3: Chỉ coi token sắp hết hạn khi exp hợp lệ và nằm trong ngưỡng cấu hình.
    return (
      typeof claims.exp === 'number' &&
      claims.exp <= Date.now() / MILLISECONDS_PER_SECOND + TOKEN_REFRESH_EARLY_SECONDS
    );
  } catch {
    // Bước 4: Để nhánh xử lý 401 quyết định khi payload token không đọc được.
    return false;
  }
};

// Gắn token cho API request, gia hạn phiên khi cần và yêu cầu đăng nhập lại nếu token mới vẫn bị từ chối.
export const authInterceptor: HttpInterceptorFn = (req, next) => {
  const auth = inject(AuthService);
  const router = inject(Router);
  const targetOrigin = originOf(req.url);
  const allowedOrigins = auth.apiBaseUrls.length
    ? auth.apiBaseUrls.map(originOf).filter((origin): origin is string => origin !== null)
    : [window.location.origin];

  // Bước 1: Bỏ qua request ngoài API được quản lý và endpoint đăng nhập/refresh để tránh vòng lặp.
  if (
    targetOrigin === null ||
    !allowedOrigins.includes(targetOrigin) ||
    sessionEndpointPaths.has(pathnameOf(req.url) ?? '')
  ) {
    return next(req);
  }

  // Gắn access token vào request nếu có; giữ nguyên request khi chưa có token.
  const attachToken = (token: string | null, request: HttpRequest<unknown>) =>
    token
      ? request.clone({ setHeaders: { Authorization: `${AUTHORIZATION_SCHEME} ${token}` } })
      : request;

  // Bước 2: Kiểm tra thời hạn access token để quyết định có cần refresh trước request.
  const currentToken = auth.getToken();
  const refreshBeforeRequest = tokenExpiresSoon(currentToken);
  return from(auth.ensureValidToken(refreshBeforeRequest)).pipe(
    switchMap((accessToken) => {
      // Bước 3: Buộc đăng nhập lại nếu cần refresh nhưng thư viện không cấp token mới.
      // Thư viện auth có thể trả access token cũ nếu phiên không còn refresh token.
      if (refreshBeforeRequest && (!accessToken || accessToken === currentToken)) {
        void router.navigateByUrl(AUTH_LOGIN_ROUTE);
        return throwError(
          () =>
            new HttpErrorResponse({
              status: AUTH_UNAUTHORIZED_STATUS_CODE,
              statusText: AUTH_UNAUTHORIZED_STATUS_TEXT,
              url: req.url,
            }),
        );
      }

      // Bước 4: Gửi request và chỉ refresh thêm một lần khi API trả 401.
      return next(attachToken(accessToken, req)).pipe(
        catchError((error: unknown) => {
          if (
            !(error instanceof HttpErrorResponse) ||
            error.status !== AUTH_UNAUTHORIZED_STATUS_CODE
          ) {
            return throwError(() => error);
          }

          // API có thể từ chối token trước `exp` (ví dụ token đã bị thu hồi), nên thử refresh và gửi lại một lần.
          return from(auth.ensureValidToken(true)).pipe(
            switchMap((refreshedToken) => {
              // Nếu nhận lại token cũ, phiên không có refresh token dùng được để gia hạn.
              if (!refreshedToken || refreshedToken === accessToken) {
                void router.navigateByUrl(AUTH_LOGIN_ROUTE);
                return throwError(() => error);
              }
              return next(attachToken(refreshedToken, req)).pipe(
                catchError((retryError: unknown) => {
                  if (
                    retryError instanceof HttpErrorResponse &&
                    retryError.status === AUTH_UNAUTHORIZED_STATUS_CODE
                  ) {
                    // Token mới vẫn bị API từ chối, nên phiên không còn dùng được.
                    void router.navigateByUrl(AUTH_LOGIN_ROUTE);
                  }
                  return throwError(() => retryError);
                }),
              );
            }),
          );
        }),
      );
    }),
  );
};
