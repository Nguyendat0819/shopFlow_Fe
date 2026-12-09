import { CommonModule } from '@angular/common';
import { HttpErrorResponse } from '@angular/common/http';
import { Component, inject } from '@angular/core';
import { ActivatedRoute } from '@angular/router';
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
import { RouterLink } from '@angular/router';
import { AuthService } from '@platform/shared';
import { SsButtonComponent, SsInputComponent, SsToastService } from '@platform/ui-kit';
import { finalize } from 'rxjs';
import { RegisterResponse } from '../models/register-response.model';
import { AuthRegistrationService } from '../services/auth-registration.service';

type AuthMode = 'login' | 'register';

@Component({
  selector: 'app-auth-page',
  standalone: true,
  imports: [CommonModule, ReactiveFormsModule, RouterLink, SsButtonComponent, SsInputComponent],
  templateUrl: './auth-page.component.html',
  styleUrl: './auth-page.component.css',
})
export class AuthPageComponent {
  private readonly authService = inject(AuthService);
  private readonly route = inject(ActivatedRoute);
  private readonly registrationService = inject(AuthRegistrationService);
  private readonly toastService = inject(SsToastService);

  readonly confirmPasswordErrors = {
    passwordMismatch: 'Mật khẩu xác nhận chưa khớp',
  };

  private readonly matchingPasswordValidator: ValidatorFn = (
    control: AbstractControl,
  ): ValidationErrors | null => {
    const password = control.parent?.get('password')?.value;
    return password === control.value ? null : { passwordMismatch: true };
  };

  readonly loginForm = new FormGroup({
    username: new FormControl('', {
      nonNullable: true,
      validators: [Validators.required, Validators.maxLength(100)],
    }),
    password: new FormControl('', {
      nonNullable: true,
      validators: [Validators.required],
    }),
  });

  readonly registerForm = new FormGroup({
    username: new FormControl('', {
      nonNullable: true,
      validators: [Validators.required, Validators.minLength(3), Validators.maxLength(100)],
    }),
    email: new FormControl('', {
      nonNullable: true,
      validators: [Validators.required, Validators.email, Validators.maxLength(254)],
    }),
    password: new FormControl('', {
      nonNullable: true,
      validators: [Validators.required, Validators.minLength(8)],
    }),
    confirmPassword: new FormControl('', {
      nonNullable: true,
      validators: [Validators.required, this.matchingPasswordValidator],
    }),
  });

  activeMode: AuthMode = 'register';
  submitting = false;
  registrationResult: RegisterResponse | null = null;
  loginSuccessName = '';

  constructor() {
    this.route.queryParamMap.pipe(takeUntilDestroyed()).subscribe((params) => {
      if (params.get('mode') === 'login') {
        this.switchMode('login');
      }
    });

    this.registerForm.controls.password.valueChanges.subscribe(() => {
      this.registerForm.controls.confirmPassword.updateValueAndValidity({ emitEvent: false });
    });
  }

  switchMode(mode: AuthMode): void {
    this.activeMode = mode;
    this.loginForm.reset();
    this.registerForm.reset();
    this.registrationResult = null;
    this.loginSuccessName = '';
  }

  submitLogin(): void {
    this.loginForm.markAllAsTouched();

    if (this.loginForm.invalid || this.submitting) {
      return;
    }

    const { username, password } = this.loginForm.getRawValue();
    this.submitting = true;
    this.authService
      .login({ username: username.trim(), password })
      .then((user) => {
        this.loginSuccessName = user?.fullName || user?.name || user?.username || username;
        this.loginForm.reset();
        this.toastService.show({
          severity: 'success',
          summary: 'Đăng nhập thành công',
          detail: `Xin chào ${this.loginSuccessName}.`,
        });
      })
      .catch((error: unknown) => {
        this.toastService.show({
          severity: 'error',
          summary: 'Đăng nhập thất bại',
          detail: this.getLoginErrorMessage(error),
        });
      })
      .finally(() => {
        this.submitting = false;
      });
  }

  submitRegistration(): void {
    this.registerForm.markAllAsTouched();

    if (this.registerForm.invalid || this.submitting) {
      return;
    }

    const { username, email, password } = this.registerForm.getRawValue();
    this.submitting = true;
    this.registrationService
      .register({ username: username.trim(), email: email.trim(), password })
      .pipe(finalize(() => (this.submitting = false)))
      .subscribe({
        next: (response) => {
          this.registrationResult = response.data;
          this.registerForm.reset();
          this.toastService.show({
            severity: 'success',
            summary: 'Đăng ký thành công',
            detail: `Tài khoản đã được tạo. Trạng thái: ${response.data.status}.`,
          });
        },
        error: (error: unknown) => {
          this.toastService.show({
            severity: 'error',
            summary: 'Đăng ký thất bại',
            detail: this.getRegistrationErrorMessage(error),
          });
        },
      });
  }

  registerAnotherAccount(): void {
    this.registrationResult = null;
    this.registerForm.reset();
  }

  private getLoginErrorMessage(error: unknown): string {
    if (!(error instanceof HttpErrorResponse)) {
      return 'Không thể đăng nhập lúc này. Vui lòng thử lại.';
    }

    if (error.status === 0) {
      return 'Không kết nối được đến máy chủ. Vui lòng kiểm tra kết nối rồi thử lại.';
    }

    if (error.status === 401) {
      return 'Tên đăng nhập hoặc mật khẩu không chính xác.';
    }

    return this.getBackendMessage(error) || 'Đăng nhập chưa thành công. Vui lòng thử lại.';
  }

  private getRegistrationErrorMessage(error: unknown): string {
    if (!(error instanceof HttpErrorResponse)) {
      return this.getApiErrorMessage(error) || 'Không thể tạo tài khoản lúc này. Vui lòng thử lại.';
    }

    if (error.status === 0) {
      return 'Không kết nối được đến máy chủ. Vui lòng kiểm tra kết nối rồi thử lại.';
    }

    if (error.status === 409) {
      return 'Tên đăng nhập hoặc email đã được sử dụng.';
    }

    return this.getBackendMessage(error) || 'Đăng ký chưa thành công. Vui lòng kiểm tra thông tin và thử lại.';
  }

  private getApiErrorMessage(error: unknown): string {
    if (typeof error !== 'object' || error === null || !('message' in error)) {
      return '';
    }

    return typeof error.message === 'string' ? error.message.trim() : '';
  }

  private getBackendMessage(error: HttpErrorResponse): string {
    const payload = error.error as { message?: unknown } | null;
    return typeof payload?.message === 'string' ? payload.message.trim() : '';
  }
}
