# Tài liệu Kiến trúc Frontend — ShopFlow FE

Tài liệu mô tả kiến trúc thực tế của dự án **ShopFlow Frontend** (`shopFlow_fe`), cách tổ chức mã nguồn theo miền nghiệp vụ, cơ chế giao tiếp giữa **Frontend** với hai thư viện nền tảng (**`@platform/shared`** và **`@platform/ui-kit`**), và sơ đồ chi tiết cho các luồng xác thực, quản lý token và gọi API.

---

## 1. Tổng quan công nghệ & Kiến trúc phân lớp

### 1.1. Ngăn xếp công nghệ (Tech Stack)

| Thành phần | Công nghệ / Phiên bản | Nguồn cấu hình |
| --- | --- | --- |
| Framework | Angular `19.2` (Standalone Components, Signals, Functional Interceptors) | [package.json](../package.json#L11-L26) |
| Ngôn ngữ | TypeScript `5.7` (`strict: true`, `strictTemplates: true`) | [tsconfig.json](../tsconfig.json#L6-L54) |
| Reactive / Async | RxJS `7.8`, Angular Signals (`signal`, `computed`) | [package.json](../package.json#L20) |
| Thư viện UI nền | `ng-zorro-antd` `19.3.1` + `@ant-design/icons-angular` `19.0.0` | [package.json](../package.json#L19-L25) |
| Platform Libs nội bộ | `@platform/shared`, `@platform/ui-kit` (build từ `mfe-platform-libs-no-keycloak`) | [package.json](../package.json#L23-L24) |
| Build & Dev Server | `@angular-devkit/build-angular:application` (esbuild / Vite), cổng `4200` | [angular.json](../angular.json#L21-L85) |
| Backend API gốc | `http://localhost:8080` (REST API monolith hiện tại) | [environment.ts](../src/environments/environment.ts#L4-L20) |

### 1.2. Sơ đồ kiến trúc tổng thể (Layered Architecture)

```mermaid
%%{init: { "flowchart": { "curve": "linear" } }}%%
flowchart TD
  subgraph Boot["Khởi động & Cấu hình (Bootstrap)"]
    Main["main.ts: bootstrapApplication"]
    AppCfg["app.config.ts: Router, HttpClient, Interceptors, DI Tokens"]
    Env["environments/environment.ts"]
    Routes["app.routes.ts: Lazy Loading Routes"]
  end

  subgraph UI["Tầng Trình bày (Presentation)"]
    Layout["layout/: LayoutComponent, Header, Sidebar"]
    Features["features/: 12 miền nghiệp vụ (pages, components, models, services)"]
    Shared["shared/: SharedModule, UiKitModule, Pipes"]
  end

  subgraph Core["Tầng Lõi Ứng dụng (src/app/core)"]
    Interceptor["http/auth.interceptor.ts (Custom Interceptor của FE)"]
    BaseSvc["http/base.service.ts & crud-base.service.ts"]
    ApiUrl["http/api-url.ts & constants/auth.constants.ts"]
    CoreModels["models/: ApiResponse, ApiError, Page, PageRequest"]
    Logger["log/logger.ts"]
  end

  subgraph Libs["Thư viện Nền tảng (mfe-platform-libs-no-keycloak)"]
    PlatShared["@platform/shared: AuthService, AUTH_CONFIG"]
    PlatUiKit["@platform/ui-kit: 31+ ss-* Components, SsToastService, SS_ERROR_MESSAGES, design-tokens.css"]
  end

  subgraph Infra["Hạ tầng Trình duyệt & Backend"]
    Http["Angular HttpClient"]
    Storage["localStorage (key: shopflow.auth)"]
    BE["Backend REST API (http://localhost:8080)"]
  end

  Main --> AppCfg
  Env --> AppCfg
  AppCfg --> Routes
  AppCfg -.->|provide AUTH_CONFIG| PlatShared
  AppCfg -.->|provide SS_ERROR_MESSAGES| PlatUiKit
  AppCfg -.->|withInterceptors| Interceptor

  Routes --> Features
  Routes -.->|tuong lai| Layout
  Features --> Shared
  Layout --> Shared
  Shared --> PlatUiKit
  Features --> PlatUiKit
  Features --> PlatShared
  Features --> BaseSvc

  BaseSvc --> ApiUrl
  BaseSvc --> CoreModels
  BaseSvc --> Logger
  BaseSvc --> Http

  PlatShared --> Http
  PlatShared <--> Storage

  Http --> Interceptor
  Interceptor -.->|inject AuthService| PlatShared
  Interceptor --> BE
```

### 1.3. Ranh giới trách nhiệm giữa các lớp

- **Bootstrap & Config** ([main.ts](../src/main.ts#L1-L7), [app.config.ts](../src/app/app.config.ts#L17-L34), [app.routes.ts](../src/app/app.routes.ts#L3-L27)):
  - Khởi động ứng dụng bằng `bootstrapApplication(AppComponent, appConfig)`.
  - Đăng ký `provideRouter(routes, withComponentInputBinding())`, `provideHttpClient(withInterceptors([authInterceptor]))`, i18n tiếng Việt `vi_VN` cho Ng-Zorro, và bơm hai DI Token cấu hình cho lib (`AUTH_CONFIG`, `SS_ERROR_MESSAGES`).
- **Tầng `core/`** ([core/index.ts](../src/app/core/index.ts#L1-L10)):
  - Chứa hạ tầng dùng chung toàn ứng dụng: `authInterceptor`, `BaseService`, `CrudBaseService`, `api-url.ts`, `auth.constants.ts`, `logger.ts`, và các model giao tiếp API (`ApiResponse<T>`, `ApiError`, `Page<T>`, `PageRequest`).
  - Không chứa logic riêng của bất kỳ miền nghiệp vụ nào.
- **Tầng `layout/`** ([layout.component.ts](../src/app/layout/layout.component.ts#L8-L40), [header.component.ts](../src/app/layout/header/header.component.ts#L5-L14), [sidebar.component.ts](../src/app/layout/sidebar/sidebar.component.ts#L4-L13)):
  - Cung cấp khung trang responsive (`nz-layout`, `nz-sider`, `nz-header`, `nz-content` + `<router-outlet>`). Không gọi API nghiệp vụ trực tiếp.
- **Tầng `shared/`** ([shared.module.ts](../src/app/shared/shared.module.ts#L18-L41), [ui-kit.module.ts](../src/app/shared/ui-kit.module.ts#L38-L76)):
  - Gom 31 component từ `@platform/ui-kit` qua `UiKitModule`, gom Ng-Zorro + Angular Forms/Router + pipes (`FormatCurrencyPipe`, `SafeHtmlPipe`, `TruncatePipe`) qua `SharedModule`.
- **Tầng `features/`** ([PROJECT_STRUCTURE.md](./PROJECT_STRUCTURE.md#L56-L72)):
  - Chia 12 miền nghiệp vụ độc lập (`auth`, `storefront`, `cart`, `checkout`, `payments`, `orders`, `account`, `seller`, `admin`, `messaging`, `assistant`, `analytics`), mỗi miền gồm `pages/`, `components/`, `models/`, `services/`.
  - Hiện tại miền **`auth`** đã triển khai hoàn chỉnh màn hình đăng nhập/đăng ký ([auth-page.component.ts](../src/app/features/auth/pages/auth-page.component.ts#L31-L216), [auth-registration.service.ts](../src/app/features/auth/services/auth-registration.service.ts#L9-L16)), các miền còn lại đã dựng sẵn khung thư mục chờ triển khai.

---

## 2. Kiến trúc giao tiếp giữa Platform Libs và FE

Điểm đặc thù quan trọng của `shopFlow_fe` là cách tách biệt **lõi tái sử dụng đa ứng dụng** (`@platform/shared`, `@platform/ui-kit`) khỏi **ứng dụng nghiệp vụ cụ thể** (`shopFlow_fe`) theo nguyên lý **Inversion of Control (IoC)** thông qua Angular DI.

### 2.1. Liên kết ở mức Build-time & Compile-time

1. **Package local & Symlink** ([package.json](../package.json#L23-L24)):
   - `@platform/shared` → `../../Code/mfe-platform-libs-no-keycloak/dist/platform/shared`
   - `@platform/ui-kit` → `../../Code/mfe-platform-libs-no-keycloak/dist/platform/ui-kit`
   - Trong `node_modules/@platform/`, npm tạo symlink trỏ sang thư mục `dist/` đã build của repo lib.
2. **Angular Builder & Styling** ([angular.json](../angular.json#L24-L49)):
   - Bật `"preserveSymlinks": true` để esbuild/Vite giải quyết dependency theo ngữ cảnh `node_modules` của `shopFlow_fe` (tránh lỗi trùng instance Angular core khi dùng local symlink).
   - Nạp global style `design-tokens.css` của `@platform/ui-kit` ngay trước `src/styles.css`, cho phép [styles.css](../src/styles.css#L1-L11) ánh xạ biến nền tảng (`--color-primary`, `--color-bg-layout`, `--font-family-base`...) sang biến ứng dụng (`--app-brand`, `--app-background`...).
3. **TypeScript Path Mapping** ([tsconfig.json](../tsconfig.json#L41-L46)):
   - Ánh xạ `@platform/shared` và `@platform/ui-kit` trực tiếp tới file `index.d.ts` tương ứng để kiểm tra kiểu dữ liệu chặt chẽ khi biên dịch.

### 2.2. Sơ đồ giao tiếp Runtime giữa Lib và FE

```mermaid
%%{init: { "flowchart": { "curve": "linear" } }}%%
flowchart LR
  subgraph FE["Ứng dụng ShopFlow FE (shopFlow_fe)"]
    EnvCfg["environment.ts (AuthConfigOptions)"]
    AppConfig["app.config.ts (Root Providers)"]
    FEInterceptor["core/http/auth.interceptor.ts (Interceptor của FE)"]
    AuthPage["features/auth/AuthPageComponent"]
    FeatureSvc["Feature Services (BaseService)"]
    Styles["src/styles.css (--app-* tokens)"]
    UiWrapper["shared/UiKitModule"]
  end

  subgraph SharedDI["Angular Root Injector (Dùng chung)"]
    HttpClient["HttpClient Singleton"]
    Router["Angular Router"]
    TokenAuthCfg["InjectionToken: AUTH_CONFIG"]
    TokenErrMsg["InjectionToken: SS_ERROR_MESSAGES"]
  end

  subgraph LibShared["Lib: @platform/shared"]
    AuthSvc["AuthService (providedIn: root)"]
    AuthState["Signals: state, isAuthenticated, currentUser"]
    RefreshLock["Single-Flight Lock: refreshInFlight"]
    LibInterceptor["authInterceptor của lib (KHÔNG đăng ký)"]
  end

  subgraph LibUI["Lib: @platform/ui-kit"]
    DesignTokens["design-tokens.css (--color-*, --space-*)"]
    SsControls["ss-input, ss-button, 31+ components"]
    ToastSvc["SsToastService (providedIn: root)"]
  end

  EnvCfg --> AppConfig
  AppConfig -- "1. Provide AUTH_CONFIG" --> TokenAuthCfg
  AppConfig -- "2. Provide SS_ERROR_MESSAGES" --> TokenErrMsg
  AppConfig -- "3. Đăng ký FE Interceptor" --> HttpClient

  TokenAuthCfg -- "inject(AUTH_CONFIG)" --> AuthSvc
  HttpClient <-- "4. AuthService gọi HTTP qua cùng HttpClient" --> AuthSvc
  HttpClient -- "5. Mọi request đi qua FE Interceptor" --> FEInterceptor
  FEInterceptor -- "6. Gọi getToken / ensureValidToken / apiBaseUrls" --> AuthSvc
  FEInterceptor -- "Redirect khi mất phiên" --> Router

  AuthPage -- "7. Gọi login() / đọc signals" --> AuthSvc
  AuthSvc --> AuthState
  AuthSvc --> RefreshLock
  FeatureSvc --> HttpClient

  TokenErrMsg -- "inject(SS_ERROR_MESSAGES)" --> SsControls
  DesignTokens -- "CSS custom properties" --> Styles
  UiWrapper -- "Re-export" --> SsControls
  AuthPage -- "Render UI & show toast" --> SsControls
  AuthPage --> ToastSvc
```

### 2.3. Bốn cơ chế giao tiếp cốt lõi giữa Lib và FE

1. **Truyền cấu hình qua `InjectionToken` (FE → Lib)**:
   - FE cấu hình `environment.auth` từ [auth.constants.ts](../src/app/core/constants/auth.constants.ts#L1-L18) (`apiBaseUrl`, `loginPath`, `refreshPath`, `mePath`, `logoutPath`, `storageKey: 'shopflow.auth'`) rồi cung cấp qua `AUTH_CONFIG` trong [app.config.ts](../src/app/app.config.ts#L25-L28).
   - Tương tự, FE cung cấp `SS_ERROR_MESSAGES` bằng `SS_DEFAULT_ERROR_MESSAGES` cho toàn bộ form control `ss-*` ([app.config.ts](../src/app/app.config.ts#L29-L32)); riêng từng ô nhập vẫn có thể ghi đè cục bộ qua `[errorMessages]` (ví dụ `confirmPasswordErrors` ở [auth-page.component.ts](../src/app/features/auth/pages/auth-page.component.ts#L37-L39)).

2. **Dùng chung đường ống `HttpClient` (Giao tiếp hai chiều giữa `AuthService` và `authInterceptor`)**:
   - `AuthService` của `@platform/shared` tiêm `HttpClient` từ **Root Injector của FE**.
   - Hệ quả kiến trúc rất quan trọng: mọi lời gọi HTTP từ bên trong lib (`POST /api/auth/login`, `GET /api/auth/me`, `POST /api/auth/refresh`, `POST /api/auth/logout`) đều **chảy qua `authInterceptor` của FE**:
     - Các endpoint công khai (`/login`, `/refresh`, `/logout`, `/register`) nằm trong `AUTH_PUBLIC_SESSION_PATHS` nên được interceptor **cho đi thẳng**, tránh vòng lặp vô hạn khi refresh hoặc gửi Bearer token thừa.
     - Riêng `/api/auth/me` **không** nằm trong danh sách bypass, nên khi `AuthService.loadCurrentUser()` gọi `GET /api/auth/me`, interceptor của FE tự động chèn `Authorization: Bearer <accessToken>` cho chính lib!

3. **Chiến lược ghi đè (Override) `authInterceptor` của Lib**:
   - `@platform/shared` có cung cấp sẵn một `authInterceptor` cơ bản, nhưng `shopFlow_fe` **chủ động không đăng ký bản của lib** mà cài đặt bản nâng cao tại [auth.interceptor.ts](../src/app/core/http/auth.interceptor.ts#L53-L126) và vẫn tiêm `AuthService` từ lib để tái sử dụng lưu trữ token và khóa `refreshInFlight`.

   | Khả năng | `authInterceptor` mặc định (`@platform/shared`) | `authInterceptor` của FE (`shopFlow_fe`) |
   | --- | --- | --- |
   | Chặn rò rỉ token theo `allowedOrigins` | Có | Có |
   | Bỏ qua endpoint session (`/login`, `/refresh`, `/logout`, `/register`) | **Không** (nguy cơ vòng lặp nếu `/refresh` trả 401) | **Có** (`AUTH_PUBLIC_SESSION_PATHS`) |
   | Làm mới sớm trước khi JWT hết hạn (Proactive Refresh) | **Không** | **Có** (trước `exp` 15 giây) |
   | Xử lý `401` + retry 1 lần (Reactive Refresh) | Có | Có (kèm kiểm tra `refreshedToken !== accessToken`) |
   | Tự điều hướng về màn đăng nhập khi phiên hỏng | **Không** | **Có** (`router.navigateByUrl('/user-access?mode=login')`) |

4. **Đồng bộ trạng thái & UI Service (Lib → FE)**:
   - `@platform/shared`: Đóng gói trạng thái `{ tokens, user }` trong Angular `signal`, tự đồng bộ với `localStorage` (`shopflow.auth`), phơi ra `isAuthenticated()` (`computed`), `currentUser()` (`computed`), `claims`, `getToken()`, `ensureValidToken(force)`.
   - `@platform/ui-kit`: `SsToastService` quản lý danh sách thông báo bằng `signal` và tự gắn overlay component vào `ApplicationRef` mà không cần đặt thẻ HTML trong template.

---

## 3. Sơ đồ và chi tiết từng luồng hoạt động

### 3.1. Luồng Đăng nhập (Login Flow)

Khi người dùng gửi form đăng nhập tại `/user-access?mode=login`, FE giao việc xác thực và nạp hồ sơ người dùng cho `AuthService` của `@platform/shared`. Luồng thực hiện **2 chặng HTTP nối tiếp** (`/api/auth/login` → `/api/auth/me`).

- Mã nguồn liên quan: [auth-page.component.ts](../src/app/features/auth/pages/auth-page.component.ts#L103-L133), [auth.interceptor.ts](../src/app/core/http/auth.interceptor.ts#L53-L91), `@platform/shared` (`AuthService.login`, `AuthService.loadCurrentUser`).

```mermaid
sequenceDiagram
  actor User as Nguoi dung
  participant Page as AuthPageComponent
  participant Auth as AuthService (@platform/shared)
  participant Int as authInterceptor (FE)
  participant BE as Backend API
  participant LS as localStorage (shopflow.auth)
  participant Toast as SsToastService (@platform/ui-kit)

  User->>Page: Nhap username, password va bam Dang nhap
  Note over Page: Validate loginForm, dat submitting = true
  Page->>Auth: login({ username, password })

  Note over Auth,BE: Chang 1 - Xac thuc va lay cap token
  Auth->>Int: POST /api/auth/login
  Note over Int: /api/auth/login thuoc AUTH_PUBLIC_SESSION_PATHS
  Int->>BE: Chuyen thang request (KHONG gan Bearer token)

  alt Dang nhap thanh cong (200 OK)
    BE-->>Int: ApiResponse chua { accessToken, refreshToken }
    Int-->>Auth: Tra response
    Note over Auth: unwrap(response) boc truong .data, kiem tra accessToken
    Auth->>LS: setTokens(tokens) va setUser(null) -> cap nhat signal + localStorage

    Note over Auth,BE: Chang 2 - Tai thong tin nguoi dung hien tai
    Auth->>Int: GET /api/auth/me
    Note over Int: Origin hop le va /api/auth/me KHONG nam trong public paths
    Int->>Auth: getToken() -> tokenExpiresSoon() = false -> ensureValidToken(false)
    Auth-->>Int: accessToken vua luu
    Int->>BE: Clone request + Header Authorization: Bearer accessToken

    alt Lay /api/auth/me thanh cong (200 OK)
      BE-->>Int: ApiResponse chua UserProfile
      Int-->>Auth: Tra response
      Note over Auth: unwrap(response)
      Auth->>LS: setUser(user) -> cap nhat signal + localStorage
      Auth-->>Page: Resolve Promise(user)
      Note over Page: Gan loginSuccessName, reset form
      Page->>Toast: show(severity: success)
    else Lay /api/auth/me that bai
      BE-->>Int: Loi HTTP (vd 401/500)
      Int-->>Auth: Reject error
      Auth->>LS: setUser(null)
      Auth-->>Page: Reject error
      Page->>Toast: show(severity: error, getLoginErrorMessage)
    end
  else Dang nhap that bai (401, status 0, 5xx)
    BE-->>Int: HttpErrorResponse
    Int-->>Auth: Reject error
    Auth-->>Page: Reject error
    Page->>Toast: show(severity: error, getLoginErrorMessage)
  end

  Note over Page: finally: submitting = false
```

**Ghi chú xử lý lỗi đăng nhập** ([auth-page.component.ts](../src/app/features/auth/pages/auth-page.component.ts#L172-L186)):
- `status === 0`: Thông báo không kết nối được máy chủ.
- `status === 401`: Thông báo tên đăng nhập hoặc mật khẩu không chính xác.
- Các mã lỗi khác: Ưu tiên đọc `error.error.message` từ Backend, fallback câu thông báo mặc định.

---

### 3.2. Luồng Đăng ký tài khoản (Register Flow — Minh họa luồng đi qua `BaseService`)

Khác với Đăng nhập (đi qua `AuthService` của lib), các nghiệp vụ của ShopFlow (hiện có Đăng ký tài khoản) đi qua tầng **`BaseService`** của `core/` để tận dụng cơ chế chuẩn hóa lỗi `ApiError`, log kèm `traceId` và map `fieldErrors`.

- Mã nguồn liên quan: [auth-page.component.ts](../src/app/features/auth/pages/auth-page.component.ts#L135-L165), [auth-registration.service.ts](../src/app/features/auth/services/auth-registration.service.ts#L9-L16), [base.service.ts](../src/app/core/http/base.service.ts#L24-L133).

```mermaid
sequenceDiagram
  actor User as Nguoi dung
  participant Page as AuthPageComponent
  participant RegSvc as AuthRegistrationService
  participant Base as BaseService (core)
  participant Int as authInterceptor (FE)
  participant BE as Backend API
  participant Toast as SsToastService

  User->>Page: Nhap username, email, password, confirmPassword
  Note over Page: Validate registerForm + matchingPasswordValidator
  Page->>RegSvc: register({ username, email, password })
  RegSvc->>Base: post(API_ENDPOINTS.REGIST.CREATE, request)
  Base->>Int: POST /api/auth/register (Header Content-Type: application/json)
  Note over Int: /api/auth/register thuoc AUTH_PUBLIC_SESSION_PATHS -> bypass
  Int->>BE: Gui request

  alt Tao tai khoan thanh cong (200/201)
    BE-->>Base: ApiResponse (RegisterResponse)
    Base-->>Page: Emit next(response)
    Note over Page: Luu registrationResult = response.data, reset form
    Page->>Toast: show(severity: success)
  else Backend tra loi (4xx/5xx/0)
    BE-->>Base: HttpErrorResponse
    Note over Base: handleError(): logError(traceId, status, body) + chuyen thanh ApiError
    Base-->>Page: Throw ApiError { message, status, fieldErrors, traceId }
    Page->>Toast: show(severity: error, getRegistrationErrorMessage)
  end

  Note over Page: finalize: submitting = false
```

---

### 3.3. Luồng Gắn Access Token trong mỗi Request (Request Interception Flow)

Mọi lời gọi qua `HttpClient` trong toàn bộ ứng dụng đều chạy qua hàm `authInterceptor` ([auth.interceptor.ts](../src/app/core/http/auth.interceptor.ts#L53-L126)). Sơ đồ dưới đây mô tả toàn bộ cây quyết định của một HTTP request đi qua interceptor.

```mermaid
%%{init: { "flowchart": { "curve": "linear" } }}%%
flowchart TD
  Start(["HttpClient phat request (req)"]) --> CheckOrigin{"targetOrigin hop le va thuoc allowedOrigins?"}
  CheckOrigin -- "Khong (domain ngoai / URL loi)" --> Bypass["next(req) - KHONG gan token"]
  CheckOrigin -- "Co" --> CheckPublic{"pathname thuoc AUTH_PUBLIC_SESSION_PATHS? (/register, /login, /refresh, /logout)"}
  CheckPublic -- "Co" --> Bypass
  CheckPublic -- "Khong" --> ReadToken["currentToken = auth.getToken()"]

  ReadToken --> CheckExp{"tokenExpiresSoon(currentToken)? (JWT exp ≤ now + 15s)"}
  CheckExp -- "Khong (con han > 15s hoac chua co token)" --> EnsureNormal["auth.ensureValidToken(false)"]
  CheckExp -- "Co (sap/da het han)" --> EnsureProactive["auth.ensureValidToken(true) (Proactive Refresh)"]

  EnsureProactive --> CheckProactiveRes{"Co accessToken moi va accessToken !== currentToken?"}
  CheckProactiveRes -- "Khong (khong co refreshToken / refresh fail)" --> FailProactive["navigateByUrl(/user-access?mode=login) va throw 401"]
  CheckProactiveRes -- "Co" --> Attach["attachToken: clone req voi Header Authorization: Bearer token"]

  EnsureNormal --> Attach
  Attach --> SendReq["next(clonedReq) -> Gui toi Backend"]

  SendReq --> ResStatus{"Ket qua tu Backend?"}
  ResStatus -- "2xx Thanh cong" --> Done(["Tra response ve Service/Component"])
  ResStatus -- "Loi khac 401 (400, 403, 404, 5xx, 0)" --> PropagateErr(["Nem nguyen loi ra ngoai (BaseService xu ly)"])
  ResStatus -- "401 Unauthorized" --> ReactiveRefresh["auth.ensureValidToken(true) (Reactive Refresh)"]

  ReactiveRefresh --> CheckReactiveRes{"Co refreshedToken va refreshedToken !== accessToken?"}
  CheckReactiveRes -- "Khong (refresh that bai / het han)" --> FailReactive["navigateByUrl(/user-access?mode=login) va throw 401 goc"]
  CheckReactiveRes -- "Co (lay duoc token moi)" --> RetryReq["Retry 1 lan: next(attachToken(refreshedToken, req))"]

  RetryReq --> RetryRes{"Ket qua retry?"}
  RetryRes -- "2xx Thanh cong" --> Done
  RetryRes -- "Van 401" --> FailRetry["navigateByUrl(/user-access?mode=login) va throw retryError"]
  RetryRes -- "Loi khac 401" --> PropagateRetryErr(["Nem retryError ra ngoai"])
```

**Các cơ chế bảo vệ quan trọng trong interceptor**:
- **Chống rò rỉ token (Origin Whitelisting)** ([auth.interceptor.ts](../src/app/core/http/auth.interceptor.ts#L56-L67)): Chỉ gắn `Authorization: Bearer ...` cho các URL có origin khớp `auth.apiBaseUrls` (mặc định `http://localhost:8080`, fallback `window.location.origin`). Request sang CDN hoặc API bên thứ 3 không bao giờ bị gắn token.
- **Chống vòng lặp vô hạn (Loop Prevention)** ([auth.constants.ts](../src/app/core/constants/auth.constants.ts#L9-L14)): Bỏ qua interceptor với `/api/auth/register`, `/api/auth/login`, `/api/auth/refresh`, `/api/auth/logout`.
- **Chống retry vô hạn**: Chỉ thử refresh và gửi lại tối đa **1 lần** sau khi gặp `401`. Nếu token mới vẫn trả `401` thì dừng ngay và điều hướng về `/user-access?mode=login`.

---

### 3.4. Luồng Refresh Token (Proactive, Reactive & Single-Flight Deduplication)

Hệ thống kết hợp **hai chiến lược refresh** ở `authInterceptor` của FE cùng **cơ chế gộp lời gọi đồng thời (`refreshInFlight`)** trong `AuthService` của `@platform/shared`.

#### 3.4.1. Trường hợp A — Proactive Refresh (Làm mới sớm trước khi hết hạn ≤ 15 giây)

Tránh việc request bị thất bại `401` giữa đường khi JWT vừa chạm ngưỡng hết hạn (`TOKEN_REFRESH_EARLY_SECONDS = 15` trong [auth.constants.ts](../src/app/core/constants/auth.constants.ts#L19)).

```mermaid
sequenceDiagram
  participant Svc as Feature Service
  participant Int as authInterceptor (FE)
  participant Auth as AuthService (@platform/shared)
  participant BE as Backend API
  participant LS as localStorage
  participant Router as Angular Router

  Svc->>Int: GET /api/orders
  Int->>Auth: getToken() -> currentToken (con 10s la het han)
  Note over Int: tokenExpiresSoon(currentToken) = true (exp ≤ now + 15s)
  Int->>Auth: ensureValidToken(true)

  Note over Auth: Kiem tra refreshToken trong state va refreshInFlight == null
  Auth->>Int: POST /api/auth/refresh { refreshToken }
  Note over Int: /api/auth/refresh thuoc public paths -> bypass
  Int->>BE: POST /api/auth/refresh { refreshToken }

  alt Refresh thanh cong (200 OK)
    BE-->>Auth: ApiResponse { accessToken: newToken, refreshToken: newRefresh }
    Auth->>LS: setTokens(newTokens) -> luu signal + localStorage
    Note over Auth: finally: refreshInFlight = null
    Auth-->>Int: Tra ve newToken
    Note over Int: Kiem tra newToken != currentToken (OK)
    Int->>BE: GET /api/orders + Authorization: Bearer newToken
    BE-->>Svc: 200 OK (du lieu orders)
  else Refresh that bai (401/500) hoac khong co refreshToken
    BE-->>Auth: Error
    Auth->>LS: clearState() -> xoa signal + localStorage
    Note over Auth: finally: refreshInFlight = null
    Auth-->>Int: Tra ve null (hoac token cu)
    Int->>Router: navigateByUrl(/user-access?mode=login)
    Int-->>Svc: Throw HttpErrorResponse(401 Unauthorized)
  end
```

#### 3.4.2. Trường hợp B — Reactive Refresh khi nhận `401` & Gộp nhiều Request song song (`refreshInFlight`)

Xảy ra khi token vẫn còn `exp` (> 15s) nhưng bị Backend từ chối `401` (ví dụ: token đã bị thu hồi trên server, đổi mật khẩu, hoặc lệch đồng hồ giữa client/server). Đồng thời minh họa kịch bản **2 request song song** (Request A và Request B) cùng gặp `401`: nhờ biến `refreshInFlight` trong `AuthService`, **chỉ có duy nhất 1 request `POST /api/auth/refresh`** được gửi lên Backend.

```mermaid
sequenceDiagram
  participant ReqA as Request A (GET /api/orders)
  participant ReqB as Request B (GET /api/cart)
  participant Int as authInterceptor (FE)
  participant Auth as AuthService (@platform/shared)
  participant BE as Backend API

  par 2 request chay song song voi oldToken
    ReqA->>Int: Gui GET /api/orders
    Int->>BE: GET /api/orders (Bearer oldToken)
  and
    ReqB->>Int: Gui GET /api/cart
    Int->>BE: GET /api/cart (Bearer oldToken)
  end

  BE-->>Int: Request A nhan 401 Unauthorized
  BE-->>Int: Request B nhan 401 Unauthorized

  Note over Int,Auth: Co che Single-Flight Deduplication (refreshInFlight)
  Int->>Auth: [Luồng A] ensureValidToken(true)
  Note over Auth: refreshInFlight dang null -> tao Promise refreshInFlight
  Auth->>BE: POST /api/auth/refresh { refreshToken } (chi 1 lan duy nhat)

  Int->>Auth: [Luồng B] ensureValidToken(true)
  Note over Auth: refreshInFlight != null -> KHONG goi API, tra ve cung Promise

  BE-->>Auth: 200 OK { accessToken: newToken, refreshToken: newRefresh }
  Note over Auth: setTokens(newTokens), reset refreshInFlight = null
  Auth-->>Int: [Luồng A] Resolve newToken
  Auth-->>Int: [Luồng B] Resolve newToken

  par Ca 2 request retry dung 1 lan voi newToken
    Int->>BE: Retry GET /api/orders (Bearer newToken)
    BE-->>ReqA: 200 OK
  and
    Int->>BE: Retry GET /api/cart (Bearer newToken)
    BE-->>ReqB: 200 OK
  end
```

---

### 3.5. Vòng đời phiên, Khôi phục phiên & Đăng xuất (Session Lifecycle & Logout)

```mermaid
%%{init: { "flowchart": { "curve": "linear" } }}%%
flowchart TD
  Start(["Khoi tao AuthService"]) -- "readState() tu localStorage" --> Hydrate{"Co tokens trong shopflow.auth?"}

  Hydrate -- "Khong" --> Anonymous["Chua dang nhap (Anonymous)"]
  Hydrate -- "Co" --> Authenticated["Da xac thuc (Authenticated)"]

  Anonymous -- "login() thanh cong (setTokens + loadCurrentUser)" --> Authenticated

  Authenticated -- "Token sap het han (≤ 15s) hoac BE tra 401" --> Refreshing["Dang gia han token (Refreshing)"]
  Refreshing -- "POST /api/auth/refresh thanh cong (setTokens)" --> Authenticated
  Refreshing -- "Refresh that bai hoac thieu refreshToken" --> Clearing["Dang xoa phien (Clearing)"]

  Authenticated -- "logout() hoac retry van 401" --> Clearing
  Clearing -- "clearState() + redirect /user-access?mode=login" --> Anonymous
```

- **Khôi phục phiên (`readState`)**: Ngay khi `AuthService` được khởi tạo lần đầu, `signal(this.readState())` đọc đồng bộ chuỗi JSON tại `localStorage['shopflow.auth']` (có `try/catch` phòng dữ liệu hỏng). Ngoài ra lib còn cung cấp `auth.init()` để tải lại `/api/auth/me` khi mở lại trang (và tự `clearState()` nếu gặp 401/403).
- **Đăng xuất (`logout()`)**:
  1. Đọc `refreshToken` hiện tại; nếu tồn tại và có `logoutPath`, bắn `POST /api/auth/logout { refreshToken }` dạng *fire-and-forget* (đi qua `authInterceptor` và được bypass do thuộc `AUTH_PUBLIC_SESSION_PATHS`, tự bỏ qua lỗi mạng nếu có).
  2. Gọi ngay `clearState()` để đặt `{ tokens: null, user: null }` trong signal và gọi `localStorage.removeItem('shopflow.auth')`.

---

## 4. Kiến trúc tầng HTTP chuẩn hóa & Xử lý lỗi (`core/http`)

Các feature service của `shopFlow_fe` kế thừa từ **`BaseService`** ([base.service.ts](../src/app/core/http/base.service.ts#L11-L193)) hoặc **`CrudBaseService`** ([crud-base.service.ts](../src/app/core/http/crud-base.service.ts#L16-L52)):

```mermaid
%%{init: { "flowchart": { "curve": "linear" } }}%%
flowchart LR
  Component["Feature Page Component"] --> Service["Feature Service (vd ProductService)"]
  Service --> CrudBase["CrudBaseService Generic (search, create, update, detail, remove)"]
  CrudBase --> Base["BaseService (get, post, put, patch, delete, postMultipart, postMultipartBlob)"]
  Base --> ApiUrl["api-url.ts: apiRoot(module) + endpointController"]
  Base --> Http["HttpClient -> authInterceptor -> Backend"]
  Base -- "catchError" --> HandleErr["handleError(): chuan hoa thanh ApiError + logError(traceId)"]
  HandleErr --> Component
```

- **Hợp đồng dữ liệu thống nhất** ([api-response.interface.ts](../src/app/core/models/api-response.interface.ts#L1-L27)):
  - Mọi API trả về `ApiResponse<T>` gồm `{ transactionTime?, code, message, data, traceId }`.
  - Danh sách phân trang dùng `PageRequest` → `ApiResponse<Page<T>>`.
- **Ranh giới xử lý lỗi trong `BaseService.handleError()`** ([base.service.ts](../src/app/core/http/base.service.ts#L24-L96)):
  - **`status === 0` / `ErrorEvent`**: Lỗi mất mạng → trả câu tiếng Việt chuẩn.
  - **`401`**: Trả *"Phiên đăng nhập hết hạn. Vui lòng đăng nhập lại."* (sau khi interceptor đã thử refresh không thành công).
  - **`403`**: Ưu tiên câu chi tiết từ BE, fallback câu không có quyền.
  - **`4xx` (Validate / Nghiệp vụ)**: Đọc `data` (chuỗi, mảng hoặc map `{ field: message }`) để điền cả `apiError.message` và `apiError.fieldErrors`, giúp form gắn lỗi trực tiếp lên từng ô nhập.
  - **`5xx` (Hạ tầng)**: Ưu tiên câu nghiệp vụ nếu BE trả có chủ đích, nếu không che chi tiết kỹ thuật bằng câu chung.
  - **Truy vết & Log** ([logger.ts](../src/app/core/log/logger.ts#L6-L10)): Tự đính kèm `traceId` khi gọi `logError` (bật/tắt tập trung qua `environment.logEnabled`), bỏ qua log với mã lỗi nằm trong `quietStatuses`.

---

## 5. Ghi chú hiện trạng & Khuyến nghị khi mở rộng

Qua rà soát mã nguồn thực tế, có một số điểm cần lưu ý khi tiếp tục triển khai các feature tiếp theo (`storefront`, `cart`, `checkout`, `orders`, `seller`, `admin`...):

### 5.1. Khởi tạo phiên & Bảo vệ route

> [!IMPORTANT]
> - [app.config.ts](../src/app/app.config.ts#L17-L34) chưa đăng ký `provideAppInitializer(() => inject(AuthService).init())`, nên khi F5 reload trang, FE mới đọc lại state từ `localStorage` chứ chưa tự xác thực lại `/api/auth/me`.
> - Thư mục `src/app/core/guards/` hiện đang trống và [LayoutComponent](../src/app/layout/layout.component.ts#L8-L40) chưa được gắn vào [app.routes.ts](../src/app/app.routes.ts#L3-L27). Khi triển khai màn hình cần đăng nhập, cần tạo functional guard (`CanActivateFn`) đọc `AuthService.isAuthenticated()` / `currentUser()` (lưu ý: ẩn UI / guard ở FE chỉ phục vụ UX, kiểm tra quyền cuối cùng luôn do Backend đảm nhiệm).

### 5.2. Các chi tiết kỹ thuật nên chuẩn hóa sớm

> [!NOTE]
> - **Thống nhất HTTP abstraction**: `core/` đang có song song [BaseService](../src/app/core/http/base.service.ts#L11) / [CrudBaseService](../src/app/core/http/crud-base.service.ts#L16) và [ApiClientService](../src/app/core/services/api-client.service.ts#L9). Nên dùng thống nhất `BaseService` / `CrudBaseService` cho mọi feature để đảm bảo đồng bộ `ApiError` và `traceId`.
> - **Nhánh lỗi `409` ở màn đăng ký**: Trong [auth-page.component.ts](../src/app/features/auth/pages/auth-page.component.ts#L188-L202), `AuthRegistrationService` kế thừa `BaseService` nên lỗi trả về là `ApiError` chứ không còn là `HttpErrorResponse`; do đó điều kiện `if (error.status === 409)` nằm sau `!(error instanceof HttpErrorResponse)` sẽ không chạy (hiện đang fallback qua `getApiErrorMessage(error)`). Nên kiểm tra trực tiếp trên kiểu `ApiError`.
> - **Base64URL padding khi giải mã JWT**: Hàm `tokenExpiresSoon` ([auth.interceptor.ts](../src/app/core/http/auth.interceptor.ts#L35-L51)) gọi `atob(base64)` sau khi thay `-`/`_` nhưng chưa bù dấu `=` khi độ dài payload không chia hết cho 4. Nếu gặp JWT thiếu padding, `catch` trả `false` khiến hệ thống bỏ qua Proactive Refresh và rơi về Reactive Refresh (`401`). Bổ sung padding `=` sẽ giúp Proactive Refresh ổn định tuyệt đối.
> - **An toàn lưu trữ token**: `AuthService` đang lưu `accessToken` và `refreshToken` trong `localStorage` (`shopflow.auth`), nên cần tuân thủ nghiêm việc không chèn HTML chưa lọc (luôn dùng [SafeHtmlPipe](../src/app/shared/pipes/safe-html.pipe.ts#L4-L14) khi hiển thị nội dung động) để phòng XSS.
