# Quy chuẩn Lập trình Frontend — ShopFlow FE

Tài liệu quy định chuẩn viết mã (Coding Convention) bắt buộc cho toàn bộ dự án **ShopFlow Frontend** (`shopFlow_fe`), áp dụng đồng nhất cho **tất cả lập trình viên và AI coding agent** khi phát triển, sửa lỗi và review mã nguồn.

> [!IMPORTANT]
> **Nguyên tắc tối thượng — "Chỉ sử dụng cấu trúc Lib" (Lib-Only Policy):**
> Mọi thành phần giao diện, dịch vụ xác thực, hộp thoại, thông báo và design token **chỉ được sử dụng từ thư viện nền tảng nội bộ (`@platform/ui-kit`, `@platform/shared`)** kết hợp khung tầng lõi của ứng dụng (`src/app/core/`).
> **Nếu lib chưa có: BẮT BUỘC dừng lại để hỏi xác nhận hoặc gửi yêu cầu viết bổ sung vào lib — đồng thời cập nhật ngay tài liệu lib tại [PLATFORM_LIB_CATALOG.md](./PLATFORM_LIB_CATALOG.md).**

### Tài liệu liên quan

- [PLATFORM_LIB_CATALOG.md](./PLATFORM_LIB_CATALOG.md) — Danh mục đầy đủ thành phần, API, design tokens của `@platform/ui-kit` & `@platform/shared`, kèm mẫu yêu cầu bổ sung và lịch sử cập nhật lib.
- [FRONTEND_ARCHITECTURE.md](./FRONTEND_ARCHITECTURE.md) — Kiến trúc phân lớp, giao tiếp FE ↔ Lib và các luồng auth/HTTP.
- [PROJECT_STRUCTURE.md](./PROJECT_STRUCTURE.md) — Cây thư mục, phạm vi 12 miền nghiệp vụ và thứ tự triển khai.
- **Mã nguồn Backend (CHỈ ĐỌC — Read-Only)**: `/home/ubuntu01/Desktop/TheEnd/shopFlow_service` (tương đối: `../shopFlow_service`, quy ước BE: `../shopFlow_service/docs/CONVENTION.md`).

---

## 1. Chính sách "Chỉ sử dụng cấu trúc Lib" (Lib-Only Policy)

### 1.1. Phạm vi bắt buộc dùng từ Lib

Trước khi viết bất kỳ màn hình hay component nghiệp vụ nào, lập trình viên/agent **phải tra cứu [PLATFORM_LIB_CATALOG.md](./PLATFORM_LIB_CATALOG.md)** và tuân thủ bảng ranh giới dưới đây:

| Hạng mục                                                                                                                                  | Quy chuẩn BẮT BUỘC sử dụng                                                                                                                                                                                                                                                                                                                                                    | CẤM sử dụng trong `features/`                                                                                                                                                                   |
| ----------------------------------------------------------------------------------------------------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Form controls (nhập liệu, chọn, ngày, số, tiền, %, kéo, chấm sao, switch, checkbox, radio, chips, upload, transfer) & chế độ xem chi tiết | Các component `ss-*` từ `@platform/ui-kit` (`ss-input`, `ss-textarea`, `ss-select`, `ss-multiselect`, `ss-datepicker`, `ss-input-number`, `ss-currency`, `ss-percent`, `ss-slider`, `ss-rate`, `ss-checkbox`, `ss-radio`, `ss-switch`, `ss-chips`, `ss-upload`, `ss-transfer`, `ss-transfer-tree`, `ss-input-group`, `ss-progress-bar`) kết hợp `[ssViewMode]` cho chế độ xem | Thẻ HTML thô `<input>`, `<textarea>`, `<select>`, hoặc gọi thẳng `nz-input`, `nz-select`, `nz-date-picker`, `nz-checkbox`, `nz-radio`, `nz-switch`, `nz-input-number`, `nz-upload`, `nz-slider` |
| Nút bấm thao tác (submit, action, link-button, icon button, split button)                                                                 | `<ss-button>` từ `@platform/ui-kit`                                                                                                                                                                                                                                                                                                                                           | Thẻ `<button>` HTML thô tự style bằng CSS hoặc `nz-button` trực tiếp                                                                                                                            |
| Bảng dữ liệu phẳng & bảng cây                                                                                                             | `<ss-data-table>` (+ `toPageRequest`, `toSortParams`, `fromSpringPage`), `<ss-tree-table>`                                                                                                                                                                                                                                                                                    | `<table>` HTML thô, `nz-table` trực tiếp hoặc thư viện bảng bên thứ 3                                                                                                                           |
| Trình bày dữ liệu (thẻ, khối section, danh sách lưới, KPI, chi tiết, nhãn, huy hiệu, tệp/QR/lịch)                                         | `<ss-card>` (+ `[cardFooterStart]`), `<ss-section>`, `<ss-listview>`, `<ss-stat>`, `<ss-descriptions>`, `<ss-tag>`, `<ss-badge>`, `<ss-file-icon>`, `SsFilePreviewService`, `<ss-qr-code>`, `<ss-resource-timeline>`                                                                                                                                                          | Tự dựng component card/section/tag/badge/stat dùng chung mới, hoặc dùng trực tiếp `nz-card`, `nz-tag`, `nz-badge`, `nz-descriptions`                                                            |
| Điều hướng trong trang                                                                                                                    | `<ss-tabs>` + `<ss-tab>`, `<ss-breadcrumb>` + `SsBreadcrumbService`                                                                                                                                                                                                                                                                                                           | Tự viết tab bằng `<button role="tab">`, tự chế breadcrumb, hoặc dùng `nz-tabs` / `nz-breadcrumb` trực tiếp                                                                                      |
| Dialog, Popup, Drawer/Sidebar                                                                                                             | `SsDialogService` + `SsFormDialogBase` (khuyến nghị chính), `<ss-dialog>`, `<ss-popup>`, `<ss-sidebar>` + `SsSidebarService`                                                                                                                                                                                                                                                  | `NzModalService`, `nz-modal`, `nz-drawer`, tự chế overlay/modal bằng `position: fixed`                                                                                                          |
| Phản hồi người dùng (Toast, Confirm, Loading, Alert, Tooltip)                                                                             | `SsToastService`, `SsConfirmService`, `SsLoadingService`, `<ss-alert>`, `<ss-spin>`, `<ss-tooltip>` / `[ssTooltip]`                                                                                                                                                                                                                                                           | `window.alert()`, `window.confirm()`, `NzMessageService`, `NzNotificationService`, `nz-alert`, `nz-spin`, `nz-tooltip`                                                                          |
| Cây chọn phân cấp lớn (đơn vị/danh mục)                                                                                                   | `SsOrgUnitPickerService`, `<ss-org-unit-picker>` (hỗ trợ bí danh trung tính `SsTreePicker*`)                                                                                                                                                                                                                                                                                  | Tự viết modal cây chọn tìm kiếm từ đầu                                                                                                                                                          |
| Validate lỗi form & focus lỗi                                                                                                             | `SS_ERROR_MESSAGES` (đã cung cấp toàn cục tại `app.config.ts`), `[errorMessages]` cục bộ, `SsFormFocusInvalidDirective`, `focusFirstInvalidFormControl`                                                                                                                                                                                                                       | Tự viết `<span class="error">` lặp lại dưới từng control                                                                                                                                        |
| Xác thực & phiên đăng nhập                                                                                                                | `AuthService`, `AUTH_CONFIG` từ `@platform/shared` kết hợp `authGuard` & `authInterceptor` tại `src/app/core/`                                                                                                                                                                                                                                                                | Tự đọc/ghi `localStorage['shopflow.auth']`, tự gọi `/api/auth/login` hay `/api/auth/refresh` ngoài `AuthService`                                                                                |
| Giao diện, màu sắc, khoảng cách, cỡ chữ, breakpoint                                                                                       | Design tokens trong `@platform/ui-kit/styles/design-tokens.css` và biến ánh xạ `--app-*` tại `src/styles.css`                                                                                                                                                                                                                                                                 | Hardcode mã màu hex/rgb (`#1677ff`, `#fff`...), tự cài Tailwind/Material/Bootstrap, tự chế breakpoint ngoài 5 mốc chuẩn                                                                         |
| Tầng gọi HTTP nghiệp vụ                                                                                                                   | `BaseService` hoặc `CrudBaseService` tại `src/app/core/http/`                                                                                                                                                                                                                                                                                                                 | Inject trực tiếp `HttpClient` trong feature, dùng `fetch()`, hoặc dùng `ApiClientService` (legacy)                                                                                              |

