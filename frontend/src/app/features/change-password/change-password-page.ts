import { ChangeDetectionStrategy, Component, DestroyRef, inject, signal } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import type { AbstractControl, ValidationErrors } from '@angular/forms';
import { NonNullableFormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { MatButton, MatIconButton } from '@angular/material/button';
import { MatError, MatFormField, MatLabel, MatSuffix } from '@angular/material/form-field';
import { MatIcon } from '@angular/material/icon';
import { MatInput } from '@angular/material/input';
import { MatProgressSpinner } from '@angular/material/progress-spinner';
import { MatSnackBar } from '@angular/material/snack-bar';
import { Router } from '@angular/router';

import { AuthApi } from '../../core/auth/auth-api';
import { API_ERROR_MESSAGES, isApiError } from '../../core/auth/auth.models';
import { navigationEmail } from '../../core/navigation-state';
import { AuthCard } from '../../shared/auth-card/auth-card';

type PasswordField = 'temporaryPassword' | 'newPassword' | 'confirmPassword';

function matchesNewPassword(control: AbstractControl): ValidationErrors | null {
  const newPassword: unknown = control.parent?.get('newPassword')?.value;
  return control.value === newPassword ? null : { mismatch: true };
}

@Component({
  selector: 'app-change-password-page',
  imports: [
    ReactiveFormsModule,
    MatFormField,
    MatLabel,
    MatError,
    MatSuffix,
    MatInput,
    MatButton,
    MatIconButton,
    MatIcon,
    MatProgressSpinner,
    AuthCard,
  ],
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './change-password-page.html',
})
export class ChangePasswordPage {
  private readonly api = inject(AuthApi);
  private readonly router = inject(Router);
  private readonly snackBar = inject(MatSnackBar);

  protected readonly email = navigationEmail(this.router);
  protected readonly form = inject(NonNullableFormBuilder).group({
    temporaryPassword: ['', Validators.required],
    newPassword: ['', [Validators.required, Validators.minLength(8), Validators.maxLength(128)]],
    confirmPassword: ['', [Validators.required, matchesNewPassword]],
  });
  protected readonly visible = signal<Record<PasswordField, boolean>>({
    temporaryPassword: false,
    newPassword: false,
    confirmPassword: false,
  });
  protected readonly loading = signal(false);
  protected readonly error = signal<string | null>(null);

  constructor() {
    if (this.email === null) {
      void this.router.navigate(['/primeiro-acesso'], { replaceUrl: true });
    }
    this.form.controls.newPassword.valueChanges
      .pipe(takeUntilDestroyed(inject(DestroyRef)))
      .subscribe(() => this.form.controls.confirmPassword.updateValueAndValidity());
  }

  protected toggle(field: PasswordField): void {
    this.visible.update((state) => ({ ...state, [field]: !state[field] }));
  }

  protected submit(): void {
    const email = this.email;
    if (this.loading() || email === null) {
      return;
    }
    if (this.form.invalid) {
      this.form.markAllAsTouched();
      return;
    }
    const { temporaryPassword, newPassword } = this.form.getRawValue();
    this.loading.set(true);
    this.error.set(null);
    this.api.changePassword(email, temporaryPassword, newPassword).subscribe({
      next: () => {
        this.loading.set(false);
        this.snackBar.open('Senha criada. Entre com sua nova senha.', undefined, {
          duration: 5000,
        });
        void this.router.navigate(['/login'], { state: { email }, replaceUrl: true });
      },
      error: (error: unknown) => {
        this.loading.set(false);
        this.error.set(isApiError(error) ? error.message : API_ERROR_MESSAGES.UNKNOWN);
      },
    });
  }
}
