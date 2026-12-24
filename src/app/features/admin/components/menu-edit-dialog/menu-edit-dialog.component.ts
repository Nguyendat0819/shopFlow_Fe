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
  SS_DIALOG_DATA,
  SsDialogRef,
  SsFormDialogBase,
  SsFormFocusInvalidDirective,
  SsInputComponent,
  SsInputNumberComponent,
  SsLoadingService,
  SsSectionComponent,
  SsSelectComponent,
  SsToastService,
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
import type { MenuResponse } from '../../models/menu-response.model';
import type { MenuUpdateRequest } from '../../models/menu-update-request.model';
import { MenuAdminService } from '../../services/menu-admin.service';

const MENU_ERROR_CODES = {
  PARENT_NOT_FOUND: 'MN-003',
  HIERARCHY_CYCLE: 'MN-004',
  DEPTH_EXCEEDED: 'MN-005',
} as const;

const MAX_SORT_ORDER = 2147483647;
const PARENT_MENU_PAGE_SIZE = 20;

type MenuEditableField = 'parentCode' | 'menuName' | 'routePath' | 'icon' | 'sortOrder';

interface ParentMenuOption extends SsSelectOption {
  value: string;
  label: string;
  menuName: string;
  icon: string | null;
}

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
  selector: 'app-menu-edit-dialog',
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
  templateUrl: './menu-edit-dialog.component.html',
  styleUrl: './menu-edit-dialog.component.css',
})
export class MenuEditDialogComponent
  extends SsFormDialogBase<MenuResponse, ApiResponse<MenuResponse>>
  implements OnInit
{
  private readonly menu = inject<MenuResponse | null>(SS_DIALOG_DATA, { optional: true });
  private readonly menuAdminService = inject(MenuAdminService);
  private readonly hostRef = inject(ElementRef<HTMLElement>);
  private readonly destroyRef = inject(DestroyRef);

  private readonly parentSearch$ = new Subject<string>();
  private parentSearchKeyword = '';
  private parentMenuPage = 0;
  private hasMoreParentMenus = false;

  protected readonly maxSortOrder = MAX_SORT_ORDER;
  protected readonly iconOptions: MenuIconOption[] = this.buildIconOptions(this.menu?.icon);
  protected readonly isRegisteredMenuIcon = isRegisteredMenuIcon;

  protected parentMenuOptions: ParentMenuOption[] = [];
  protected loadingParentMenus = false;
  protected loadingMoreParentMenus = false;

  readonly form = new FormGroup({
    code: new FormControl(this.menu?.code?.trim() ?? '', { nonNullable: true }),
    menuName: new FormControl(this.menu?.menuName?.trim() ?? '', {
      nonNullable: true,
      validators: [Validators.required, Validators.maxLength(150), safeTextValidator()],
    }),
    parentCode: new FormControl<string | null>(this.menu?.parentCode?.trim() || null, {
      validators: [
        Validators.maxLength(50),
        menuCodeFormatValidator,
        reservedCodeValidator(),
        safeTextValidator(),
        notSelfParentValidator,
      ],
    }),
    sortOrder: new FormControl<number | null>(this.menu?.sortOrder ?? 0, {
      validators: [
        Validators.required,
        Validators.min(0),
        Validators.max(MAX_SORT_ORDER),
        integerSortOrderValidator,
      ],
    }),
    routePath: new FormControl(this.menu?.routePath?.trim() ?? '', {
      nonNullable: true,
      validators: [Validators.maxLength(255), safeTextValidator()],
    }),
    icon: new FormControl<string | null>(this.menu?.icon?.trim() || null, {
      validators: [Validators.maxLength(100), safeTextValidator()],
    }),
  });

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
    selfParent: 'Menu cha không được trùng với mã menu hiện tại.',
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
  }

  ngOnInit(): void {
    const initialParentCode = this.form.controls.parentCode.value?.trim();
    if (initialParentCode) {
      // Đặt sẵn option tạm theo mã cha hiện tại để ô select hiển thị ngay trước khi API trả về.
      this.parentMenuOptions = [
        {
          value: initialParentCode,
          menuName: initialParentCode,
          icon: null,
          label: initialParentCode,
        },
      ];
    }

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

    this.loadInitialParentMenus(initialParentCode || null);
  }

  protected get selectedIcon(): string | null {
    const value = this.form.controls.icon.value?.trim();
    return value || null;
  }

  protected onParentMenuSearch(keyword: string): void {
    this.parentSearch$.next(keyword.trim());
  }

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
    return this.form.valid && !!this.form.controls.code.value.trim();
  }

  // Chuẩn hóa dữ liệu sửa đổi và gửi PUT /api/admin/menus/{menuCode}; gắn lỗi trường nếu BE từ chối.
  protected override save(): Observable<ApiResponse<MenuResponse>> {
    const values = this.form.getRawValue();
    const code = values.code.trim();
    const request: MenuUpdateRequest = {
      parentCode: values.parentCode?.trim() || null,
      menuName: values.menuName.trim(),
      routePath: values.routePath.trim() || null,
      icon: values.icon?.trim() || null,
      sortOrder: values.sortOrder ?? 0,
    };

    return this.menuAdminService.updateMenu(code, request).pipe(
      tap({
        error: (err: unknown) => this.applyServerErrors(err),
      }),
    );
  }

  protected override loadingText(): string {
    return 'Đang cập nhật menu...';
  }

  protected override successMessage(): string {
    return 'Đã cập nhật menu thành công.';
  }

  protected override errorMessage(err: unknown): string {
    if (this.isApiError(err) && err.message.trim()) {
      return err.message;
    }

    return 'Không thể cập nhật menu lúc này. Vui lòng thử lại.';
  }

  protected override result(res: ApiResponse<MenuResponse>): MenuResponse {
    return res.data;
  }

  private loadInitialParentMenus(initialParentCode: string | null): void {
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

        // Nếu menu cha hiện tại không nằm trong trang đầu, tra cứu đúng mã đó để lấy đủ tên hiển thị.
        if (initialParentCode && !page.options.some((item) => item.value === initialParentCode)) {
          this.loadSelectedParentDetail(initialParentCode);
        }
      });
  }

  private loadSelectedParentDetail(parentCode: string): void {
    this.menuAdminService
      .searchMenus({ page: 0, size: 1, code: parentCode })
      .pipe(
        catchError(() => of(null)),
        takeUntilDestroyed(this.destroyRef),
      )
      .subscribe((response) => {
        const matched = response?.data?.content?.[0];
        if (!matched) {
          return;
        }
        const resolved = this.toParentMenuOption(matched);
        this.parentMenuOptions = this.dedupeParentOptions([
          resolved,
          ...this.parentMenuOptions.filter((item) => item.value !== resolved.value),
        ]);
      });
  }

  private fetchParentMenus(
    keyword: string,
    page: number,
  ): Observable<{ options: ParentMenuOption[]; hasMore: boolean } | null> {
    const currentCode = this.form.controls.code.value.trim();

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
          // Loại chính menu đang sửa khỏi danh sách chọn cha để tránh chọn vòng lặp trực tiếp.
          const options = items
            .filter((item) => item.code.trim() !== currentCode)
            .map((item) => this.toParentMenuOption(item));
          const hasMore =
            typeof data?.last === 'boolean'
              ? !data.last
              : items.length >= PARENT_MENU_PAGE_SIZE;
          return of({ options, hasMore });
        }),
        catchError(() => of(null)),
      );
  }

  private toParentMenuOption(menu: MenuResponse): ParentMenuOption {
    const code = menu.code.trim();
    const menuName = menu.menuName.trim();
    return {
      value: code,
      menuName,
      icon: menu.icon?.trim() || null,
      label: `${menuName} (${code})`,
    };
  }

  private buildIconOptions(currentIcon: string | null | undefined): MenuIconOption[] {
    const trimmed = currentIcon?.trim();
    if (!trimmed || MENU_ICON_OPTIONS.some((item) => item.value === trimmed)) {
      return MENU_ICON_OPTIONS;
    }

    return [{ value: trimmed, name: trimmed, label: trimmed }, ...MENU_ICON_OPTIONS];
  }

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

  // Gắn lỗi theo từng ô nhập từ ApiError (400 fieldErrors hoặc MN-003..MN-005) để người dùng sửa trực tiếp.
  private applyServerErrors(err: unknown): void {
    if (!this.isApiError(err)) {
      return;
    }

    let attached = false;

    if (err.fieldErrors) {
      for (const [field, message] of Object.entries(err.fieldErrors)) {
        if (this.isMenuEditableField(field)) {
          this.setFieldServerError(field, message);
          attached = true;
        }
      }
    }

    const backendCode = err.errorDetail?.code;
    if (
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

  private setFieldServerError(field: MenuEditableField, message: string): void {
    const control = this.form.controls[field];
    control.setErrors({ ...(control.errors ?? {}), server: { message } });
    control.markAsTouched();
  }

  private isMenuEditableField(field: string): field is MenuEditableField {
    return (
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
