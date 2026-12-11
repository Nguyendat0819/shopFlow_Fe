import { Component, ElementRef, inject } from '@angular/core';
import { FormControl, FormGroup, ReactiveFormsModule, Validators } from '@angular/forms';
import { Observable, tap } from 'rxjs';
import { SAFE_TEXT_MESSAGE, safeTextValidator } from '@platform/shared';
import {
  SS_DIALOG_DATA,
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
import type { RoleDetailResponse } from '../../models/role-detail-response.model';
import type { RoleResponse } from '../../models/role-response.model';
import type { RoleUpdateRequest } from '../../models/role-update-request.model';
import { RoleAdminService } from '../../services/role-admin.service';

const ROLE_ERROR_CODES = {
  NAME_ALREADY_EXISTS: 'RL-003',
} as const;

type RoleEditableField = 'roleName' | 'description';

@Component({
  selector: 'app-role-edit-dialog',
  standalone: true,
  imports: [
    ReactiveFormsModule,
    SsFormFocusInvalidDirective,
    SsSectionComponent,
    SsInputComponent,
    SsTextareaComponent,
  ],
  templateUrl: './role-edit-dialog.component.html',
  styleUrl: './role-edit-dialog.component.css',
})
export class RoleEditDialogComponent extends SsFormDialogBase<
  RoleResponse,
  ApiResponse<RoleResponse>
> {
  private readonly role = inject<RoleDetailResponse | null>(SS_DIALOG_DATA, { optional: true });
  private readonly roleAdminService = inject(RoleAdminService);
  private readonly hostRef = inject(ElementRef<HTMLElement>);

  protected readonly textareaResize = SsTextareaResize.Vertical;

  readonly form = new FormGroup({
    code: new FormControl(this.role?.code?.trim() ?? '', { nonNullable: true }),
    roleName: new FormControl(this.role?.roleName?.trim() ?? '', {
      nonNullable: true,
      validators: [Validators.required, Validators.maxLength(100), safeTextValidator()],
    }),
    description: new FormControl(this.role?.description?.trim() ?? '', {
      nonNullable: true,
      validators: [Validators.maxLength(500), safeTextValidator(true)],
    }),
  });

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
    return this.form.valid && !!this.form.controls.code.value.trim();
  }

  // Chuẩn hóa dữ liệu sửa đổi và gửi yêu cầu PUT /api/admin/roles/{code}; gắn lại lỗi trường nếu backend trả lỗi validate/trùng.
  protected override save(): Observable<ApiResponse<RoleResponse>> {
    const values = this.form.getRawValue();
    const code = values.code.trim();
    const request: RoleUpdateRequest = {
      roleName: values.roleName.trim(),
      description: values.description.trim() || null,
    };

    return this.roleAdminService.updateRole(code, request).pipe(
      tap({
        error: (err: unknown) => this.applyServerErrors(err),
      }),
    );
  }

  protected override loadingText(): string {
    return 'Đang cập nhật vai trò...';
  }

  protected override successMessage(): string {
    return 'Đã cập nhật vai trò thành công.';
  }

  protected override errorMessage(err: unknown): string {
    if (this.isApiError(err) && err.message.trim()) {
      return err.message;
    }

    return 'Không thể cập nhật vai trò lúc này. Vui lòng thử lại.';
  }

  protected override result(res: ApiResponse<RoleResponse>): RoleResponse {
    return res.data;
  }

  // Gắn lỗi theo từng ô nhập từ ApiError (400 fieldErrors hoặc 409 RL-003) để người dùng sửa trực tiếp.
  private applyServerErrors(err: unknown): void {
    if (!this.isApiError(err)) {
      return;
    }

    let attached = false;

    if (err.fieldErrors) {
      for (const [field, message] of Object.entries(err.fieldErrors)) {
        if (this.isRoleEditableField(field)) {
          this.setFieldServerError(field, message);
          attached = true;
        }
      }
    }

    if (!attached && err.errorDetail?.code === ROLE_ERROR_CODES.NAME_ALREADY_EXISTS) {
      this.setFieldServerError('roleName', err.message);
      attached = true;
    }

    if (attached) {
      focusFirstInvalidFormControl(this.hostRef.nativeElement);
    }
  }

  private setFieldServerError(field: RoleEditableField, message: string): void {
    const control = this.form.controls[field];
    control.setErrors({ ...(control.errors ?? {}), server: { message } });
    control.markAsTouched();
  }

  private isRoleEditableField(field: string): field is RoleEditableField {
    return field === 'roleName' || field === 'description';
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