### 1.2. Các ngoại lệ được phép có kiểm soát

1. **Thẻ HTML ngữ nghĩa bố cục (Semantic / Structural HTML)**: Được phép dùng `<main>`, `<section>`, `<header>`, `<footer>`, `<article>`, `<nav>`, `<form>`, `<div>`, `<span>`, `<h1>`–`<h3>`, `<p>`, và `<a routerLink="...">` cho liên kết điều hướng văn bản/thương hiệu.
2. **Khung ứng dụng (App Shell) tại `src/app/layout/`**: Được phép dùng tạm các module khung của `ng-zorro-antd` (`nz-layout`, `nz-sider`, `nz-header`, `nz-content`, `nz-menu`, `nz-dropdown`, `nz-avatar`, `nz-icon`) vì `@platform/ui-kit` hiện chưa cung cấp bộ App Shell/Menu/Avatar. **Ngoại lệ này chỉ áp dụng trong `src/app/layout/`**, không tự ý lan sang `src/app/features/`.
3. **Biểu tượng (`nz-icon`)**: Khi một thành phần lib yêu cầu truyền tên icon (ví dụ `icon="plus"`, `prefixIcon="search"`), sử dụng đúng tên icon Ant Design và đăng ký icon tương ứng trong `provideNzIcons([...])` tại [app.config.ts](../src/app/app.config.ts).
4. **Thành phần nghiệp vụ thuần ghép từ Lib (`features/<domain>/components/`)**: Được phép tạo component con bên trong một feature để gom bố cục/nghiệp vụ đặc thù (ví dụ `product-summary-card.component.ts`), **nhưng phần tử UI bên trong nó vẫn bắt buộc phải ghép từ các `ss-*` component và design tokens của lib**.

### 1.3. Quy trình bắt buộc khi Lib CHƯA đáp ứng

Khi phân tích thiết kế hoặc triển khai màn hình mà phát hiện thành phần/thuộc tính/token/dịch vụ **chưa có trong lib**, **TUYỆT ĐỐI KHÔNG tự ý code thay thế trong `shopFlow_fe`**. Phải thực hiện đúng quy trình sau:

```mermaid
%%{init: { "flowchart": { "curve": "linear" } }}%%
flowchart TD
  Start(["Bat dau trien khai UI / tinh nang"]) --> Lookup["1. Tra cuu PLATFORM_LIB_CATALOG.md va public-api.d.ts"]
  Lookup --> Exists{"Thanh phan / API da co trong @platform/*?"}

  Exists -- "Co + da export trong UiKitModule" --> UseNow(["Su dung truc tiep trong FE"])
  Exists -- "Co trong lib, chua vao UiKitModule" --> CheckPeer{"Co can cai them peer dependency? (vd: ss-editor can quill)"}
  CheckPeer -- "Khong" --> ImportDirect["Import truc tiep tu @platform/ui-kit hoac de xuat them vao UiKitModule + cap nhat PLATFORM_LIB_CATALOG.md"]
  CheckPeer -- "Co" --> AskLead

  Exists -- "Khong co / thieu prop, variant, token" --> Stop["2. DUNG LAI - KHONG tu che component hoac dung HTML/nz-* tho"]
  Stop --> AskLead["3. Hoi nguoi phu trach / Tech Lead hoac gui Yeu cau bo sung Lib"]

  AskLead --> Decision{"Quyet dinh?"}
  Decision -- "Dung thanh phan lib gan nhat thay the" --> UseAlt(["Ap dung phuong an lib da duoc chot"])
  Decision -- "Bo sung vao repo lib" --> ImplLib["4. Code + export + build tai repo mfe-platform-libs-no-keycloak"]

  ImplLib --> SyncFE["5. Dong bo FE: kiem tra dist/symlink + cap nhat UiKitModule (neu can)"]
  SyncFE --> UpdateDoc["6. BAT BUOC cap nhat PLATFORM_LIB_CATALOG.md (bang danh muc + API + Changelog)"]
  UpdateDoc --> Verify(["7. Chay npm run build xac nhan FE bien dich sach"])
```

