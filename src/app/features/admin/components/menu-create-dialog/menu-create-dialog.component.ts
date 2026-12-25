import { CommonModule } from '@angular/common';
import { Component, DestroyRef, ElementRef, OnInit, inject } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import {
  AbstractControl,
  FormControl,
  FormGroup,
  ReactiveFormsModule,
  ValidationErrors,
  ValidatorFn,
  Validators,
} from '@angular/forms';
import { NzIconModule } from 'ng-zorro-antd/icon';
import {
  Observable,
  Subject,
  catchError,
  debounceTime,
  distinctUntilChanged,
  finalize,
  of,
  switchMap,
  tap,
} from 'rxjs';
import { SAFE_TEXT_MESSAGE, reservedCodeValidator, safeTextValidator } from '@platform/shared';
import {
  SsDialogRef,
  SsFormDialogBase,
  SsFormFocusInvalidDirective,
  SsInputComponent,
  SsInputNumberComponent,
  SsLoadingService,
  SsSectionComponent,
  SsSelectComponent,
  SsToastService,
  SS_DIALOG_DATA,
  focusFirstInvalidFormControl,
  type SsSelectOption,
} from '@platform/ui-kit';
import {
  MENU_ICON_OPTIONS,
  isRegisteredMenuIcon,
  type MenuIconOption,
} from '@core/constants/menu-icons.constant';
import type { ApiError } from '@core/models/api-error.model';
import type { ApiResponse } from '@core/models/api-response.interface';
import type { MenuCreateDialogData } from '../../models/menu-create-dialog-data.model';
import type { MenuChildCreateRequest } from '../../models/menu-child-create-request.model';
import type { MenuCreateRequest } from '../../models/menu-create-request.model';
import type { MenuResponse } from '../../models/menu-response.model';
import { MenuAdminService } from '../../services/menu-admin.service';

const MENU_ERROR_CODES = {
  CODE_ALREADY_EXISTS: 'MN-002',
  PARENT_NOT_FOUND: 'MN-003',
  HIERARCHY_CYCLE: 'MN-004',
  DEPTH_EXCEEDED: 'MN-005',
} as const;

const MAX_SORT_ORDER = 2147483647;
const PARENT_MENU_PAGE_SIZE = 20;

type MenuFormField = 'code' | 'parentCode' | 'menuName' | 'routePath' | 'icon' | 'sortOrder';

interface ParentMenuOption extends SsSelectOption {
  value: string;
  label: string;
  menuName: string;
  icon: string | null;
}

