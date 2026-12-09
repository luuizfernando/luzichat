import { ChangeDetectionStrategy, Component, inject, signal } from '@angular/core';
import { NonNullableFormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { MatButton } from '@angular/material/button';
import { MatDialog } from '@angular/material/dialog';
import { MatError, MatFormField, MatLabel } from '@angular/material/form-field';
import { MatInput } from '@angular/material/input';
import { MatProgressSpinner } from '@angular/material/progress-spinner';
import { Router, RouterLink } from '@angular/router';

import { AuthApi } from '../../core/auth/auth-api';
import type { FirstAccessResult } from '../../core/auth/auth.models';
import { API_ERROR_MESSAGES, isApiError } from '../../core/auth/auth.models';
import { AuthCard } from '../../shared/auth-card/auth-card';
import { TemporaryPasswordDialog } from './temporary-password-dialog';

@Component({
  selector: 'app-first-access-page',
  imports: [
    ReactiveFormsModule,
    RouterLink,
    MatFormField,
    MatLabel,
    MatError,
    MatInput,
    MatButton,
    MatProgressSpinner,
    AuthCard,
  ],
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './first-access-page.html',
})
export class FirstAccessPage {
  private readonly api = inject(AuthApi);
  private readonly dialog = inject(MatDialog);
  private readonly router = inject(Router);

  protected readonly form = inject(NonNullableFormBuilder).group({
    email: ['', [Validators.required, Validators.email]],
  });
  protected readonly loading = signal(false);
  protected readonly error = signal<string | null>(null);

  protected submit(): void {
    if (this.loading()) {
      return;
    }
    if (this.form.invalid) {
      this.form.markAllAsTouched();
      return;
    }
    this.loading.set(true);
    this.error.set(null);
    this.api.firstAccess(this.form.getRawValue().email.trim()).subscribe({
      next: (result) => {
        this.loading.set(false);
        this.showTemporaryPassword(result);
      },
      error: (error: unknown) => {
        this.loading.set(false);
        this.error.set(isApiError(error) ? error.message : API_ERROR_MESSAGES.UNKNOWN);
      },
    });
  }

  private showTemporaryPassword(result: FirstAccessResult): void {
    this.dialog
      .open(TemporaryPasswordDialog, {
        data: { temporaryPassword: result.temporaryPassword },
        disableClose: true,
        maxWidth: '440px',
      })
      .afterClosed()
      .subscribe(() => {
        void this.router.navigate(['/alterar-senha'], { state: { email: result.email } });
      });
  }
}
