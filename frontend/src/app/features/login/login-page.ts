import { ChangeDetectionStrategy, Component, inject, signal } from '@angular/core';
import { NonNullableFormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { MatButton, MatIconButton } from '@angular/material/button';
import { MatError, MatFormField, MatLabel, MatSuffix } from '@angular/material/form-field';
import { MatIcon } from '@angular/material/icon';
import { MatInput } from '@angular/material/input';
import { MatProgressSpinner } from '@angular/material/progress-spinner';
import { MatSnackBar } from '@angular/material/snack-bar';
import { Router, RouterLink } from '@angular/router';

import { AuthApi } from '../../core/auth/auth-api';
import { API_ERROR_MESSAGES, isApiError } from '../../core/auth/auth.models';
import { SessionStore } from '../../core/auth/session.store';
import { navigationEmail } from '../../core/navigation-state';
import { AuthCard } from '../../shared/auth-card/auth-card';

@Component({
  selector: 'app-login-page',
  imports: [
    ReactiveFormsModule,
    RouterLink,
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
  templateUrl: './login-page.html',
})
export class LoginPage {
  private readonly api = inject(AuthApi);
  private readonly session = inject(SessionStore);
  private readonly router = inject(Router);
  private readonly snackBar = inject(MatSnackBar);

  protected readonly form = inject(NonNullableFormBuilder).group({
    email: [navigationEmail(this.router) ?? '', [Validators.required, Validators.email]],
    password: ['', Validators.required],
  });
  protected readonly passwordVisible = signal(false);
  protected readonly loading = signal(false);
  protected readonly error = signal<string | null>(null);

  protected togglePassword(): void {
    this.passwordVisible.update((visible) => !visible);
  }

  protected forgotPassword(): void {
    this.snackBar.open('Peça ao administrador para liberar um novo primeiro acesso.', 'OK', {
      duration: 6000,
    });
  }

  protected submit(): void {
    if (this.loading()) {
      return;
    }
    if (this.form.invalid) {
      this.form.markAllAsTouched();
      return;
    }
    const { email, password } = this.form.getRawValue();
    this.loading.set(true);
    this.error.set(null);
    this.api.login(email.trim(), password).subscribe({
      next: (user) => {
        this.loading.set(false);
        this.session.setUser(user);
        void this.router.navigate(['/'], { replaceUrl: true });
      },
      error: (error: unknown) => {
        this.loading.set(false);
        this.form.controls.password.reset();
        this.error.set(isApiError(error) ? error.message : API_ERROR_MESSAGES.UNKNOWN);
      },
    });
  }
}
