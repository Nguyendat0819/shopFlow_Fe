# Tài liệu Thư viện Nền tảng — Platform Lib Catalog (`@platform/ui-kit` & `@platform/shared`)

Tài liệu là **nguồn chân lý duy nhất (Single Source of Truth)** trong `shopFlow_fe` liệt kê toàn bộ thành phần, directive, service, helper và design tokens hiện có của hai thư viện nền tảng **`@platform/shared`** và **`@platform/ui-kit`**, đồng thời quy định quy trình gửi yêu cầu bổ sung và cập nhật tài liệu lib.

> [!IMPORTANT]
> **Bắt buộc đọc cùng [FRONTEND_CODING_CONVENTION.md](./FRONTEND_CODING_CONVENTION.md):**
> - Lập trình viên và AI Agent **phải tra cứu tài liệu này trước khi viết UI**.
> - **Không có trong danh mục này → KHÔNG tự chế component/HTML/nz-* thay thế → Phải hỏi hoặc gửi Yêu cầu bổ sung vào Lib (Mục 6).**
> - **Mọi bổ sung mới vào repo lib bắt buộc phải cập nhật đồng thời vào tài liệu này (bảng danh mục + API + Changelog).**

---

## 1. Thông tin Phiên bản & Liên kết Lib

| Gói thư viện | Phiên bản hiện tại | Đường dẫn local (symlink trong `package.json`) | Cách nạp vào FE |
| --- | --- | --- | --- |
| `@platform/shared` | `0.1.0` | `../../Code/mfe-platform-libs-no-keycloak/dist/platform/shared` | Import trực tiếp `@platform/shared`; cung cấp `AUTH_CONFIG` trong [app.config.ts](../src/app/app.config.ts) |
| `@platform/ui-kit` | `0.2.179` | `../../Code/mfe-platform-libs-no-keycloak/dist/platform/ui-kit` | Import trực tiếp `@platform/ui-kit` hoặc qua [UiKitModule](../src/app/shared/ui-kit.module.ts); cung cấp `SS_ERROR_MESSAGES` trong [app.config.ts](../src/app/app.config.ts) |
| `@platform/ui-kit/editor` | `0.2.179` (sub-entry) | `../../Code/mfe-platform-libs-no-keycloak/dist/platform/ui-kit/editor` | Entry point phụ; yêu cầu cài peer deps tùy chọn `quill` (`^2.0.0`) & `ngx-quill` (`^27.0.0`) — **hiện chưa cài ở `shopFlow_fe`** |
| `design-tokens.css` | đi kèm `@platform/ui-kit` | `../../Code/mfe-platform-libs-no-keycloak/dist/platform/ui-kit/styles/design-tokens.css` | Nạp toàn cục trong [angular.json](../angular.json#L44-L49) ngay trước `src/styles.css` |

---

## 2. Bảng Tra cứu Nhanh theo Nhu cầu UI (Quick Decision Matrix)

Tra cứu cột **Nhu cầu** trước khi code để chọn đúng thành phần lib và biết cách import:

- **✅ `UiKitModule`**: Đã re-export trong [ui-kit.module.ts](../src/app/shared/ui-kit.module.ts) (dùng được qua `UiKitModule` hoặc import standalone trực tiếp từ `@platform/ui-kit`).
- **⚠️ Import trực tiếp**: Đã có sẵn trong `@platform/ui-kit` nhưng chưa re-export trong `UiKitModule` → import standalone trực tiếp từ `@platform/ui-kit` (hoặc cập nhật `UiKitModule`).
- **⚡ Service (`root`)**: Injectable `providedIn: 'root'`, chỉ cần `inject(...)`.
- **🔒 Cần cài peer deps**: Có trong lib nhưng cần hỏi/duyệt cài thêm package trước khi dùng.

| Nhu cầu giao diện / nghiệp vụ | Thành phần Lib chuẩn | Selector / Class | Trạng thái trong FE |
| --- | --- | --- | --- |
| Nút bấm (primary, outline, link, text, icon-only, split, loading) | `SsButtonComponent` | `<ss-button>` | ✅ `UiKitModule` |
| Ô nhập văn bản, mật khẩu (có nút mắt), email, tel, số cơ bản, textarea gọn | `SsInputComponent` | `<ss-input>` | ✅ `UiKitModule` |
| Ô nhập văn bản nhiều dòng chuyên dụng (đếm ký tự, resize, helperText) | `SsTextareaComponent` | `<ss-textarea>` | ✅ `UiKitModule` |
| Nhóm input kèm addon trước/sau | `SsInputGroupComponent` | `<ss-input-group>` | ✅ `UiKitModule` |
| Chọn 1 giá trị (lọc tiếng Việt bỏ dấu, serverSearch, optionTemplate) | `SsSelectComponent` | `<ss-select>` | ✅ `UiKitModule` |
| Chọn nhiều giá trị (danh sách vừa/nhỏ, có chọn tất cả + tìm kiếm) | `SsMultiselectComponent` | `<ss-multiselect>` | ✅ `UiKitModule` |
| Chọn nhiều từ nguồn dữ liệu lớn có tìm kiếm & tải thêm theo trang | `SsTransferComponent` | `<ss-transfer>` | ⚠️ Import trực tiếp |
| Chọn phân quyền / cây 2 bảng "chưa chọn ↔ đã chọn" | `SsTransferTreeComponent` | `<ss-transfer-tree>` | ⚠️ Import trực tiếp |
| Chọn 1 phương án dạng radio (field, panel, choice, explanatory) | `SsRadioComponent` | `<ss-radio>` | ✅ `UiKitModule` |
| Chọn tick đơn hoặc nhóm checkbox (default / choice card) | `SsCheckboxComponent` | `<ss-checkbox>` | ✅ `UiKitModule` |
| Công tắc bật/tắt (boolean) | `SsSwitchComponent` | `<ss-switch>` | ✅ `UiKitModule` |
| Chọn ngày, tuần, tháng, quý, năm hoặc khoảng ngày (range) + giờ | `SsDatepickerComponent` | `<ss-datepicker>` | ✅ `UiKitModule` |
| Nhập số, tiền tệ (chọn loại tiền VND/USD) hoặc phần trăm | `SsInputNumberComponent` | `<ss-input-number>` | ✅ `UiKitModule` |
| Nhập số tiền phân cách hàng nghìn (gọn, kế thừa `SsControlBase`) | `SsCurrencyComponent` | `<ss-currency>` | ✅ `UiKitModule` |
| Nhập phần trăm `0..100` (gọn, kế thừa `SsControlBase`) | `SsPercentComponent` | `<ss-percent>` | ✅ `UiKitModule` |
| Chọn giá trị bằng thanh trượt (thang điểm, khoảng giá, marks/bands) | `SsSliderComponent` | `<ss-slider>` | ⚠️ Import trực tiếp |
| Chấm điểm sao `1..count` (CVA + Validator, hỗ trợ nhãn từng mức) | `SsRateComponent` | `<ss-rate>` | ⚠️ Import trực tiếp |
| Nhập danh sách thẻ/tags (validate trùng, chipPattern, maxLength) | `SsChipsComponent` | `<ss-chips>` | ✅ `UiKitModule` |
| Tải tệp kéo-thả / dạng nút / xem trước tệp sẵn có | `SsUploadComponent` | `<ss-upload>` | ✅ `UiKitModule` |
| Thanh tiến trình (tiến độ upload, hoàn tất bước) | `SsProgressBarComponent` | `<ss-progress-bar>` | ✅ `UiKitModule` |
| Soạn thảo văn bản giàu định dạng HTML (Quill, mẫu email/mô tả) | `SsEditorComponent` | `<ss-editor>` (`@platform/ui-kit/editor`) | 🔒 Cần cài `quill`, `ngx-quill` |
| Chế độ xem chi tiết bằng form controls (chỉ đọc sạch, không nền xám, trống hiện `—`) | `SsViewModeDirective` | `[ssViewMode]` / `ssViewMode` | ✅ `UiKitModule` |
| Tự động scroll & focus control lỗi đầu tiên khi submit form | `SsFormFocusInvalidDirective` | `form[formGroup]` | ⚠️ Import trực tiếp |
| Bảng dữ liệu phẳng (search, filter/sort/setting drawer, quickFilters, summaryRow, paging) | `SsDataTableComponent` | `<ss-data-table>` | ✅ `UiKitModule` |
| Bảng cây phân cấp (lazy/server/client, resize cột, toolbar, searchCompanion, paging) | `SsTreeTableComponent` | `<ss-tree-table>` | ✅ `UiKitModule` |
| Thẻ khung nội dung (header, icon, status, tabs, actions, menu, footerStart) | `SsCardComponent` + `SsCardFooterStartDirective` | `<ss-card>`, `[cardFooterStart]` | ✅ Card / ⚠️ Directive |
| Khối phân đoạn trong thẻ/dialog (tiêu đề, số đếm, mô tả, cụm nút phải, vạch ngăn) | `SsSectionComponent` | `<ss-section>` | ✅ `UiKitModule` |
| Danh sách thẻ / lưới responsive (ngang/dọc, `loadMode: more\|scroll`) | `SsListViewComponent` | `<ss-listview>` | ⚠️ Import trực tiếp |
| Thẻ KPI / con số thống kê đầu trang | `SsStatComponent` | `<ss-stat>` | ⚠️ Import trực tiếp |
| Bảng / lưới chi tiết key-value (`layout="bordered"` kẻ bảng hoặc `"vertical"` không viền) | `SsDescriptionsComponent` | `<ss-descriptions>` | ✅ `UiKitModule` |
| Icon SVG theo loại tệp (PDF, Word, Excel, CSV, ảnh, ZIP...) | `SsFileIconComponent` | `<ss-file-icon>` | ⚠️ Import trực tiếp |
| Xem trước tệp ảnh / PDF dạng hộp thoại lớn | `SsFilePreviewService` | `open({ url, fileName, contentType? })` | ⚡ Service |
| Tạo mã QR ngay tại trình duyệt và tải ảnh PNG | `SsQrCodeComponent` | `<ss-qr-code>` | ⚠️ Import trực tiếp |
| Lịch theo tài nguyên (phòng, xe, lịch sự kiện theo giờ/ngày) | `SsResourceTimelineComponent` | `<ss-resource-timeline>` | ⚠️ Import trực tiếp |
| Định dạng số theo chuẩn hệ thống (`1,000,000`) | `SsNumberPipe` | `value \| ssNumber` | ⚠️ Import trực tiếp |
| Nhãn trạng thái / chip bấm được | `SsTagComponent` | `<ss-tag>` | ✅ `UiKitModule` |
| Huy hiệu số đếm hoặc chấm trạng thái | `SsBadgeComponent` | `<ss-badge>` | ✅ `UiKitModule` |
| Điều hướng theo Tab trong trang | `SsTabsComponent` + `SsTabComponent` | `<ss-tabs>`, `<ss-tab>` | ✅ `UiKitModule` |
| Breadcrumb + ghi đè tiêu đề động | `SsBreadcrumbComponent` + `SsBreadcrumbService` | `<ss-breadcrumb>` | ✅ Comp / ⚡ Service |
| Hộp thoại mở bằng code (khuyến nghị cho form thêm/sửa) | `SsDialogService` + `SsFormDialogBase` | `SS_DIALOG_DATA`, `SsDialogRef` | ⚡ Service |
| Hộp thoại khai báo trong template (hỗ trợ multi-step) | `SsDialogComponent` | `<ss-dialog>` | ✅ `UiKitModule` |
| Popup trạng thái (info/success/warning/error/confirm, multi-step) | `SsPopupComponent` | `<ss-popup>` | ✅ `UiKitModule` |
| Ngăn trượt trái/phải (Drawer) | `SsSidebarComponent` + `SsSidebarService` | `<ss-sidebar>` | ⚠️ Comp / ⚡ Service |
| Thông báo nổi góc màn hình (Toast) | `SsToastService` | `show({ severity, summary, detail })` | ⚡ Service |
| Hộp thoại xác nhận (xóa, hủy, cảnh báo) | `SsConfirmService` | `confirm(title, content, options)` | ⚡ Service |
| Loading chặn toàn màn hình (có reference counting) | `SsLoadingService` | `show(tip?)`, `hide()`, `reset()` | ⚡ Service |
| Thông báo inline trên trang | `SsAlertComponent` | `<ss-alert>` | ✅ `UiKitModule` |
| Con quay loading bao quanh vùng nội dung | `SsSpinComponent` | `<ss-spin>` | ✅ `UiKitModule` |
| Tooltip dạng bọc hoặc gắn trực tiếp lên phần tử | `SsTooltipComponent` / `SsTooltipDirective` | `<ss-tooltip>` / `[ssTooltip]` | ✅ Comp / ⚠️ Directive |
| Cây chọn đơn vị / danh mục phân cấp lớn (dạng dialog hoặc nhúng) | `SsOrgUnitPickerService` / `SsOrgUnitPickerComponent` | `<ss-org-unit-picker>` | ⚠️ Comp / ⚡ Service |
| Hộp thoại Trình ký MO dùng chung (nghiệp vụ MB) | `SsMoSignService` | `open(options)` | ⚡ Service |
| Xác thực, lưu phiên, lấy token & thông tin người dùng | `AuthService`, `AUTH_CONFIG`, `CurrentUserService` | `@platform/shared` | ⚡ Service |

---

## 3. Danh mục `@platform/shared` (`v0.1.0`)

| Biểu tượng | Loại | Mô tả & API chính |
| --- | --- | --- |
| `AuthService` | Service (`root`) | Quản lý trạng thái phiên (`localStorage` theo `storageKey: 'shopflow.auth'`) và single-flight refresh lock:<br>• Signals: `isAuthenticated: Signal<boolean>`, `currentUser: Signal<AuthUser \| null>`<br>• Getters: `claims: Record<string, unknown>`, `apiBaseUrls: string[]`<br>• Methods: `init(): Promise<void>`, `login(req: LoginRequest): Promise<AuthUser \| null>`, `loadCurrentUser(): Promise<AuthUser \| null>`, `getToken(): string`, `ensureValidToken(force?: boolean): Promise<string \| null>`, `logout(): void` |
| `AUTH_CONFIG` | `InjectionToken<AuthConfigOptions>` | Đã cấu hình tại [app.config.ts](../src/app/app.config.ts#L41-L44) từ `environment.auth` (`apiBaseUrl`, `loginPath`, `refreshPath`, `mePath`, `logoutPath`, `storageKey`). |
| `AuthConfigOptions`, `LoginRequest`, `AuthTokens`, `AuthUser`, `AuthState` | Interfaces | Các kiểu dữ liệu hợp đồng cho xác thực. `AuthUser` có sẵn `id`, `username`, `userName`, `email`, `fullName`, `name`, `roles?: string[]`, `permissions?: string[]`. |
| `authInterceptor` | `HttpInterceptorFn` | ⚠️ **KHÔNG đăng ký bản này trong `shopFlow_fe`**. FE sử dụng bản nâng cao tại [src/app/core/http/auth.interceptor.ts](../src/app/core/http/auth.interceptor.ts) để hỗ trợ bypass public paths, proactive refresh trước 15 giây, retry 1 lần và tự điều hướng về `/user-access?mode=login`. |
| `CurrentUserService`, `PlatformCurrentUser` | Service (`root`) & Interface | Kho signal dùng chung (`user`, `loaded`, `snapshot`, `set()`, `clear()`, `whenReady()`) lưu hồ sơ người dùng đang đăng nhập mà không tự gọi HTTP. |
| `safeTextValidator`, `isSafeText`, `SAFE_TEXT_MESSAGE` | Validator & Helper | Kiểm tra chuỗi an toàn khớp `@SafeText` ở BE (chặn `<`, `>`, emoji, ký tự điều khiển/ẩn; hỗ trợ `multiline = true` cho textarea). |
| `decimalNumberValidator`, `isDecimalNumber`, `DECIMAL_NUMBER_MESSAGE` | Validator & Helper | Kiểm tra chuỗi số thập phân nhập tay (hỗ trợ dấu âm, phân tách `.` hoặc `,`). |
| `reservedCodeValidator` | Validator | Chặn mã trùng đoạn đường dẫn URL đặc biệt (`new`, `.`, `..` + danh sách `extra`). |
| `toDisplayDate`, `toDateValue` (`date.util`) | Pure Date Utils | Chuyển ngày giờ BE (`yyyy-MM-dd` / `yyyy-MM-dd HH:mm:ss`) sang chuỗi hiển thị (`dd/MM/yyyy HH:mm`...) hoặc `Date \| null` cho `<ss-datepicker>` ở chế độ xem. |
| `logger`, `api-response.model`, `number-format.constant`, `string/http-params/form-error/page/rx.util` | Constants & Pure Utils | Tiện ích thuần dùng chung (định dạng chuỗi/số, dựng `HttpParams`, gom lỗi form, chuẩn hóa trang, toán tử RxJS). |

---

## 4. Danh mục `@platform/ui-kit` (`v0.2.179`)

### 4.1. Form Core, Thông điệp Lỗi & Focus Invalid

#### InjectionToken & Hàm xử lý lỗi

- `SS_ERROR_MESSAGES` & `SS_DEFAULT_ERROR_MESSAGES` (đã cung cấp toàn cục tại [app.config.ts](../src/app/app.config.ts#L45-L48)).
- Thứ tự ưu tiên khuôn lỗi: `[errorMessages]` truyền cục bộ trên control → `SS_ERROR_MESSAGES` toàn cục → `SS_DEFAULT_ERROR_MESSAGES` → `SS_FALLBACK_ERROR_MESSAGE` (`"Dữ liệu không hợp lệ"`).
- Các helper export: `resolveErrorTemplate`, `interpolateErrorMessage`, `buildErrorMessage`, `pickActiveErrorKey`.
- Các khóa lỗi mặc định có sẵn trong `SS_DEFAULT_ERROR_MESSAGES`:

| Nhóm | Các error key đã có sẵn khuôn tiếng Việt |
| --- | --- |
| Chung & Chuỗi | `required`, `requiredTrue`, `minlength` (`{requiredLength}`), `maxlength` (`{requiredLength}`), `email`, `pattern`, `whitespace` |
| Số, Tiền & Tỉ lệ | `min` (`{min}`), `max` (`{max}`), `allowZero`, `negative`, `precision` (`{requiredPrecision}`) |
| Ngày & Khoảng ngày | `invalidDate`, `rangeRequired`, `startAfterEnd`, `minDate` (`{minDate}`), `maxDate` (`{maxDate}`), `startBeforeMinDate`, `endBeforeMinDate`, `startAfterMaxDate`, `endAfterMaxDate`, `notFuture`, `startInFuture`, `endInFuture`, `disabledDate`, `startDisabledDate`, `endDisabledDate` |
| Chọn nhiều, Chips & Upload | `minSelected` (`{minSelected}`), `maxSelected` (`{maxSelected}`), `maxItems` (`{maxItems}`), `duplicate`, `maxCount` (`{maxCount}`), `fileType`, `fileSize` (`{maxSize}`) |

#### Chế độ xem chi tiết (`SsViewModeDirective` — chuẩn mục 1.9, từ `0.2.153`)

- **Nguyên tắc**: Màn hình xem chi tiết và hộp thoại xem chi tiết **ưu tiên dùng lại chính các form control `ss-*` ở chế độ xem** (thay cho bảng kẻ ô hoặc `disabled` nền xám).
- **`SsViewModeDirective`** (`selector: '[ssViewMode]'`, ✅ `UiKitModule`):
  - Đặt `ssViewMode` hoặc `[ssViewMode]="isView"` lên `<form>` hoặc khối bao ngoài (kết hợp `<ss-section>`): mọi control `ss-*` con (`ss-input`, `ss-textarea`, `ss-select`, `ss-multiselect`, `ss-chips`, `ss-datepicker`, `ss-input-number`, `ss-currency`, `ss-percent`, `ss-radio`, `ss-checkbox`, `ss-slider`, `ss-upload`, `ss-editor`) tự chuyển sang chế độ chỉ đọc (`.ss-view`).
  - Mỗi control hỗ trợ `@Input() viewMode?: boolean` (thắng vùng chứa); vùng con `[ssViewMode]="false"` cho phép mở sửa cục bộ.
  - Dáng hiển thị theo token `--input-view-bg`, `--input-view-text`, `--input-view-border`, `--input-view-empty`; ô trống hiện `SS_VIEW_EMPTY_TEXT` (`'—'`); tự ẩn dấu `*`, bộ đếm ký tự, icon thao tác, nút xóa và dòng lỗi; `<ss-textarea>` tự giãn vừa nội dung không thanh cuộn.

#### Tự động cuộn & focus lỗi khi submit

- **`SsFormFocusInvalidDirective`** (`selector: 'form[formGroup]'`, ⚠️ import trực tiếp từ `@platform/ui-kit`):
  - Chỉ cần thêm vào `imports` của component là mọi `<form [formGroup]="form">` trong template tự cuộn và focus vào control lỗi đầu tiên khi submit fail.
  - Inputs tùy chọn: `[ssFocusInvalid]="false"` (tắt cho form cụ thể), `[ssFocusInvalidOptions]="{ behavior, block, inline, focusDelayMs }"`.
- **`focusFirstInvalidFormControl(container?, options?)`**, **`revealFormErrors(host, controls, selectInvalidTab?)`**, **`scrollToFirstInvalid(host)`**: Hàm hỗ trợ đánh dấu `touched`, chuyển tab lỗi (nếu có) và focus control lỗi đầu tiên.
- **`withLoadingOverlay(loading, text)`**, **`SsNumberPipe` (`ssNumber`)**, **`SsNoNativeTitleDirective` (`[ssNoNativeTitle]`)**: Tiện ích cốt lõi gắn với component lib (toán tử RxJS bọc `SsLoadingService`, định dạng số và gỡ tooltip `title` trình duyệt mặc định).

#### Nền tảng viết control mới (chỉ dùng bên trong repo lib)

- `SsControlBase<T>` (base inputs chung: `label`, `name`, `required`, `disabled`, `readonly`, `viewMode`, `tooltip`, `tooltipPosition`, `errorMessages`, `placeholder`; outputs: `blur`, `valueChange`).
- `SsFormFieldControl<T>`, `ssControlProviders(component)`, `syncControlView(ngControl, cdr, destroyRef)`, `SsTooltipPosition`.

---

### 4.2. Nhóm Form Controls

| Component (`selector`) | `UiKitModule` | Inputs chính | Outputs | Lưu ý quan trọng |
| --- | --- | --- | --- | --- |
| `SsButtonComponent`<br>`<ss-button>` | ✅ | `type` (`primary\|default\|dashed\|text\|link\|danger\|success\|warning`), `color` (`primary\|neutral\|success\|warning\|danger`), `variant` (`solid\|outline\|dashed\|soft\|ghost\|text\|link`), `shape` (`default\|round\|circle`), `size`, `danger`, `disabled`, `loading`, `loadingText`, `icon`, `iconPos`, `iconOnly`, `ariaLabel`, `split`, `splitIcon`, `linkType`, `block`, `tooltip`, `tooltipPlacement`, `htmlType` (`button\|submit\|reset`), `stopPropagation` | `(onClick)`, `(splitClick)` | Đặt `[stopPropagation]="false"` khi dùng `<ss-button>` làm trigger của `nz-dropdown`/`nz-popover`. |
| `SsInputComponent`<br>`<ss-input>` | ✅ | `label`, `id`, `name`, `placeholder`, `type` (`text\|password\|textarea\|email\|tel\|number`), `required`, `disabled`, `readonly`, `viewMode`, `maxlength`, `minlength`, `pattern`, `trim`, `noWhitespace`, `allowClear`, `prefix`, `prefixIcon`, `suffix`, `suffixIcon`, `size` (`default\|small`), `layout` (`vertical\|horizontal\|inline`), `labelWidth`, `hint`, `helpText`, `showLabel`, `showError`, `showCount`, `countPosition`, `rows`, `tooltip`, `tooltipPosition`, `errorMessages`, `variant`, `requiredState`, `inherited` | `(clear)`, `(blur)`, `(valueChange)`, `(prefixIconClick)`, `(suffixIconClick)` | CVA + Validator. Hỗ trợ `[ssViewMode]` / `[viewMode]`. `type="password"` có sẵn nút con mắt bật/tắt hiện mật khẩu. |
| `SsTextareaComponent`<br>`<ss-textarea>` | ✅ | **Bắt buộc**: `showLabel`, `maxLength`. Tùy chọn: `label`, `name`, `placeholder`, `required`, `disabled`, `readonly`, `viewMode`, `rows`, `minRows`, `maxRows`, `minLength`, `showCount`/`count`, `optional`, `helperText`, `resize` (`SsTextareaResize`), `tooltip`, `tooltipPosition`, `prefixIcon`, `errorMessages` | `(blur)`, `(valueChange)` | CVA + Validator (kế thừa `SsControlBase`). **Bắt buộc truyền `[showLabel]` và `[maxLength]`**. Hỗ trợ tự giãn (`minRows`/`maxRows`) và tự giãn toàn phần không thanh cuộn trong `[ssViewMode]`. |
| `SsInputGroupComponent`<br>`<ss-input-group>` | ✅ | `before`, `after` | — | Bọc control bên trong qua `<ng-content>`. |
| `SsSelectComponent`<br>`<ss-select>` | ✅ | Kế thừa `SsControlBase` + `options: SsSelectOption[]`, `allowClear`, `showSearch`, `loading`, `loadingMore`, `serverSearch`, `optionTemplate` | `(change)`, `(search)`, `(scrollToBottom)`, `(blur)`, `(valueChange)` | CVA + Validator. Hỗ trợ tìm kiếm bỏ dấu tiếng Việt, tải thêm khi cuộn (`scrollToBottom` + `loadingMore`), `[ssViewMode]`. Dùng `[optionTemplate]` thay vì hạ xuống `nz-select`. |
| `SsMultiselectComponent`<br>`<ss-multiselect>` | ✅ | `label`, `placeholder`, `options: SsMultiselectOption[]`, `required`, `disabled`, `viewMode`, `loading`, `errorMessages`, `allowClear`, `showSearch`, `searchPlaceholder`, `showSelectAll`, `selectAllLabel`, `clearLabel`, `maxTagCount`, `dropdownClassName`, `dropdownZIndex` | — (CVA) | CVA + Validator. Hỗ trợ `loading` và `[ssViewMode]`. Phù hợp nguồn dữ liệu vừa/nhỏ; nguồn hàng nghìn dòng dùng `<ss-transfer>`. |
| `SsRadioComponent`<br>`<ss-radio>` | ✅ | `type` (`SsRadioType`: `field\|panel\|choice\|explanatory`), `options: SsRadioOption[]`, `layout` (`vertical\|horizontal`), `size` (`small\|default\|large`), `columns`, `autoFit`, `label`, `name`, `id`, `required`, `disabled`, `readonly`, `viewMode`, `helperText`, `error`, `tooltip`, `errorMessages`, `optionTemplate`, `checked`, `value` | `(change)`, `(blur)`, `(valueChange)` | CVA + Validator. Hỗ trợ `autoFit`, `[ssViewMode]` và phím mũi tên/Space/Enter chuẩn A11y. |
| `SsCheckboxComponent`<br>`<ss-checkbox>` | ✅ | `label`, `title`, `body`, `helpText`, `options: SscheckboxOption[]`, `variant` (`default\|choice`), `direction` (`vertical\|horizontal`), `block`, `required`, `requiredState`, `requiredTrue`, `disabled`, `viewMode`, `indeterminate`, `partlyChecked`, `inherited`, `error`, `errorText`, `showError`, `errorMessages` | — (CVA) | CVA + Validator. Hỗ trợ checkbox đơn (boolean), nhóm (`options`) và `[ssViewMode]`. |
| `SsSwitchComponent`<br>`<ss-switch>` | ✅ | Kế thừa `SsControlBase` + `loading`, `labelOn`, `labelOff`, `size` (`default\|small`), `optional` | `(blur)`, `(valueChange)` | CVA + Validator (`required` kiểm tra `requiredTrue`). |
| `SsDatepickerComponent`<br>`<ss-datepicker>` | ✅ | `label`, `placeholder`, `type` (`date\|week\|month\|quarter\|year`), `range`, `rangePlaceholders`, `format`, `valueFormat` (`date\|iso\|timestamp\|string`), `minDate`, `maxDate`, `notFuture`, `compareWithTime`, `showTime`, `showNow`, `showToday`, `allowClear`, `showIcon`, `timezone`, `disabledDate`, `required`, `disabled`, `readonly`, `viewMode`, `showError`, `reserveErrorSpace`, `errorMessages` | `(valueChange)` | CVA + Validator đầy đủ cho ngày đơn và khoảng ngày (hỗ trợ `autoAdvance` và `[ssViewMode]`). |
| `SsInputNumberComponent`<br>`<ss-input-number>` | ✅ | `mode` (`number\|currency\|percent`), `label`, `placeholder`, `required`, `disabled`, `viewMode`, `allowNegative`, `allowZero`, `min`, `max`, `maxLength`, `step`, `precision`, `currencyPrecision`, `currencyCode`, `vndCurrency`, `currencyOptions`, `enableScroll`, `commitOnInput`, `errorMessages` | — (CVA) | CVA + Validator. Chặn số lẻ cho VND; hỗ trợ `[ssViewMode]`; bật `[commitOnInput]="true"` nếu cần phản ứng ngay từng ký tự gõ. |
| `SsCurrencyComponent`<br>`<ss-currency>` | ✅ | Kế thừa `SsControlBase` + `min`, `max`, `allowNegative`, `allowZero`, `step` | `(change)`, `(blur)`, `(valueChange)` | CVA + Validator chuyên nhập số tiền phân cách hàng nghìn, hỗ trợ `[ssViewMode]`. |
| `SsPercentComponent`<br>`<ss-percent>` | ✅ | Kế thừa `SsControlBase` + `min`, `max`, `allowDecimals`, `decimalPlaces` | `(change)`, `(blur)`, `(valueChange)` | CVA + Validator chuyên nhập phần trăm `0..100`, hỗ trợ `[ssViewMode]`. |
| `SsSliderComponent`<br>`<ss-slider>` | ⚠️ | Kế thừa `SsControlBase` + `min`, `max`, `step`, `marks`, `bands: SsSliderBand[]`, `unit`, `showValue`, `showTooltip` | `(change)`, `(blur)`, `(valueChange)` | CVA + Validator. Hỗ trợ dải đánh giá (`bands`) và `[ssViewMode]`. |
| `SsRateComponent`<br>`<ss-rate>` | ⚠️ | Kế thừa `SsControlBase` + `count` (mặc định `5`), `labels?: string[]`, `allowClear`, `size` (`default\|small`) | `(blur)`, `(valueChange)` | CVA + Validator giá trị `number \| null`, tự đăng ký icon `StarFill`, hỗ trợ điều hướng bàn phím roving tabindex. |
| `SsChipsComponent`<br>`<ss-chips>` | ✅ | `label`, `placeholder`, `required`, `disabled`, `viewMode`, `maxLength`, `separator`, `chipIcon`, `helperText`, `chipPattern` (`string\|RegExp`), `errorMessages` | `(remove)` | CVA + Validator mảng `string[]`. **Dùng `chipPattern` thay `pattern` (đã deprecated từ `0.2.159`)**; hỗ trợ `[ssViewMode]`. |
| `SsUploadComponent`<br>`<ss-upload>` | ✅ | Kế thừa `SsControlBase` + `trigger` (`zone\|button\|icon\|none`), `triggerSize`, `multiple`, `accept`, `maxSize`, `maxCount`, `action`, `autoUpload`, `existingFiles`, `showPreview`, `previewingKey`, `showDownload`, `showRemove`, `showProgress`, `showErrorFile`, `messages`, `uploadHandler` | `(uploadComplete)`, `(uploadingChange)`, `(existingPreview)`, `(existingRestore)`, `(cancel)`, `(filesChange)`, `(remove)`, `(download)`, `(error)` | CVA + Validator (`SsUploadFile[]`). Hỗ trợ chế độ xem `[ssViewMode]` và xem trước ảnh/PDF tích hợp `SsFilePreviewService`. |
| `SsProgressBarComponent`<br>`<ss-progress-bar>` | ✅ | `label`, `infoText`, `percent`, `status` (`normal\|error`), `errorMessage` | — | Hiển thị tiến trình có nhãn và thông tin phụ. |
| `SsTransferComponent`<br>`<ss-transfer>` | ⚠️ | `selected`, `searchResults`, `searching`, `hasMore`, `totalFound`, `readonly`, `label`, `sourceTitle`, `targetTitle`, `searchPlaceholder`, `emptySelectedText`, `emptyResultText`, `hintText`, `searchOnInit` | `(selectedChange)`, `(search)`, `(loadMore)`, `(add)`, `(remove)` | "Dumb component": không tự gọi API, chỉ phát `(search)` khi nhấn kính lúp/Enter và `(loadMore)` để lấy trang tiếp theo. |
| `SsTransferTreeComponent`<br>`<ss-transfer-tree>` | ⚠️ | `nodes`, `checkedKeys`, `columns`, `bodyHeight`, `fill`, `labelTemplate`, `labelTooltip`, `pageSize`, `pageSizeOptions`, `showIndex`, `showNodeIcon`, `sourceConfig`, `targetConfig`, `includeAncestors`, `readonly`, `loading`, `hasError`, `label`, `sourceTitle`, `targetTitle`, `searchPlaceholder`, `targetSearchPlaceholder`, `searchMaxLength`, `emptySourceText`, `emptyTargetText`, `selectAllText`, `clearAllText` | `(checkedKeysChange)`, `(retry)`, `(add)`, `(remove)`, `(sourceQueryChange)`, `(targetQueryChange)`, `(sourceNodeExpand)`, `(targetNodeExpand)` | Hai bảng `ss-tree-table` song song. Lưu ý phân biệt `[includeAncestors]="true"` (phân quyền menu) vs `false` (chọn nhánh độc lập). |

---

### 4.3. Nhóm Data Display & Tables

| Component / Directive | `UiKitModule` | Inputs chính | Outputs | Lưu ý quan trọng |
| --- | --- | --- | --- | --- |
| `SsDataTableComponent`<br>`<ss-data-table>` | ✅ | `columns: SsDtColumn<T>[]`, `data: T[]`, `settings: SsDtConfig<T>`, `fill: boolean`, `hasError: boolean`, `summaryRow: Partial<T> \| null` | `(queryChange)`, `(pageChange)`, `(searchChange)`, `(sortChange)`, `(filterChange)`, `(selectionChange)`, `(selectionAction)`, `(rowClick)`, `(primaryClick)`, `(actionClick)`, `(valueChange)`, `(cardMenuClick)`, `(error)`, `(retry)` | Hỗ trợ `settings.dataSource`, `settings.loaded`, `quickFilters` tự đo độ rộng, `summaryRow`, khung lỗi cho bảng `[data]` (`hasError` + `(retry)`), thanh cuộn dọc `overflow-y: auto` đồng bộ `--ss-dt-scrollbar-w`. Dùng kèm **`toPageRequest(q)`**, **`toSortParams(q)`**, **`fromSpringPage(page)`**. |
| `SsTreeTableComponent`<br>`<ss-tree-table>` | ✅ | `nodes`, `data`, `columns: SsTreeTableColumn<T>[]`, `config: SsTreeTableConfig<T>`, `loading`, `loaded`, `total`, `pageIndex`, `pageSize`, `selectionMode`, `expandedKeys`, `checkedKeys`, `activeKey`, `hasError`, `fill`, `labelFilter`, `labelSort` | `(nodeClick)`, `(nodeDblClick)`, `(contextMenuClick)`, `(nodeExpand)`, `(expandedChange)`, `(checkedChange)`, `(activeChange)`, `(actionClick)`, `(pageChange)`, `(searchChange)`, `(sortChange)`, `(filterChange)`, `(queryChange)`, `(toolbarAction)`, `(selectionAction)`, `(visibleColumnsChange)`, `(currentPageDataChange)`, `(retry)` | Hỗ trợ dữ liệu dạng cây hoặc phẳng có `parentKey`, lazy expand, `config.searchCompanionTemplate`, column resize, `DEFAULT_TREE_TABLE_CONFIG`. |
| `SsCardComponent`<br>`<ss-card>` | ✅ | `title`, `description`, `icon`, `iconColor`, `infoTooltip`, `bordered`, `statusLabel`, `statusType`, `fill`, `tabs`, `activeTab`, `actions`, `footerAlign` (`left\|center\|right`), `menu` | `(activeTabChange)`, `(actionClick)`, `(menuClick)` | Hỗ trợ chiếu góc trái footer bằng **`SsCardFooterStartDirective`** (`[cardFooterStart]`, ⚠️ import trực tiếp). `SsCardTab` không còn `badgeCount`. |
| `SsSectionComponent`<br>`<ss-section>` | ✅ | `title`, `description`, `descriptionTone` (`default\|error`), `count?: number \| null`, `level` (`1\|2`), `divider` | — (slots: `[ssSectionActions]`, `[ssSectionDescription]`, default body) | Khối tiêu đề + mô tả + nút hành động + nội dung đặt trong thân `ss-card` hoặc `ss-dialog`; không đặt trong container có `gap` riêng để tránh nhân đôi khe dọc. |
| `SsListViewComponent`<br>`<ss-listview>` | ⚠️ | `items: SsListViewItem<T>[]`, `direction` (`horizontal\|vertical`), `columns` (`number \| { xs, sm, md, lg, xl }`), `gap`, `padding`, `divided`, `bordered`, `hoverable`, `loading`, `loaded`, `emptyText`, `itemTemplate`, `title`, `description`, `showCard`, `scrollY`, `fill`, `loadMode` (`all\|more\|scroll`), `pageSize`, `hasMore`, `loadMoreLabel` | `(itemClick)`, `(actionClick)`, `(loadMore)` | Rất phù hợp cho danh sách sản phẩm (`storefront`), đơn hàng (`orders`) dạng thẻ lưới responsive kèm skeleton loading và infinite scroll. |
| `SsStatComponent`<br>`<ss-stat>` | ⚠️ | `label`, `value`, `suffix`, `hint`, `tone` (`default\|primary\|success\|info\|warning\|error`), `icon` | — | Thẻ KPI gọn cho đầu trang thống kê (`analytics`, `seller`, `admin`). |
| `SsDescriptionsComponent`<br>`<ss-descriptions>` | ✅ | `title`, `column`, `items: SsDescriptionItem[]`, `layout` (`bordered\|vertical`), `emptyText` (mặc định `'—'`), `headerTemplate`, `headerExtra` | — (slots: `[ssDescriptionsHeader]`, `[ssDescriptionsHeaderExtra]`) | `bordered` là bảng `nz-descriptions` có viền; `vertical` là lưới nhãn trên giá trị không viền (hỗ trợ `sub`, `span: 'full'`, `template`). Với dialog/trang chi tiết tương đồng form nhập liệu, ưu tiên `<ss-section>` + `[ssViewMode]`. |
| `SsFileIconComponent`<br>`<ss-file-icon>` | ⚠️ | `fileName: string \| null \| undefined` | — | Icon SVG nội bộ theo đuôi tệp (PDF, Word, Excel, CSV, PPT, ảnh, MSG, TXT, ZIP), màu theo `--file-icon-*`. |
| `SsFilePreviewService` | ⚡ (`root`) | `open({ url, fileName, contentType? }): SsDialogRef<void>` | — | Mở hộp xem trước ảnh/PDF cỡ `lg`, tự `fetch` blob đúng MIME để tránh bị chặn khung xem; đi kèm `ssFilePreviewKind` & `SS_PREVIEWABLE_EXTENSIONS`. |
| `SsQrCodeComponent`<br>`<ss-qr-code>` | ⚠️ | `value`, `size`, `bordered`, `status` (`active\|expired\|loading\|scanned`), `expiredText`, `level` (`L\|M\|Q\|H`) | `(refresh)` | Vẽ mã QR tại client (`exportAs="ssQrCode"`), hỗ trợ `toDataUrl()` và `download(fileName)`. |
| `SsResourceTimelineComponent`<br>`<ss-resource-timeline>` | ⚠️ | `resources`, `events`, `rangeStart`, `dayCount`, `statusMap`, `laneMode` (`day\|overlap`), `loading`, `loaded`, `hasError`, `fill`, `showPagination`, `total`, `pageIndex`, `pageSize` | `(eventClick)`, `(resourceClick)`, `(pageChange)`, `(retry)`, `(reload)` | Lịch tài nguyên dạng CSS grid không phụ thuộc thư viện ngoài, hỗ trợ phân trang server-side và `linkFillChain`. |
| `SsTagComponent`<br>`<ss-tag>` | ✅ | `color`, `status` (`success\|warning\|error\|info\|default`), `closable`, `clickable` | `(close)` | Đặt `[clickable]="true"` khi dùng làm tag/chip bấm được (bắt sự kiện `(click)` chuẩn). |
| `SsBadgeComponent`<br>`<ss-badge>` | ✅ | `count`, `dot`, `overflowCount`, `status` (`success\|warning\|error\|info\|default`), `statusText`, `standalone` | — | Hỗ trợ bọc nội dung qua `<ng-content>` hoặc đứng độc lập với `[standalone]="true"`. |

#### Ví dụ chuẩn nối `<ss-data-table>` với `CrudBaseService`

```ts
import { Component, inject } from '@angular/core';
import { map } from 'rxjs';
import {
  SsDataTableComponent,
  fromSpringPage,
  toPageRequest,
  toSortParams,
  type SsDtColumn,
  type SsDtConfig,
} from '@platform/ui-kit';

// Trong component:
readonly columns: SsDtColumn<ProductResponse>[] = [
  { key: 'code', header: 'Mã SP', field: 'code', width: '140px', sortable: true },
  { key: 'name', header: 'Tên sản phẩm', field: 'name', sortable: true },
  {
    key: 'status',
    header: 'Trạng thái',
    field: 'status',
    type: 'status',
    options: [
      { label: 'Đang bán', value: 'ACTIVE', color: 'var(--color-success)' },
      { label: 'Ngừng bán', value: 'INACTIVE', color: 'var(--color-text-tertiary)' },
    ],
  },
];

readonly tableSettings: SsDtConfig<ProductResponse> = {
  title: 'Danh sách sản phẩm',
  rowKey: 'id',
  searchable: true,
  serverSide: true,
  dataSource: (query) =>
    this.productService
      .search({ ...toPageRequest(query), sorts: toSortParams(query) })
      .pipe(map((res) => fromSpringPage(res.data))),
};
```

> **Helper bố cục chiều cao (`linkFillChain`)**: Các component hỗ trợ `[fill]="true"` (`ss-data-table`, `ss-tree-table`, `ss-card`, `ss-listview`, `ss-tabs`, `ss-transfer-tree`) tự gọi `linkFillChain` để nối chuỗi chiều cao từ vùng cuộn `.app-content`. Lưu ý không bọc phần tử `[fill]="true"` trực tiếp trong container `display: grid` hoặc `flex-direction: row` vì `linkFillChain` sẽ tự ngắt chuỗi để bảo vệ bố cục.

---

### 4.4. Nhóm Navigation

| Thành phần | `UiKitModule` | API chính |
| --- | --- | --- |
| `SsTabsComponent` (`<ss-tabs>`) + `SsTabComponent` (`<ss-tab>`) | ✅ | `<ss-tabs>`: `[selectedIndex]`, `(selectedIndexChange)`, `[vertical]`, `[lazy]`, `[fill]`.<br>`<ss-tab>`: `label`, `[disabled]`, `[badgeCount]`. |
| `SsBreadcrumbComponent` (`<ss-breadcrumb>`) | ✅ | `items: SsBreadcrumbItem[]` (`{ label, path? }`), `rootIcon`, `separatorIcon`, `lastIsPlain`, `maxItems`, `compact`. |
| `SsBreadcrumbService` | ⚡ (`root`) | Signal `override: Signal<SsBreadcrumbOverride \| null>`; methods `setLast(label)`, `setTail(items)`, `setAll(items)`, `reset()`. |

---

### 4.5. Nhóm Overlay, Dialog, Popup & Sidebar

| Thành phần | `UiKitModule` | API & Mục đích sử dụng |
| --- | --- | --- |
| `SsDialogService` + `SsDialogRef<R>` + `SS_DIALOG_DATA` + `SsDialogConfig<D>` | ⚡ (`root`) | **Chuẩn khuyến nghị cho mọi modal form/chi tiết**:<br>`dialogService.open<D, R>(Component, { title, width, height, size, fixedSize, data, buttons, mask, maskClosable, closable, dialogClass, autoFocus, confirmOnEnter, beforeClose })`, `closeAll()`.<br>`SsDialogRef`: `close()`, `requestClose()`, `setFooterStart()`, `updateButton()`, `beforeClose`. Tự đóng khi Router chuyển đường dẫn (`NavigationStart`). |
| `SsFormDialogBase<R, S>` | Abstract base | Lớp nền cho component form mở qua `SsDialogService`. Tích hợp sẵn `SsDialogRef`, `SsLoadingService`, `SsToastService`, chống bấm đúp (`saving`) và tự focus control lỗi đầu tiên. Lớp con cài đặt `protected override save()`, tùy chọn override `validate()`, `loadingText()`, `successMessage()`, `errorMessage(err)`, `result(res)`. |
| `SsDialogComponent`<br>`<ss-dialog>` | ✅ | Dialog dạng template khai báo trực tiếp: `[(visible)]`, `title`, `width`, `height`, `maskClosable`, `closable`, `loading`, `centered`, `content`, `footer`, `stepsContent`, `stepConfig`, `buttons: SsDialogPopupButton[]`, `(onButtonClick)`, slot `[dialog-footer]`. |
| `SsPopupComponent`<br>`<ss-popup>` | ✅ | Popup trạng thái: `[(visible)]`, `type` (`default\|info\|success\|warning\|error\|confirm`), `title`, `statusImage`, `statusIconColor`, `width`, `height`, `mask`, `maskClosable`, `closable`, `loading`, `centered`, `stepsContent`, `stepConfig`, `buttons: SsPopupButton[]`, `(onButtonClick)`, slot `[popup-footer]`. |
| `SsSidebarComponent` (`<ss-sidebar>`) + `SsSidebarService` | ⚠️ Comp / ⚡ Service | Ngăn trượt `placement: 'left' \| 'right'`, `width`, `header`, `content`, `footer` (mảng nút hoặc `TemplateRef`), `mask`, `closeOn: ('icon' \| 'mask' \| 'esc')[]`, `[(visible)]`, `(closed)`, `(buttonClick)`. Hỗ trợ điều khiển theo `sidebarId` qua `SsSidebarService` (`open`, `close`, `patch`, `reset`, `watch`, `snapshot`). |

#### Ví dụ chuẩn — Mở Form Dialog với `SsDialogService` + `SsFormDialogBase`

```ts
// Mở dialog từ page:
this.dialogService
  .open<RoleDialogData, RoleResponse>(RoleFormDialogComponent, {
    title: 'Tạo vai trò mới',
    width: 640,
    data: { mode: 'create' },
    buttons: [
      { label: 'Hủy', action: 'cancel', color: 'neutral', variant: 'outline' },
      { label: 'Lưu', action: 'confirm', color: 'primary', variant: 'solid' },
    ],
  })
  .afterClosed()
  .pipe(takeUntilDestroyed(this.destroyRef))
  .subscribe((created) => {
    if (created) this.table.reload();
  });
```

---

### 4.6. Nhóm Feedback

| Thành phần | `UiKitModule` | API & Mục đích |
| --- | --- | --- |
| `SsToastService` | ⚡ (`root`) | `show({ severity: 'success' \| 'info' \| 'warning' \| 'error', summary: string, detail: string, life?: number })`, `remove(id)`, `toasts` signal. Tự gắn overlay container, không cần đặt thẻ trong template. |
| `SsConfirmService` | ⚡ (`root`) | `confirm(title: string, content?: string, options?: SsConfirmOptions): Promise<boolean>`. `options.type`: `'info' \| 'success' \| 'warning' \| 'danger' \| 'question'`, `okText`, `cancelText`, `image`, `width`, `height`. |
| `SsLoadingService` | ⚡ (`root`) | `show(tip?: string)`, `hide()`, `reset()`. Phủ CDK Overlay toàn màn hình (trên cả dialog/drawer), có bộ đếm tham chiếu khi gọi lồng nhau. |
| `SsAlertComponent`<br>`<ss-alert>` | ✅ | `type` (`success\|info\|warning\|error`), `message`, `description` (`string \| TemplateRef`), `showIcon`, `closable`, `banner`, `(close)`. |
| `SsSpinComponent`<br>`<ss-spin>` | ✅ | `spinning`, `tip`, `size` (`small\|default\|large`), `delay`, `center` (`viewport` mặc định \| `content`). |
| `SsLoadingOverlayComponent`<br>`<ss-loading-overlay>` | ✅ | Thành phần overlay nội bộ cho `SsLoadingService` (`tip`). |
| `SsTooltipComponent`<br>`<ss-tooltip>` | ✅ | `title`, `placement` (`top\|right\|bottom\|left\|generic`), `trigger` (`hover\|click\|focus`), `color`, `icon`, `triggerIcon` (`none\|help\|info`). |
| `SsTooltipDirective`<br>`[ssTooltip]` | ⚠️ | Gắn tooltip trực tiếp lên bất kỳ phần tử nào thay cho `nz-tooltip`: `[ssTooltip]="'...'"`, `ssTooltipPlacement`, `ssTooltipTrigger`, `ssTooltipDelay`, `ssTooltipOverlayClass`, `ssTooltipColor`. |

---

### 4.7. Thành phần Nghiệp vụ Dùng chung (`mb/ss-org-unit-picker`, `mb/ss-mo-sign`)

Dù nằm trong thư mục `mb/`, lib đã cung cấp bộ **bí danh trung tính** (`SsTreePickerNode`, `SsTreePickerQuery`, `SsTreePickerDataSource`, `SsTreePickerLabels`) để tái sử dụng cho mọi cây danh mục lớn (ví dụ cây danh mục sản phẩm nhiều cấp của ShopFlow):

- **`SsOrgUnitPickerService`** (⚡ `root`): `open(options?: SsOrgUnitPickerOptions): Observable<SsOrgUnitNode | undefined>`.
- **`SsOrgUnitPickerComponent`** (`<ss-org-unit-picker>`, ⚠️ import trực tiếp): `selectedCode`, `excludeCode`, `showUnitType`, `showLevel`, `labels: SsTreePickerLabels`, `dataSource: SsTreePickerDataSource`, `searchSize`, `(selectedChange)`.
- **`SS_ORG_UNIT_DATA_SOURCE`**: Token tùy chọn hoặc truyền thẳng qua `[dataSource]` / `options.dataSource` (`loadRoots`, `loadChildren`, `search`).
- **`SsMoSignService`** (⚡ `root`): `open<R = SsMoSignResult>(options: SsMoSignDialogOptions<R>): Observable<R | undefined>` — hộp thoại Trình ký MO dùng chung (mặc định `maskClosable: false`, `confirmOnEnter: false`).

---

### 4.8. Trình soạn thảo giàu định dạng (`@platform/ui-kit/editor`)

- **`SsEditorComponent`** (`<ss-editor>`) + **`SsEditorHeaderDirective`** (`[editorHeader]`):
  - Kế thừa `SsControlBase<string | null>`, giá trị là chuỗi HTML.
  - Inputs: `tokens: SsEditorToken[]` (chèn chip `{key}` vào con trỏ), `tokensLabel`, `toolbar` (`basic\|full`), `toolbarTitle`, `variant` (`plain\|paper`), `paperWidth`, `minHeight`, `maxLength`, `showCount`; Output: `(change)`.
- **🔒 Trạng thái tại `shopFlow_fe`**: Chưa thể import ngay vì `shopFlow_fe/package.json` chưa cài optional peer dependencies `quill` (`^2.0.0`) và `ngx-quill` (`^27.0.0`). Khi có màn hình cần soạn mô tả HTML/email (vd `seller` mô tả sản phẩm hoặc `admin` mẫu thông báo), phải hỏi duyệt cài hai package này rồi cập nhật trạng thái tại bảng Mục 2 và Changelog.

---

## 5. Danh mục Design Tokens & Breakpoints (`design-tokens.css`)

Nguồn: [design-tokens.css](../node_modules/@platform/ui-kit/styles/design-tokens.css) (nạp toàn cục trước [src/styles.css](../src/styles.css)).

### 5.1. Nhóm Token cốt lõi dùng phổ biến trong Feature

| Nhóm | Các biến CSS chuẩn |
| --- | --- |
| Thương hiệu (Seed) | `--color-primary`, `--color-primary-hover`, `--color-primary-active`, `--color-primary-bg`, `--color-primary-bg-hover`, `--color-primary-border`, `--color-on-primary` |
| Trạng thái | `--color-success` (`-hover`, `-active`, `-bg`, `-border`), `--color-warning` (`-hover`, `-active`, `-bg`, `-border`), `--color-error` (`-hover`, `-active`, `-bg`, `-border`), `--color-info` (`-bg`, `-border`) |
| Văn bản & Liên kết | `--color-text`, `--color-text-secondary`, `--color-text-tertiary`, `--color-text-disabled`, `--color-text-placeholder`, `--color-text-heading`, `--color-text-description`, `--color-link`, `--color-link-hover` |
| Nền, Viền & Fill | `--color-bg`, `--color-bg-container`, `--color-bg-layout`, `--color-bg-mask`, `--color-bg-disabled`, `--color-border`, `--color-border-secondary`, `--color-fill`, `--color-fill-secondary`, `--color-fill-tertiary`, `--color-fill-quaternary` |
| Thang kích thước co giãn (`1280px → 1920px`) | `--space-xs` (`4px`), `--space-sm` (`6–8px`), `--space-md` (`12–16px`), `--space-lg` (`18–24px`), `--space-xl` (`24–32px`), `--control-height` (`30–36px`) |
| Typography, Bo góc & Đổ bóng | `--font-family-base` (`Inter, ...`), `--font-size-sm` (`11–12px`), `--font-size-base` (`12–14px`), `--font-size-lg` (`14–16px`), `--font-weight-semibold` (`600`), `--line-height-body-md` (`1.5`), `--line-height-body-lg` (`1.5715`), `--radius-sm` (`4px`), `--radius-base` (`6px`), `--radius-lg` (`8px`), `--shadow-1`, `--shadow-2` |
| Chế độ gọn (Compact Density) | Đặt `data-density="compact"` trên `<html>` để tự thu gọn `--space-*`, `--control-height`, `--btn-height*`, `--table-row-height` trên màn hình thấp (vd laptop `768px`) mà giữ nguyên cỡ chữ. |
| Token tùy chỉnh component hay dùng | `--input-view-bg`, `--input-view-text`, `--input-view-border`, `--input-view-empty`, `--control-font-size`, `--desc-label-font-size`, `--desc-label-font-weight`, `--desc-label-color`, `--ss-section-gap`, `--ss-section-body-gap`, `--dialog-footer-align` (`center` \| `flex-end`), `--dialog-fixed-width`, `--dialog-fixed-height`, `--dialog-lg-width`, `--dialog-lg-height`, `--table-cell-max-lines` (`4`), `--table-header-max-lines` (`2`), `--card-bg`, `--card-radius`, `--card-shadow`, `--table-row-height`, `--table-toolbar-control-height`, `--file-icon-*`, `--rate-*` |
| Token ánh xạ cấp App (`src/styles.css`) | `--app-background`, `--app-surface`, `--app-border`, `--app-text`, `--app-text-muted`, `--app-brand`, `--app-brand-accent`, `--sider-width`, `--app-content-padding` |

### 5.2. 5 Mốc Breakpoint chuẩn duy nhất

| Token tài liệu | Giá trị | Cú pháp `@media` bắt buộc |
| --- | --- | --- |
| `--bp-phone` | `575.98px` | `@media (max-width: 575.98px)` |
| `--bp-tablet` | `767.98px` | `@media (max-width: 767.98px)` |
| `--bp-tablet-landscape` | `991.98px` | `@media (max-width: 991.98px)` |
| `--bp-laptop` | `1199.98px` | `@media (max-width: 1199.98px)` |
| `--bp-desktop-wide` | `1600px` | `@media (min-width: 1600px)` |

---

## 6. Quy trình Yêu cầu Bổ sung Lib & Cập nhật Tài liệu

### 6.1. Khi nào cần tạo Yêu cầu Bổ sung Lib?

- Cần một UI component hoàn toàn mới chưa có trong bảng Mục 2 (ví dụ: `ss-carousel` ảnh sản phẩm, `ss-steps` tiến trình đơn hàng, `ss-empty` trạng thái trống độc lập, `ss-popconfirm` xác nhận gọn cạnh nút...).
- Component `ss-*` hiện có thiếu `@Input()` / `@Output()` / `variant` / `slot` cần thiết cho nghiệp vụ.
- Cần thêm Design Token hoặc biến thể màu/kích thước mới mà `design-tokens.css` chưa cung cấp.
- Cần thêm năng lực dùng chung vào `@platform/shared` (ví dụ helper phân quyền `hasPermission`, directive ẩn/hiện theo quyền...).

### 6.2. Mẫu phiếu Yêu cầu Bổ sung Lib (Lib Change Request Template)

Sao chép mẫu sau khi hỏi Tech Lead / chủ dự án hoặc tạo issue/PR cho repo `mfe-platform-libs-no-keycloak`:

```markdown
### [LIB-REQ] <Tên ngắn gọn thành phần / tính năng cần bổ sung>

- **Thư viện đích**: `@platform/ui-kit` | `@platform/shared` | `design-tokens.css`
- **Loại yêu cầu**: Component mới | Mở rộng Input/Output/Variant | Service/Directive mới | Design Token mới
- **Feature sử dụng trong ShopFlow FE**: `<tên feature / đường dẫn màn hình>`
- **Đã tra cứu trong `PLATFORM_LIB_CATALOG.md`**: `<liệt kê các thành phần gần nhất đã kiểm tra và lý do chưa đáp ứng>`
- **Đề xuất thiết kế API**:
  - Selector / Class: `<ss-...>` / `<Ss...Component>`
  - Inputs: `...`
  - Outputs: `...`
  - CVA / Validator (nếu là form control): Có / Không (kế thừa `SsControlBase`)
  - Design Tokens cần thêm (nếu có): `--...`
- **Tác động đồng bộ phía FE**:
  - [ ] Có cần re-export vào `src/app/shared/ui-kit.module.ts`?
  - [ ] Có phát sinh peer dependency mới trong `package.json`?
  - [ ] Cập nhật `docs/PLATFORM_LIB_CATALOG.md` (Mục 2, Mục 3/4/5 và Mục 7 Changelog)
```

### 6.3. Danh sách Thành phần đã có trong Lib nhưng chưa re-export vào `UiKitModule`

Theo kiểm toán thực tế từ [src/app/shared/ui-kit.module.ts](../src/app/shared/ui-kit.module.ts) so với `@platform/ui-kit@0.2.179`, `SsSectionComponent` và `SsViewModeDirective` đã được bổ sung vào `UiKitModule`; các thành phần sau **đã sẵn sàng dùng** bằng cách import trực tiếp từ `@platform/ui-kit` (và có thể cân nhắc bổ sung vào `UiKitModule` trong đợt đồng bộ tiếp theo):

- **Components**: `SsStatComponent`, `SsListViewComponent`, `SsSliderComponent`, `SsRateComponent`, `SsSidebarComponent`, `SsTransferComponent`, `SsTransferTreeComponent`, `SsFileIconComponent`, `SsQrCodeComponent`, `SsResourceTimelineComponent`, `SsOrgUnitPickerComponent`
- **Directives & Pipes**: `SsFormFocusInvalidDirective`, `SsTooltipDirective`, `SsCardFooterStartDirective`, `SsNoNativeTitleDirective`, `SsNumberPipe`

### 6.4. Checklist Bắt buộc khi Hoàn tất một Đợt Bổ sung Lib

1. Cài đặt tại repo `../../Code/mfe-platform-libs-no-keycloak`, export qua `public-api.ts` (và tuân thủ `SsControlBase` / `design-tokens.css` nếu là form/UI component).
2. Build gói lib (`ng build shared` hoặc `ng build ui-kit`) và xác nhận artifact mới nằm trong `dist/platform/*`.
3. Kiểm tra symlink `node_modules/@platform/*` trong `shopFlow_fe`; cập nhật `src/app/shared/ui-kit.module.ts` nếu cần re-export chung.
4. **Cập nhật ngay tài liệu này (`docs/PLATFORM_LIB_CATALOG.md`)**:
   - Cập nhật phiên bản ở **Mục 1** (nếu bump version).
   - Thêm dòng vào **Mục 2 — Bảng Tra cứu Nhanh**.
   - Bổ sung chi tiết API (Selector, Inputs, Outputs, Lưu ý, Ví dụ nếu cần) vào **Mục 3 / 4 / 5**.
   - Cập nhật **Mục 6.3** (nếu đã đưa vào `UiKitModule`).
   - Ghi nhận 1 dòng mới vào **Mục 7 — Lịch sử Cập nhật**.
5. Chạy `npm run build` trong `shopFlow_fe` để xác nhận toàn bộ kiểu dữ liệu và template khớp hoàn toàn.

---

## 7. Lịch sử Cập nhật Tài liệu Lib (Changelog)

> Mọi lần bổ sung, sửa đổi hoặc loại bỏ API trên `@platform/ui-kit` và `@platform/shared` **phải được ghi nhận một dòng mới tại bảng này**.

| Ngày | Phiên bản tài liệu | Phiên bản Lib đồng bộ | Nội dung thay đổi | Người thực hiện |
| --- | --- | --- | --- | --- |
| 2026-12-11 | `1.0.0` | `@platform/ui-kit@0.2.86`<br>`@platform/shared@0.1.0` | Khởi tạo tài liệu danh mục đầy đủ cho toàn bộ thành phần, directive, service, thông điệp lỗi mặc định, design tokens, 5 mốc breakpoint, bảng trạng thái `UiKitModule` và quy trình/mẫu phiếu yêu cầu bổ sung lib. | Team FE / Antigravity |
| 2026-12-11 | `1.1.0` | `@platform/ui-kit@0.2.179`<br>`@platform/shared@0.1.0` | Đồng bộ bản build `0.2.179` của `@platform/ui-kit` và `@platform/shared`: bổ sung `SsSectionComponent` (`<ss-section>`), `SsViewModeDirective` (`[ssViewMode]`), `SsDescriptionsComponent` (`layout="vertical"`), `SsRateComponent`, `SsFileIconComponent`, `SsFilePreviewService`, `SsQrCodeComponent`, `SsResourceTimelineComponent`, `SsMoSignService`, `SsNumberPipe`, `SsNoNativeTitleDirective`, token `--input-view-*` / `--ss-section-*`, `toDisplayDate`/`toDateValue` và các validator/util mới của `@platform/shared`, và re-export `SsSectionComponent` + `SsViewModeDirective` vào `UiKitModule`. | Team FE / Antigravity |
