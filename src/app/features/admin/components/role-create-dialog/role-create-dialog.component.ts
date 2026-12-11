import { Component, ElementRef, inject } from '@angular/core';
import {
  AbstractControl,
  FormControl,
  FormGroup,
  ReactiveFormsModule,
  ValidationErrors,
  ValidatorFn,
  Validators,
} from '@angular/forms';
import { Observable, tap } from 'rxjs';
import { SAFE_TEXT_MESSAGE, reservedCodeValidator, safeTextValidator } from '@platform/shared';
import {
  SsDialogRef,
  SsFormDialogBase,
  SsFormFocusInvalidDirective,
  SsInputComponent,
  SsLoadingService,
  SsSectionComponent,
  SsTextareaComponent,
  SsTextareaResize,
  SsToastService,
  focusFirstInvalidFormControl,
} from '@platform/ui-kit';
import type { ApiError } from '@core/models/api-error.model';
import type { ApiResponse } from '@core/models/api-response.interface';
import type { RoleCreateRequest } from '../../models/role-create-request.model';
import type { RoleResponse } from '../../models/role-response.model';
import { RoleAdminService } from '../../services/role-admin.service';

const ROLE_ERROR_CODES = {
  CODE_ALREADY_EXISTS: 'RL-002',
  NAME_ALREADY_EXISTS: 'RL-003',
} as const;

type RoleFormField = 'code' | 'roleName' | 'description';

// Chặn khoảng trắng nội bộ và ký tự phân tách URL (/ \ ? #) vì `code` đi trực tiếp qua path /api/admin/roles/{code}.
const roleCodeFormatValidator: ValidatorFn = (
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

@Component({
  selector: 'app-role-create-dialog',
  standalone: true,
  imports: [
    ReactiveFormsModule,
    SsFormFocusInvalidDirective,
    SsSectionComponent,
    SsInputComponent,
    SsTextareaComponent,
  ],
  templateUrl: './role-create-dialog.component.html',
  styleUrl: './role-create-dialog.component.css',
})
export class RoleCreateDialogComponent extends SsFormDialogBase<
  RoleResponse,
  ApiResponse<RoleResponse>
> {
  private readonly roleAdminService = inject(RoleAdminService);
  private readonly hostRef = inject(ElementRef<HTMLElement>);

  protected readonly textareaResize = SsTextareaResize.Vertical;

  readonly form = new FormGroup({
    code: new FormControl('', {
      nonNullable: true,
      validators: [
        Validators.required,
        Validators.maxLength(50),
        roleCodeFormatValidator,
        reservedCodeValidator(),
        safeTextValidator(),
      ],
    }),
    roleName: new FormControl('', {
      nonNullable: true,
      validators: [Validators.required, Validators.maxLength(100), safeTextValidator()],
    }),
    description: new FormControl('', {
      nonNullable: true,
      validators: [Validators.maxLength(500), safeTextValidator(true)],
    }),
  });

  readonly codeErrors: Record<string, string> = {
    required: 'Mã vai trò không được để trống.',
    maxlength: 'Mã vai trò không được vượt quá 50 ký tự.',
    whitespace: 'Mã vai trò không được chứa khoảng trắng.',
    invalidCodeChars: 'Mã vai trò không được chứa ký tự /, \\, ? hoặc #.',
    reservedCode: 'Mã vai trò không được trùng từ khóa hệ thống (new, ., ..).',
    safeText: SAFE_TEXT_MESSAGE,
    server: '{message}',
  };

  readonly roleNameErrors: Record<string, string> = {
    required: 'Tên vai trò không được để trống.',
    maxlength: 'Tên vai trò không được vượt quá 100 ký tự.',
    safeText: SAFE_TEXT_MESSAGE,
    server: '{message}',
  };

  readonly descriptionErrors: Record<string, string> = {
    maxlength: 'Mô tả vai trò không được vượt quá 500 ký tự.',
    safeText: SAFE_TEXT_MESSAGE,
    server: '{message}',
  };

  constructor(
    dialogRef: SsDialogRef<RoleResponse>,
    loadingService: SsLoadingService,
    toastService: SsToastService,
  ) {
    super(dialogRef, loadingService, toastService);
  }

  // Đánh dấu toàn bộ ô nhập đã chạm để hiển thị lỗi trước khi chặn submit.
  protected override validate(): boolean {
    this.form.markAllAsTouched();
    return this.form.valid;
  }

  // Chuẩn hóa dữ liệu form và gửi yêu cầu tạo vai trò; gắn lại lỗi trường nếu backend trả lỗi validate/trùng.
  protected override save(): Observable<ApiResponse<RoleResponse>> {
    const values = this.form.getRawValue();
    const request: RoleCreateRequest = {
      code: values.code.trim(),
      roleName: values.roleName.trim(),
      description: values.description.trim() || null,
    };

    return this.roleAdminService.createRole(request).pipe(
      tap({
        error: (err: unknown) => this.applyServerErrors(err),
      }),
    );
  }

  protected override loadingText(): string {
    return 'Đang tạo vai trò...';
  }

  protected override successMessage(): string {
    return 'Đã tạo vai trò mới thành công.';
  }

  protected override errorMessage(err: unknown): string {
    if (this.isApiError(err) && err.message.trim()) {
      return err.message;
    }

    return 'Không thể tạo vai trò lúc này. Vui lòng thử lại.';
  }

  protected override result(res: ApiResponse<RoleResponse>): RoleResponse {
    return res.data;
  }

  // Gắn lỗi theo từng ô nhập từ ApiError (400 fieldErrors hoặc 409 RL-002/RL-003) để người dùng sửa trực tiếp.
  private applyServerErrors(err: unknown): void {
    if (!this.isApiError(err)) {
      return;
    }

    let attached = false;

    if (err.fieldErrors) {
      for (const [field, message] of Object.entries(err.fieldErrors)) {
        if (this.isRoleFormField(field)) {
          this.setFieldServerError(field, message);
          attached = true;
        }
      }
    }

    const backendCode = err.errorDetail?.code;
    if (!attached && backendCode === ROLE_ERROR_CODES.CODE_ALREADY_EXISTS) {
      this.setFieldServerError('code', err.message);
      attached = true;
    } else if (!attached && backendCode === ROLE_ERROR_CODES.NAME_ALREADY_EXISTS) {
      this.setFieldServerError('roleName', err.message);
      attached = true;
    }

    if (attached) {
      focusFirstInvalidFormControl(this.hostRef.nativeElement);
    }
  }

  private setFieldServerError(field: RoleFormField, message: string): void {
    const control = this.form.controls[field];
    control.setErrors({ ...(control.errors ?? {}), server: { message } });
    control.markAsTouched();
  }

  private isRoleFormField(field: string): field is RoleFormField {
    return field === 'code' || field === 'roleName' || field === 'description';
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