// Chặn khoảng trắng nội bộ và ký tự phân tách URL (/ \ ? #) vì `code` là khóa định danh menu dùng trong path API.
const menuCodeFormatValidator: ValidatorFn = (
  control: AbstractControl,
): ValidationErrors | null => {
  if (typeof control.value !== 'string') {
    return null;
  }

  const trimmed = control.value.trim();
  if (!trimmed) {
    return null;
  }

  if (/\s/.test(trimmed)) {
    return { whitespace: true };
  }

  if (/[/\\?#]/.test(trimmed)) {
    return { invalidCodeChars: true };
  }

  return null;
};

// Chặn chọn chính mã menu đang tạo làm menu cha để tránh vòng lặp trực tiếp trước khi gửi BE.
const notSelfParentValidator: ValidatorFn = (
  control: AbstractControl,
): ValidationErrors | null => {
  if (typeof control.value !== 'string') {
    return null;
  }

  const parentCode = control.value.trim();
  const code = control.parent?.get('code')?.value;
  if (!parentCode || typeof code !== 'string') {
    return null;
  }

  return parentCode === code.trim() ? { selfParent: true } : null;
};

// Đảm bảo thứ tự hiển thị là số nguyên không âm khớp kiểu Integer và @Min(0) của backend.
const integerSortOrderValidator: ValidatorFn = (
  control: AbstractControl,
): ValidationErrors | null => {
  const value = control.value;
  if (value === null || value === undefined || value === '') {
    return null;
  }

  return typeof value === 'number' && Number.isInteger(value) ? null : { integer: true };
};

@Component({
  selector: 'app-menu-create-dialog',
  standalone: true,
  imports: [
    CommonModule,
    ReactiveFormsModule,
    NzIconModule,
    SsFormFocusInvalidDirective,
    SsSectionComponent,
    SsInputComponent,
    SsInputNumberComponent,
    SsSelectComponent,
  ],
  templateUrl: './menu-create-dialog.component.html',
  styleUrl: './menu-create-dialog.component.css',
})
export class MenuCreateDialogComponent
  extends SsFormDialogBase<MenuResponse, ApiResponse<MenuResponse>>
  implements OnInit
{
  private readonly dialogData = inject<MenuCreateDialogData | null>(SS_DIALOG_DATA, {
    optional: true,
  });
  private readonly menuAdminService = inject(MenuAdminService);
  private readonly hostRef = inject(ElementRef<HTMLElement>);
  private readonly destroyRef = inject(DestroyRef);

  private readonly parentSearch$ = new Subject<string>();
  private parentSearchKeyword = '';
  private parentMenuPage = 0;
  private hasMoreParentMenus = false;

  protected readonly maxSortOrder = MAX_SORT_ORDER;
  protected readonly iconOptions: MenuIconOption[] = MENU_ICON_OPTIONS;
  protected readonly isRegisteredMenuIcon = isRegisteredMenuIcon;

  protected parentMenuOptions: ParentMenuOption[] = this.dialogData?.parentMenu
    ? [this.toParentMenuOption(this.dialogData.parentMenu)]
    : [];
  protected loadingParentMenus = false;
  protected loadingMoreParentMenus = false;

  readonly form = new FormGroup({
    code: new FormControl('', {
      nonNullable: true,
      validators: [
        Validators.required,
        Validators.maxLength(50),
        menuCodeFormatValidator,
        reservedCodeValidator(),
        safeTextValidator(),
      ],
    }),
    menuName: new FormControl('', {
      nonNullable: true,
      validators: [Validators.required, Validators.maxLength(150), safeTextValidator()],
    }),
    parentCode: new FormControl<string | null>(this.dialogData?.parentMenu?.code.trim() || null, {
      validators: [
        Validators.maxLength(50),
        menuCodeFormatValidator,
        reservedCodeValidator(),
        safeTextValidator(),
        notSelfParentValidator,
      ],
    }),
    sortOrder: new FormControl<number | null>(0, {
      validators: [
        Validators.required,
        Validators.min(0),
        Validators.max(MAX_SORT_ORDER),
        integerSortOrderValidator,
      ],
    }),
    routePath: new FormControl('', {
      nonNullable: true,
      validators: [Validators.maxLength(255), safeTextValidator()],
    }),
    icon: new FormControl<string | null>(null, {
      validators: [Validators.maxLength(100), safeTextValidator()],
    }),
  });

  readonly codeErrors: Record<string, string> = {
    required: 'Mã menu không được để trống.',
    maxlength: 'Mã menu không được vượt quá 50 ký tự.',
    whitespace: 'Mã menu không được chứa khoảng trắng.',
    invalidCodeChars: 'Mã menu không được chứa ký tự /, \\, ? hoặc #.',
    reservedCode: 'Mã menu không được trùng từ khóa hệ thống (new, ., ..).',
    safeText: SAFE_TEXT_MESSAGE,
    server: '{message}',
  };

  readonly menuNameErrors: Record<string, string> = {
    required: 'Tên menu không được để trống.',
    maxlength: 'Tên menu không được vượt quá 150 ký tự.',
    safeText: SAFE_TEXT_MESSAGE,
    server: '{message}',
  };

  readonly parentCodeErrors: Record<string, string> = {
    maxlength: 'Mã menu cha không được vượt quá 50 ký tự.',
    whitespace: 'Mã menu cha không được chứa khoảng trắng.',
    invalidCodeChars: 'Mã menu cha không được chứa ký tự /, \\, ? hoặc #.',
    reservedCode: 'Mã menu cha không được trùng từ khóa hệ thống (new, ., ..).',
    selfParent: 'Menu cha không được trùng với mã menu đang tạo.',
    safeText: SAFE_TEXT_MESSAGE,
    server: '{message}',
  };

  readonly sortOrderErrors: Record<string, string> = {
    required: 'Thứ tự hiển thị không được để trống.',
    min: 'Thứ tự hiển thị không được nhỏ hơn 0.',
    max: `Thứ tự hiển thị không được vượt quá ${MAX_SORT_ORDER}.`,
    integer: 'Thứ tự hiển thị phải là số nguyên.',
    server: '{message}',
  };

  readonly routePathErrors: Record<string, string> = {
    maxlength: 'Đường dẫn không được vượt quá 255 ký tự.',
    safeText: SAFE_TEXT_MESSAGE,
    server: '{message}',
  };

  readonly iconErrors: Record<string, string> = {
    maxlength: 'Mã biểu tượng không được vượt quá 100 ký tự.',
    safeText: SAFE_TEXT_MESSAGE,
    server: '{message}',
  };

  constructor(
    dialogRef: SsDialogRef<MenuResponse>,
    loadingService: SsLoadingService,
    toastService: SsToastService,
  ) {
    super(dialogRef, loadingService, toastService);

    // Cập nhật lại kiểm tra trùng mã cha khi người dùng sửa mã menu.
    this.form.controls.code.valueChanges
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe(() => {
        if (this.form.controls.parentCode.value?.trim()) {
          this.form.controls.parentCode.updateValueAndValidity({ emitEvent: false });
        }
      });
  }

  ngOnInit(): void {
    // Nạp danh sách menu cha theo từ khóa tìm kiếm trên server, có debounce để tránh gọi dồn API.
    this.parentSearch$
      .pipe(
        debounceTime(250),
        distinctUntilChanged(),
        switchMap((keyword) => {
          this.parentSearchKeyword = keyword;
          this.parentMenuPage = 0;
          this.loadingParentMenus = true;
          return this.fetchParentMenus(keyword, 0).pipe(
            finalize(() => {
              this.loadingParentMenus = false;
            }),
          );
        }),
        takeUntilDestroyed(this.destroyRef),
      )
      .subscribe((page) => {
        if (!page) {
          return;
        }
        this.parentMenuOptions = this.mergeWithSelectedOption(page.options);
        this.hasMoreParentMenus = page.hasMore;
      });

    // Tải sẵn trang đầu để mở dropdown là có ngay danh sách menu cha.
    this.loadInitialParentMenus();
  }

  protected get selectedIcon(): string | null {
    const value = this.form.controls.icon.value?.trim();
    return value || null;
  }

  // Phát từ khóa người dùng gõ trong dropdown để tìm menu cha từ backend.
  protected onParentMenuSearch(keyword: string): void {
    this.parentSearch$.next(keyword.trim());
  }

  // Nạp thêm trang kế tiếp khi người dùng cuộn cuối danh sách dropdown menu cha.
  protected onParentMenuScrollToBottom(): void {
    if (!this.hasMoreParentMenus || this.loadingParentMenus || this.loadingMoreParentMenus) {
      return;
    }

    const nextPage = this.parentMenuPage + 1;
    this.loadingMoreParentMenus = true;

    this.fetchParentMenus(this.parentSearchKeyword, nextPage)
      .pipe(
        finalize(() => {
          this.loadingMoreParentMenus = false;
        }),
        takeUntilDestroyed(this.destroyRef),
      )
      .subscribe((page) => {
        if (!page) {
          return;
        }
        this.parentMenuPage = nextPage;
        this.parentMenuOptions = this.dedupeParentOptions([
          ...this.parentMenuOptions,
          ...page.options,
        ]);
        this.hasMoreParentMenus = page.hasMore;
      });
  }

  // Đánh dấu toàn bộ ô nhập đã chạm để hiển thị lỗi trước khi chặn submit.
  protected override validate(): boolean {
    this.form.markAllAsTouched();
    return this.form.valid;
  }

  // Chuẩn hóa dữ liệu form và gửi yêu cầu tạo menu; gắn lại lỗi trường nếu backend trả lỗi validate/nghiệp vụ.
  protected override save(): Observable<ApiResponse<MenuResponse>> {
    const values = this.form.getRawValue();
    const request: MenuCreateRequest = {
      code: values.code.trim(),
      parentCode: values.parentCode?.trim() || null,
      menuName: values.menuName.trim(),
      routePath: values.routePath.trim() || null,
      icon: values.icon?.trim() || null,
      sortOrder: values.sortOrder ?? 0,
    };

    const parentCode = request.parentCode;
    const createRequest: MenuChildCreateRequest = {
      code: request.code,
      menuName: request.menuName,
      routePath: request.routePath,
      icon: request.icon,
      sortOrder: request.sortOrder,
    };
    const createMenu$ = parentCode
      ? this.menuAdminService.createChildMenu(parentCode, createRequest)
      : this.menuAdminService.createMenu(request);

    return createMenu$.pipe(
      tap({
        error: (err: unknown) => this.applyServerErrors(err),
      }),
    );
  }

  protected override loadingText(): string {
    return 'Đang tạo menu...';
  }

  protected override successMessage(): string {
    return 'Đã tạo menu mới thành công.';
  }

  protected override errorMessage(err: unknown): string {
    if (this.isApiError(err) && err.message.trim()) {
      return err.message;
    }

    return 'Không thể tạo menu lúc này. Vui lòng thử lại.';
  }

  protected override result(res: ApiResponse<MenuResponse>): MenuResponse {
    return res.data;
  }

  private loadInitialParentMenus(): void {
    this.loadingParentMenus = true;
    this.fetchParentMenus('', 0)
      .pipe(
        finalize(() => {
          this.loadingParentMenus = false;
        }),
        takeUntilDestroyed(this.destroyRef),
      )
      .subscribe((page) => {
        if (!page) {
          return;
        }
        this.parentMenuPage = 0;
        this.parentMenuOptions = this.mergeWithSelectedOption(page.options);
        this.hasMoreParentMenus = page.hasMore;
      });
  }

  private fetchParentMenus(
    keyword: string,
    page: number,
  ): Observable<{ options: ParentMenuOption[]; hasMore: boolean } | null> {
    return this.menuAdminService
      .searchMenus({
        page,
        size: PARENT_MENU_PAGE_SIZE,
        menuName: keyword || undefined,
      })
      .pipe(
        switchMap((response) => {
          const data = response.data;
          const items = data?.content ?? [];
          const options = items.map((menu) => this.toParentMenuOption(menu));
          const hasMore =
            typeof data?.last === 'boolean'
              ? !data.last
              : items.length >= PARENT_MENU_PAGE_SIZE;
          return of({ options, hasMore });
        }),
        catchError(() => of(null)),
      );
  }

  private toParentMenuOption(
    menu: Pick<MenuResponse, 'code' | 'menuName' | 'icon'>,
  ): ParentMenuOption {
    const code = menu.code.trim();
    const menuName = menu.menuName.trim();
    return {
      value: code,
      menuName,
      icon: menu.icon?.trim() || null,
      label: `${menuName} (${code})`,
    };
  }

  // Giữ lại option đang được chọn khi kết quả tìm kiếm mới không chứa option đó để ô select không mất nhãn.
  private mergeWithSelectedOption(incoming: ParentMenuOption[]): ParentMenuOption[] {
    const selectedCode = this.form.controls.parentCode.value?.trim();
    if (!selectedCode || incoming.some((item) => item.value === selectedCode)) {
      return incoming;
    }

    const existing = this.parentMenuOptions.find((item) => item.value === selectedCode);
    return existing ? [existing, ...incoming] : incoming;
  }

  private dedupeParentOptions(options: ParentMenuOption[]): ParentMenuOption[] {
    const seen = new Set<string>();
    const result: ParentMenuOption[] = [];
    for (const item of options) {
      if (!seen.has(item.value)) {
        seen.add(item.value);
        result.push(item);
      }
    }
    return result;
  }

  // Gắn lỗi theo từng ô nhập từ ApiError (400 fieldErrors hoặc MN-002..MN-005) để người dùng sửa trực tiếp.
  private applyServerErrors(err: unknown): void {
    if (!this.isApiError(err)) {
      return;
    }

    let attached = false;

    if (err.fieldErrors) {
      for (const [field, message] of Object.entries(err.fieldErrors)) {
        if (this.isMenuFormField(field)) {
          this.setFieldServerError(field, message);
          attached = true;
        }
      }
    }

    const backendCode = err.errorDetail?.code;
    if (!attached && backendCode === MENU_ERROR_CODES.CODE_ALREADY_EXISTS) {
      this.setFieldServerError('code', err.message);
      attached = true;
    } else if (
      !attached &&
      (backendCode === MENU_ERROR_CODES.PARENT_NOT_FOUND ||
        backendCode === MENU_ERROR_CODES.HIERARCHY_CYCLE ||
        backendCode === MENU_ERROR_CODES.DEPTH_EXCEEDED)
    ) {
      this.setFieldServerError('parentCode', err.message);
      attached = true;
    }

    if (attached) {
      focusFirstInvalidFormControl(this.hostRef.nativeElement);
    }
  }

  private setFieldServerError(field: MenuFormField, message: string): void {
    const control = this.form.controls[field];
    control.setErrors({ ...(control.errors ?? {}), server: { message } });
    control.markAsTouched();
  }

  private isMenuFormField(field: string): field is MenuFormField {
    return (
      field === 'code' ||
      field === 'parentCode' ||
      field === 'menuName' ||
      field === 'routePath' ||
      field === 'icon' ||
      field === 'sortOrder'
    );
  }

  private isApiError(error: unknown): error is ApiError {
    return (
      typeof error === 'object' &&
      error !== null &&
      'message' in error &&
      typeof (error as { message: unknown }).message === 'string' &&
      'status' in error &&
      typeof (error as { status: unknown }).status === 'number'
    );
  }
}