#### Quy tắc riêng đối với AI Coding Agent

- Trước khi tạo hoặc sửa bất kỳ template/component nào, agent **phải đọc [PLATFORM_LIB_CATALOG.md](./PLATFORM_LIB_CATALOG.md)** để biết chính xác các `ss-*` component, input, output, service và design token hiện có.
- Nếu yêu cầu của người dùng cần một UI control, variant, thuộc tính, icon/token, hoặc tính năng lib **chưa có trong catalog** (hoặc cần cài thêm peer dependency như `quill`/`ngx-quill` cho `@platform/ui-kit/editor`):
  1. **Dừng lại, không tự chế component thay thế hoặc fallback sang HTML thô / `nz-*` thô / thư viện ngoài.**
  2. Nêu rõ thành phần/thuộc tính nào đang thiếu, đã kiểm tra gì trong `PLATFORM_LIB_CATALOG.md`.
  3. **Hỏi người dùng** chọn một trong hai hướng:
     - _(A)_ Điều chỉnh thiết kế để dùng thành phần lib gần nhất đang có.
     - _(B)_ Bổ sung vào thư viện (`@platform/ui-kit` hoặc `@platform/shared`) — kèm đề xuất API chi tiết theo mẫu tại [PLATFORM_LIB_CATALOG.md — Mục 6](./PLATFORM_LIB_CATALOG.md#6-quy-trình-yêu-cầu-bổ-sung-lib--cập-nhật-tài-liệu).
- Khi thực hiện bổ sung bất kỳ hạng mục nào vào lib, agent **bắt buộc cập nhật đồng thời [PLATFORM_LIB_CATALOG.md](./PLATFORM_LIB_CATALOG.md)** (mục mô tả chi tiết + bảng tra cứu nhanh + bảng Changelog) ngay trong cùng đợt thay đổi.

#### Tiêu chí hoàn thành (Definition of Done) cho mọi bổ sung vào Lib

Một thay đổi trên `@platform/ui-kit` hoặc `@platform/shared` chỉ được coi là hoàn tất khi đủ cả **4 điều kiện**:

1. Mã nguồn đã được viết, export tại `public-api.ts` và build thành công sang `dist/platform/*` của repo `mfe-platform-libs-no-keycloak`.
2. Nếu là component/directive dùng phổ biến trong `shopFlow_fe`, đã bổ sung vào `src/app/shared/ui-kit.module.ts` (hoặc ghi rõ cách import trực tiếp).
3. **Đã bổ sung đầy đủ vào [PLATFORM_LIB_CATALOG.md](./PLATFORM_LIB_CATALOG.md)** (tên selector/class, inputs, outputs, ví dụ, lưu ý và 1 dòng trong bảng Changelog).
4. `npm run build` tại `shopFlow_fe` chạy thành công không có lỗi TypeScript/Angular template.

### 1.4. Tham chiếu Mã nguồn Backend (CHỈ ĐƯỢC ĐỌC — Read-Only)

| Thông tin                            | Giá trị                                                                    |
| ------------------------------------ | -------------------------------------------------------------------------- |
| Đường dẫn tuyệt đối Backend          | `/home/ubuntu01/Desktop/TheEnd/shopFlow_service`                           |
| Đường dẫn tương đối từ `shopFlow_fe` | `../shopFlow_service`                                                      |
| Tài liệu quy ước Backend             | `/home/ubuntu01/Desktop/TheEnd/shopFlow_service/docs/CONVENTION.md`        |
| Endpoint gốc phát triển cục bộ       | `http://localhost:8080` (cấu hình trong `src/environments/environment.ts`) |

> [!CAUTION]
> **Quy tắc tuyệt đối với repo Backend (`shopFlow_service`):**
>
> 1. **CHỈ ĐƯỢC ĐỌC (Read-Only)**: Lập trình viên Frontend và AI Agent chỉ được đọc mã nguồn `shopFlow_service` (controller/api, request/response DTO, `PageDto`, `PageResponse`, mã lỗi `*ErrorCode`, `GlobalExceptionHandler`) để đối chiếu chính xác hợp đồng API.
> 2. **CẤM chỉnh sửa trực tiếp Backend**: Không tạo mới, sửa hay xóa bất kỳ file nào bên trong `/home/ubuntu01/Desktop/TheEnd/shopFlow_service` khi đang làm nhiệm vụ phía Frontend.
> 3. **Thiếu gì phải yêu cầu xử lý**: Nếu phát hiện Backend chưa có endpoint, thiếu trường trả về, thiếu bộ lọc/sort, lệch tên tham số hoặc có lỗi nghiệp vụ:
>    - **Không bịa API giả / mock data giả vờ đã nối backend thật**, không tự sửa code BE.
>    - Ghi rõ phần đang thiếu (đường dẫn API, HTTP method, request/response mong đợi, tham chiếu file BE liên quan) để **yêu cầu phía Backend xử lý**.
>    - Chỉ triển khai trên FE những chức năng đã có API thật ở Backend.

---

## 2. Kiến trúc Thư mục, Ranh giới Lớp & Import

### 2.1. Cấu trúc chuẩn của một Feature

Mỗi miền nghiệp vụ trong `src/app/features/<feature-name>/` tuân theo cấu trúc:

```text
src/app/features/<feature-name>/
├── <feature-name>.routes.ts        # Khai báo route lazy-load của feature
├── constants/                      # Endpoint API, hằng số cục bộ của feature (*-api-endpoints.ts)
├── models/                         # DTO request/response và model giao diện (*.model.ts)
├── services/                       # Service gọi API kế thừa BaseService/CrudBaseService
├── components/                     # Component trình bày nội bộ feature (không gọi HTTP)
└── pages/                          # Màn hình gắn với route, điều phối state và service
```

### 2.2. Ranh giới phụ thuộc giữa các lớp

- **`core/`**: Chỉ chứa hạ tầng dùng chung toàn ứng dụng (`http/`, `guards/`, `auth/`, `constants/`, `models/`, `log/`). Không chứa logic riêng của bất kỳ feature nào.
- **`layout/`**: Chỉ chứa khung hiển thị chung (`LayoutComponent`, `HeaderComponent`, `SidebarComponent`). Không gọi API nghiệp vụ trực tiếp; các thao tác như đăng xuất đẩy sự kiện `@Output()` lên `LayoutComponent` xử lý.
- **`shared/`**: Chỉ chứa wrapper tích hợp lib (`UiKitModule`, `SharedModule`) và pipe/utility thực sự được dùng từ **2 feature trở lên**. **Không tạo component UI nền tảng mới ở `shared/components/`** — mọi UI control dùng chung phải nằm ở `@platform/ui-kit`.
- **`features/`**:
  - **Không cross-import nội bộ giữa hai feature** (ví dụ `orders` không import trực tiếp component/service nội bộ của `cart`). Nếu cần chia sẻ hợp đồng hoặc logic giữa nhiều feature, phải trao đổi để đưa lên `core/` hoặc `@platform/*`.
  - **Tách biệt Smart Page và Presentational Component**: `pages/` gọi service, quản lý trạng thái tải/submit, hiện toast/confirm; `components/` nhận dữ liệu qua `@Input()` và phát sự kiện qua `@Output()`, không gọi HTTP trực tiếp.
  - **Model bám theo API DTO**: Không ánh xạ hay giả định cấu trúc bảng cơ sở dữ liệu trong frontend.

### 2.3. Quy ước Path Aliases & Thứ tự Import

Luôn sử dụng path aliases đã khai báo trong [tsconfig.json](../tsconfig.json#L19-L47) thay vì đường dẫn tương đối sâu (`../../../`):

| Alias                     | Trỏ tới                       | Cách dùng                                                                                      |
| ------------------------- | ----------------------------- | ---------------------------------------------------------------------------------------------- |
| `@platform/shared`        | `dist/platform/shared`        | `AuthService`, `AUTH_CONFIG`, auth types                                                       |
| `@platform/ui-kit`        | `dist/platform/ui-kit`        | Tất cả `ss-*` components, directives, services, helpers, types                                 |
| `@platform/ui-kit/editor` | `dist/platform/ui-kit/editor` | `SsEditorComponent` _(chỉ dùng sau khi đã được duyệt cài peer deps `quill`, `ngx-quill`)_      |
| `@core` / `@core/*`       | `src/app/core/*`              | `BaseService`, `CrudBaseService`, `ApiResponse`, `ApiError`, `Page`, `PageRequest`, `logError` |
| `@shared` / `@shared/*`   | `src/app/shared/*`            | `UiKitModule`, `FormatCurrencyPipe`, `SafeHtmlPipe`, `TruncatePipe`                            |
| `@features/*`             | `src/app/features/*`          | Dùng khi cần đường dẫn tuyệt đối trong route hoặc nội bộ                                       |
| `@env/*`                  | `src/environments/*`          | `environment`                                                                                  |
| `@app/*`                  | `src/app/*`                   | Cấu hình cấp app                                                                               |

**Thứ tự sắp xếp `import` trong mỗi file `.ts`:**

1. Angular core & framework (`@angular/core`, `@angular/common`, `@angular/forms`, `@angular/router`, `@angular/common/http`)
2. RxJS (`rxjs`, `rxjs/operators`)
3. Platform libs (`@platform/shared`, `@platform/ui-kit`)
4. Thư viện bên ngoài được phép (chỉ trong `layout/` hoặc `app.config.ts` như `ng-zorro-antd/*`, `@ant-design/icons-angular/*`)
5. Nội bộ dự án qua alias (`@env/*`, `@core/*`, `@shared/*`, `@features/*`)
6. Import tương đối cùng thư mục/feature (`../constants/...`, `../models/...`, `../services/...`, `./...`)

> [!TIP]
> Dùng `import type { ... }` cho các interface/type chỉ phục vụ kiểm tra kiểu để tương thích tốt với `isolatedModules: true` trong `tsconfig.json`.

---

## 3. Quy ước Đặt tên (Naming Conventions)

### 3.1. Tên file, thư mục và ký hiệu Angular

| Loại thành phần            | Quy ước tên file (`kebab-case`)                                                 | Tên class / biến                            | Selector / Prefix              |
| -------------------------- | ------------------------------------------------------------------------------- | ------------------------------------------- | ------------------------------ |
| Page (màn hình theo route) | `<ten>-page.component.ts` / `.html` / `.css`                                    | `<Ten>PageComponent`                        | `app-<ten>-page`               |
| Feature component          | `<ten>.component.ts` / `.html` / `.css`                                         | `<Ten>Component`                            | `app-<ten>`                    |
| Form dialog component      | `<ten>-dialog.component.ts` / `.html` / `.css`                                  | `<Ten>DialogComponent`                      | `app-<ten>-dialog`             |
| Service                    | `<ten>.service.ts`                                                              | `<Ten>Service`                              | —                              |
| Model / DTO                | `<ten>.model.ts` (vd: `role-create-request.model.ts`, `role-response.model.ts`) | `<Ten>Request`, `<Ten>Response`, `<Ten>Dto` | —                              |
| Endpoints / Constants      | `<ten>-api-endpoints.ts`, `<ten>.constants.ts`                                  | `<TEN>_API_ENDPOINTS`, `UPPER_SNAKE_CASE`   | —                              |
| Feature Routes             | `<feature>.routes.ts`                                                           | `<FEATURE>_ROUTES: Routes`                  | —                              |
| Functional Guard           | `<ten>.guard.ts`                                                                | `<ten>Guard: CanActivateFn`                 | —                              |
| Functional Interceptor     | `<ten>.interceptor.ts`                                                          | `<ten>Interceptor: HttpInterceptorFn`       | —                              |
| Pipe                       | `<ten>.pipe.ts`                                                                 | `<Ten>Pipe`                                 | `camelCase` (`formatCurrency`) |
| Utils                      | `<ten>.utils.ts`                                                                | Hàm `camelCase`                             | —                              |

### 3.2. Quy tắc đặt tên định danh

- **Prefix selector**: Mọi component của `shopFlow_fe` dùng prefix `app-` (theo [angular.json](../angular.json#L19)). **CẤM** tạo component trong FE với prefix `ss-` (dành riêng cho `@platform/ui-kit`).
- **Interface & Type**: Dùng `PascalCase` không kèm tiền tố `I` (vd: `RoleResponse`, `RegisterRequest`). _(Lưu ý: `IOptions` trong `core` là mã scaffold cũ, không nhân bản tiền tố `I` cho model mới)._
- **Hằng số & Endpoint**: Dùng `UPPER_SNAKE_CASE` kèm `as const` để giữ literal type.
- **Biến & hàm**: Dùng `camelCase`, tên có nghĩa nghiệp vụ rõ ràng, tránh viết tắt khó hiểu (`res`, `req`, `cfg` chỉ chấp nhận ở phạm vi lambda ngắn).
- **Biến boolean**: Dùng tiền tố rõ trạng thái (`isMobile`, `hasMore`, `canSubmit`) hoặc danh từ trạng thái chuẩn (`loading`, `submitting`, `disabled`, `collapsed`).
- **Handler sự kiện**: Đặt theo hành động nghiệp vụ (`submit()`, `switchMode()`, `onPageChange()`, `onRowAction()`, `deleteRole()`).

---

## 4. Quy chuẩn TypeScript & Angular 19

### 4.1. Chế độ Strict của TypeScript & Angular

Toàn bộ mã nguồn phải biên dịch sạch dưới cấu hình strict của [tsconfig.json](../tsconfig.json#L6-L54):

- `strict: true`, `noImplicitOverride: true`, `noPropertyAccessFromIndexSignature: true`, `noImplicitReturns: true`, `noFallthroughCasesInSwitch: true`.
- `strictTemplates: true`, `strictInputAccessModifiers: true`, `strictInjectionParameters: true`.
- **CẤM dùng `any`** trong mã nguồn mới. Khi chưa biết kiểu (đặc biệt biến `error` trong `catch` / `subscribe.error`), dùng `unknown` và thu hẹp kiểu bằng type guard.
- Khi ghi đè thuộc tính/method từ lớp cha (`BaseService`, `CrudBaseService`, `SsFormDialogBase`), **bắt buộc dùng từ khóa `override`**.

### 4.2. Standalone Components & Dependency Injection

- Mọi component, directive và pipe mới **bắt buộc `standalone: true`**. Không tạo thêm `NgModule` mới cho feature.
- Tách riêng 3 file `.component.ts`, `.component.html`, `.component.css` (dùng `templateUrl` và `styleUrl` số ít chuẩn Angular 19).
- **Injection**: Ưu tiên `inject()` dạng field `private readonly` cho mọi component/guard/interceptor/pipe mới:

```ts
export class RolePageComponent {
  private readonly roleAdminService = inject(RoleAdminService);
  private readonly toastService = inject(SsToastService);
}
```

> Chỉ dùng `constructor` khi cần truyền tham số lên `super(...)` (ví dụ `SsFormDialogBase` hoặc lớp kế thừa cần custom constructor) hoặc đăng ký subscription gắn với `takeUntilDestroyed()` trong injection context.

- **Import component lib trong `imports: [...]`**:
  - Màn hình dùng ít control (1–6 component `ss-*`): ưu tiên import đích danh từng standalone component/directive từ `@platform/ui-kit` (ví dụ `SsButtonComponent`, `SsInputComponent`, `SsCardComponent`, `SsFormFocusInvalidDirective`) để tối ưu tree-shaking và tường minh phụ thuộc.
  - Màn hình phức tạp dùng nhiều control `ss-*`: được phép import `UiKitModule` từ `@shared`.
  - **KHÔNG import `SharedModule` trong feature** chỉ để lấy `ss-*`, vì `SharedModule` kéo theo nhiều module `ng-zorro-antd` dùng cho `layout/`.

### 4.3. State Management (Signals) & RxJS

- **Angular Signals**: Ưu tiên dùng `signal()` và `computed()` cho state UI cục bộ và đọc trực tiếp các signal từ lib (`authService.currentUser()`, `authService.isAuthenticated()`, `breadcrumbService.override()`).
- **RxJS & Chống rò rỉ bộ nhớ (Memory Leak)**:
  - Mọi `Observable` sống dài (như `route.queryParamMap`, `form.valueChanges`, `router.events`, `Subject`) **bắt buộc** kết thúc bằng `takeUntilDestroyed()` (hoặc `takeUntilDestroyed(this.destroyRef)` ngoài constructor) hay dùng `async` pipe.
  - HTTP observable một lần (`BaseService.get/post/put/patch/delete`) phải dùng `finalize(() => ...)` để luôn đặt lại cờ `submitting` / `loading` hoặc gọi `loadingService.hide()`.
- **Tránh tạo reference mới trong getter/template**: Không trả về mảng/object mới trong getter được bind vào `[columns]`, `[settings]`, `[options]` của `ss-data-table`, `ss-tree-table`, `ss-select` — sẽ khiến component chạy `ngOnChanges` liên tục. Luôn khai báo field `readonly` hoặc `computed()`.

---

## 5. Quy chuẩn Template HTML, Forms & Tương tác UI với Lib

### 5.1. Reactive Forms (Typed Forms) & Validation

1. Luôn dùng **Typed Reactive Forms** (`FormGroup`, `FormControl` với `{ nonNullable: true }` khi giá trị không chấp nhận `null`):
   ```ts
   readonly form = new FormGroup({
     code: new FormControl('', {
       nonNullable: true,
       validators: [Validators.required, Validators.maxLength(50)],
     }),
     roleName: new FormControl('', {
       nonNullable: true,
       validators: [Validators.required, Validators.maxLength(100)],
     }),
   });
   ```
2. Luôn đặt `autocomplete="off" novalidate` trên `<form [formGroup]="form" (ngSubmit)="submit()">`.
3. **Bắt buộc import `SsFormFocusInvalidDirective`** (từ `@platform/ui-kit`) vào component chứa form để tự động cuộn và focus vào ô nhập lỗi đầu tiên khi người dùng submit form không hợp lệ.
4. Trình tự chuẩn trong hàm `submit()`:
   ```ts
   submit(): void {
     this.form.markAllAsTouched();
     if (this.form.invalid || this.submitting) {
       return;
     }

     const raw = this.form.getRawValue();
     this.submitting = true;
     this.service
       .create(raw)
       .pipe(finalize(() => (this.submitting = false)))
       .subscribe({ ... });
   }
   ```
5. **Thông điệp lỗi chuẩn hóa**:
   - Không tự vẽ thẻ hiển thị lỗi riêng dưới control `ss-*`. Hệ thống đã đăng ký `SS_ERROR_MESSAGES` với `SS_DEFAULT_ERROR_MESSAGES` trong [app.config.ts](../src/app/app.config.ts#L45-L48).
   - Truyền `label` đầy đủ cho mọi control `ss-*` để thông điệp lỗi tự nội suy `{label}` chính xác.
   - Chỉ truyền `[errorMessages]` cục bộ khi cần thông điệp nghiệp vụ đặc thù (vd: `passwordMismatch`, hoặc câu yêu cầu riêng của BA).
   - Khi Backend trả `ApiError.fieldErrors`, map lỗi vào đúng `FormControl` (`control.setErrors({ server: message })` kèm `[errorMessages]` hoặc thông báo qua `SsToastService`).

### 5.2. Dialog Form, Xác nhận, Toast & Loading

- **Form thêm/sửa dạng hộp thoại**: Sử dụng **`SsDialogService.open(MyFormDialogComponent, config)`** và cho dialog component kế thừa **`SsFormDialogBase<R, S>`** (xem mẫu chi tiết tại [PLATFORM_LIB_CATALOG.md — Mục 4.5](./PLATFORM_LIB_CATALOG.md#45-nhóm-overlay-dialog-popup--sidebar)).
  - Không đặt `autoFocus: true` nếu không thật sự cần — mặc định lib chỉ focus khung dialog để tránh ô nhập đầu bị blur rồi báo lỗi đỏ ngay khi chưa gõ.
- **Hộp thoại xác nhận thao tác (xóa, hủy đơn, khóa tài khoản...)**:
  ```ts
  const ok = await this.confirmService.confirm(
    'Xác nhận xóa vai trò',
    `Bạn có chắc muốn xóa vai trò "${role.roleName}"?`,
    { type: 'danger', okText: 'Xóa', cancelText: 'Hủy' },
  );
  if (!ok) return;
  ```
- **Thông báo nổi (Toast)**:
  ```ts
  this.toastService.show({
    severity: 'success', // 'success' | 'info' | 'warning' | 'error'
    summary: 'Tạo vai trò thành công',
    detail: `Đã tạo vai trò ${response.data.roleName}.`,
  });
  ```
- **Loading theo ngữ cảnh**:
  - Nút hành động: `<ss-button [loading]="submitting" [disabled]="submitting" loadingText="Đang lưu...">`.
  - Tải dữ liệu một khối/trang: `<ss-spin [spinning]="loading" tip="Đang tải...">`.
  - Khóa tương tác toàn màn hình khi xử lý giao dịch quan trọng: `this.loadingService.show('Đang xử lý...')` kết hợp `finalize(() => this.loadingService.hide())`.

### 5.3. Bảng dữ liệu (`ss-data-table`), Cây (`ss-tree-table`) & Danh sách (`ss-listview`)

- Mọi bảng phân trang server-side với Spring Backend **bắt buộc dùng helper chuẩn của lib**: `toPageRequest(query)`, `toSortParams(query)`, và `fromSpringPage(response.data)` từ `@platform/ui-kit`.
- Luôn truyền `rowKey` rõ ràng (vd `rowKey: 'id'` hoặc `(row) => row.code`).
- Với màn hình danh sách chính chiếm toàn bộ khung nội dung, dùng `[fill]="true"` trên `<ss-data-table>`, `<ss-tree-table>`, `<ss-card>`, `<ss-listview>`, `<ss-tabs>` hoặc `<ss-transfer-tree>` để lib tự nối chuỗi chiều cao (`linkFillChain`), không đặt cứng `scrollY: '500px'` nếu không có lý do đặc biệt.
- Luôn khai báo `trackBy` (hoặc `track` với `@for`) cho mọi danh sách lặp.
- Giữ thống nhất cú pháp control flow trong cùng một template (không trộn lẫn `*ngIf`/`*ngFor` với `@if`/`@for` trong cùng 1 file `.html`).

---

## 6. Quy chuẩn CSS, Design Tokens & Responsive

### 6.1. Bắt buộc dùng Design Tokens

Mọi file `.component.css` chỉ sử dụng các biến CSS từ [design-tokens.css](../node_modules/@platform/ui-kit/styles/design-tokens.css) và biến ánh xạ cấp ứng dụng trong [src/styles.css](../src/styles.css):

- **Màu sắc**: `var(--color-primary)`, `var(--color-primary-hover)`, `var(--color-primary-active)`, `var(--color-primary-bg)`, `var(--color-on-primary)`, `var(--color-text)`, `var(--color-text-secondary)`, `var(--color-text-tertiary)`, `var(--color-bg)`, `var(--color-bg-container)`, `var(--color-bg-layout)`, `var(--color-border)`, `var(--color-border-secondary)`, `var(--color-success*)`, `var(--color-warning*)`, `var(--color-error*)`, `var(--color-info*)`, `var(--color-link*)`.
- **Khoảng cách co giãn**: `var(--space-xs)`, `var(--space-sm)`, `var(--space-md)`, `var(--space-lg)`, `var(--space-xl)`.
- **Cỡ chữ & độ đậm**: `var(--font-size-sm)`, `var(--font-size-base)`, `var(--font-size-lg)`, `var(--font-weight-semibold)`, `var(--font-family-base)`.
- **Bo góc & đổ bóng**: `var(--radius-sm)`, `var(--radius-base)`, `var(--radius-lg)`, `var(--shadow-1)`, `var(--shadow-2)`.
- **CẤM** viết mã màu cứng (`#hex`, `rgb(...)`, `rgba(...)`) trong CSS của feature. Nếu cần pha màu trong suốt từ token, dùng `color-mix(in srgb, var(--color-...) X%, transparent)`.

### 6.2. Hệ Breakpoint duy nhất

CSS không hỗ trợ `var()` trong điều kiện `@media`, nhưng **chỉ được phép gõ đúng 5 mốc chuẩn** định nghĩa trong `design-tokens.css` (khớp `ng-zorro-antd` và `MOBILE_BREAKPOINT_QUERY`):

| Tên mốc      | Token tham chiếu        | Điều kiện `@media` chuẩn        | Ngữ cảnh                          |
| ------------ | ----------------------- | ------------------------------- | --------------------------------- |
| Phone        | `--bp-phone`            | `@media (max-width: 575.98px)`  | Điện thoại                        |
| Tablet dọc   | `--bp-tablet`           | `@media (max-width: 767.98px)`  | Tablet dọc / chuyển drawer mobile |
| Tablet ngang | `--bp-tablet-landscape` | `@media (max-width: 991.98px)`  | Tablet ngang                      |
| Laptop       | `--bp-laptop`           | `@media (max-width: 1199.98px)` | Laptop nhỏ                        |
| Desktop rộng | `--bp-desktop-wide`     | `@media (min-width: 1600px)`    | Màn hình PC lớn                   |

> **CẤM** tự thêm mốc breakpoint ngoài 5 giá trị trên (ví dụ `640px`, `680px`, `860px`, `1024px`).

### 6.3. Đóng gói Style & Không phá vỡ Lib

- Luôn đặt `:host { display: block; }` ở đầu CSS của page/component khi cần kiểm soát bố cục.
- **CẤM dùng `::ng-deep`** để sửa CSS nội bộ của các component `ss-*` trong feature.
  - Nếu lib đã phơi token tùy chỉnh (ví dụ `--dialog-footer-align`, `--table-cell-max-lines`), chỉ ghi đè biến CSS đó trên host/container.
  - Nếu cần thay đổi giao diện/biến thể mà token chưa hỗ trợ → thực hiện **Quy trình yêu cầu bổ sung Lib** ở Mục 1.3.
- Giữ CSS mỗi component gọn nhẹ, tôn trọng budget trong [angular.json](../angular.json#L60-L64) (warning `35kB`, error `50kB`).

---

## 7. Quy chuẩn HTTP, Xử lý Lỗi, Logging & Bảo mật

### 7.1. Service gọi API (Bắt buộc kế thừa `BaseService` / `CrudBaseService`)

- **Mọi feature service gọi API nghiệp vụ phải kế thừa `BaseService` hoặc `CrudBaseService`** ([base.service.ts](../src/app/core/http/base.service.ts), [crud-base.service.ts](../src/app/core/http/crud-base.service.ts)):
  - Khai báo `protected override readonly module: ApiModule = '<module>';` (một trong: `'account' | 'admin' | 'catalog' | 'inventory' | 'cart' | 'order' | 'payment' | 'chat' | 'analytics'`).
  - Mọi endpoint đặt tại `features/<domain>/constants/*-api-endpoints.ts` (`as const`), không ghép cứng host `http://localhost:8080`.
  - Mọi phương thức trả về `Observable<ApiResponse<T>>` (hoặc `Observable<ApiResponse<Page<T>>>` với phân trang).
- **KHÔNG** dùng `ApiClientService` ([api-client.service.ts](../src/app/core/services/api-client.service.ts)) cho code mới vì service này không chuẩn hóa `ApiError`, `fieldErrors` và `traceId`.

#### Ví dụ chuẩn — Service CRUD kế thừa `CrudBaseService`

```ts
// src/app/features/seller/constants/product-api-endpoints.ts
import type { CrudEndpoints } from '@core';

export const PRODUCT_API_ENDPOINTS: CrudEndpoints = {
  BASE: 'api/seller/products',
  SEARCH: '/search',
  CREATE: '',
  UPDATE: '',
  DETAIL: '',
  DELETE: '',
} as const;
```

```ts
// src/app/features/seller/services/product-seller.service.ts
import { Injectable } from '@angular/core';
import { CrudBaseService } from '@core';
import { PRODUCT_API_ENDPOINTS } from '../constants/product-api-endpoints';
import type {
  ProductCreateRequest,
  ProductResponse,
  ProductSearchRequest,
  ProductUpdateRequest,
} from '../models/product.model';

@Injectable({ providedIn: 'root' })
export class ProductSellerService extends CrudBaseService<
  ProductResponse,
  ProductCreateRequest,
  ProductUpdateRequest,
  ProductSearchRequest
> {
  protected override readonly module = 'catalog';
  protected override endpoints = PRODUCT_API_ENDPOINTS;
}
```

### 7.2. Xử lý Lỗi chuẩn theo `ApiError`

- Mọi lỗi từ `BaseService` / `CrudBaseService` đã được chuẩn hóa thành interface `ApiError` (`{ message, status, fieldErrors, errorDetail, traceId }`):
  - **Không** viết `if (error instanceof HttpErrorResponse)` khi hứng lỗi từ `BaseService` (vì điều kiện đó luôn `false`!).
  - Dùng type guard kiểm tra `ApiError`, hiển thị `apiError.message` lên `SsToastService` và gắn `apiError.fieldErrors` lên form khi cần.
  - Ngoại lệ duy nhất: `AuthService.login()` từ `@platform/shared` ném `HttpErrorResponse` trực tiếp do lib không kế thừa `BaseService`.
- Với các mã HTTP là trạng thái bình thường (vd `404` khi kiểm tra dữ liệu tùy chọn), truyền `{ quietStatuses: [404] }` để tránh ghi log lỗi giả.

### 7.3. Logging

- **CẤM** gọi trực tiếp `console.log`, `console.warn`, `console.error` trong `src/app/features/` và `src/app/shared/`.
- Sử dụng `logInfo`, `logWarn`, `logError` từ `@core` ([logger.ts](../src/app/core/log/logger.ts)) để bật/tắt tập trung qua `environment.logEnabled`.

### 7.4. Routing, Bảo mật & Chống XSS

- **Lazy Loading & Guard**: Mỗi feature có file `<feature>.routes.ts` riêng và được nạp qua `loadChildren` trong [app.routes.ts](../src/app/app.routes.ts). Mọi route yêu cầu đăng nhập phải gắn `canActivate: [authGuard]`.
- **Token & Phiên**: Không tự đụng chạm `localStorage['shopflow.auth']`, không tự giải mã JWT rải rác trong feature (đã tập trung tại `AuthService` và `auth-token.utils.ts`).
- **Phân quyền**: Kiểm tra vai trò/quyền ở FE chỉ phục vụ trải nghiệm hiển thị (ẩn/hiện nút, menu); Backend luôn là nơi quyết định quyền thực thi.
- **Chống XSS**: Vì token được lưu ở `localStorage`, **cấm** render HTML thô bằng `[innerHTML]` mà chưa lọc qua `SafeHtmlPipe` (`[innerHTML]="html | safeHtml"`), và **cấm** gọi `DomSanitizer.bypassSecurityTrustHtml()` với dữ liệu người dùng hoặc API không tin cậy.
- **Thanh toán mô phỏng (`payments`)**: Frontend chỉ gửi yêu cầu khởi tạo giao dịch và hiển thị trạng thái đọc từ API Backend; tuyệt đối không tự cập nhật trạng thái "đã thanh toán" chỉ từ thao tác click phía client.

---

## 8. Định dạng Mã nguồn, Comment & Checklist Review PR

### 8.1. Formatting & Comment

- Tuân thủ [.prettierrc](../.prettierrc) và [.editorconfig](../.editorconfig):
  - `UTF-8`, thụt lề **2 spaces**, `printWidth: 100`, `singleQuote: true`, `angular` parser cho `.html`, có dòng trống cuối file, không để khoảng trắng thừa cuối dòng.
- Comment bằng **tiếng Việt có dấu**, ngắn gọn, tập trung giải thích **lý do (Why)**, ràng buộc nghiệp vụ hoặc chia bước (`// Bước 1: ...`) ở các luồng phức tạp (xác thực, interceptor, guard, submit nhiều bước). Không viết comment thừa lặp lại câu lệnh hiển nhiên.

### 8.2. Checklist bắt buộc trước khi Commit / Tạo Pull Request

- [ ] **Lib-Only Check**: Toàn bộ control nhập liệu, nút bấm, bảng, card, tab, dialog, confirm, toast, loading, tooltip đều dùng từ `@platform/ui-kit` và `@platform/shared`. Không có thẻ HTML form/button/table thô hoặc `nz-*` lách lib trong `features/`.
- [ ] **Escalation & Lib Docs Check**: Nếu cần thành phần/thuộc tính/token mới chưa có trong lib, đã hỏi xác nhận hoặc bổ sung vào lib và **đã cập nhật [PLATFORM_LIB_CATALOG.md](./PLATFORM_LIB_CATALOG.md)** kèm Changelog.
- [ ] **Styling & Responsive Check**: Không có mã màu cứng (`#hex`/`rgb`), không có `::ng-deep` đè ruột `ss-*`, chỉ dùng đúng 5 mốc breakpoint chuẩn.
- [ ] **Forms & Validation Check**: Dùng Typed Reactive Forms, đã gắn `SsFormFocusInvalidDirective`, dùng `SS_ERROR_MESSAGES` toàn cục, chống bấm đúp submit (`submitting`).
- [ ] **HTTP & Backend Contract Check**: Đã đối chiếu API thật từ `../shopFlow_service` (chỉ đọc, không sửa BE), service kế thừa `BaseService` hoặc `CrudBaseService`, endpoint nằm trong `constants/`, xử lý lỗi theo `ApiError`, không dùng `ApiClientService` hay `console.log`. Nếu thiếu API/trường phía BE đã liệt kê yêu cầu xử lý thay vì bịa mock.
- [ ] **Memory & Security Check**: Đã dọn subscription bằng `takeUntilDestroyed()`, không lộ token, mọi HTML động đều qua `SafeHtmlPipe`.
- [ ] **Build Check**: Đã chạy `npm run build` tại `shopFlow_fe` và biên dịch thành công không có lỗi.

---

## 9. Ghi chú Nợ kỹ thuật Hiện có (Legacy Exceptions cần chuẩn hóa dần)

Một số đoạn mã được viết trước thời điểm ban hành quy chuẩn này còn tồn tại vài điểm chưa chuẩn. **Lập trình viên và AI Agent KHÔNG được sao chép các mẫu dưới đây cho feature mới**, và nên chuẩn hóa dần khi chạm tới file liên quan:

1. **[auth-page.component.html](../src/app/features/auth/pages/auth-page.component.html) & [auth-page.component.css](../src/app/features/auth/pages/auth-page.component.css)**:
   - Còn dùng `<button role="tab">` và `<button class="secondary-action">` / `<button class="inline-switch">` thay cho `<ss-tabs>` / `<ss-button variant="link">`.
   - Còn dùng các breakpoint tự chế (`860px`, `680px`, `380px`) thay vì 5 mốc chuẩn (`575.98px`, `767.98px`, `991.98px`).
   - Trong [auth-page.component.ts](../src/app/features/auth/pages/auth-page.component.ts#L91-L93), `password.valueChanges.subscribe(...)` nên bổ sung `pipe(takeUntilDestroyed())`; hàm `getRegistrationErrorMessage()` nên kiểm tra trực tiếp trên `ApiError` thay vì `HttpErrorResponse`.
2. **[api-client.service.ts](../src/app/core/services/api-client.service.ts)**: Giữ lại từ khung scaffold ban đầu, không dùng cho các feature mới (thay bằng `BaseService` / `CrudBaseService`).
3. **[ui-kit.module.ts](../src/app/shared/ui-kit.module.ts)**: Mới re-export 31 component đầu của `@platform/ui-kit`; một số component/directive đã có trong lib (`SsStatComponent`, `SsListViewComponent`, `SsSliderComponent`, `SsSidebarComponent`, `SsTransferComponent`, `SsTransferTreeComponent`, `SsTooltipDirective`, `SsFormFocusInvalidDirective`, `SsCardFooterStartDirective`, `SsOrgUnitPickerComponent`) chưa được đưa vào module này — chi tiết cách dùng xem tại [PLATFORM_LIB_CATALOG.md](./PLATFORM_LIB_CATALOG.md).
