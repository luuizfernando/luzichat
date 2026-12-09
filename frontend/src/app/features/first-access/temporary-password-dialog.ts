import { Clipboard } from '@angular/cdk/clipboard';
import { ChangeDetectionStrategy, Component, inject } from '@angular/core';
import { MatButton } from '@angular/material/button';
import {
  MAT_DIALOG_DATA,
  MatDialogActions,
  MatDialogContent,
  MatDialogRef,
  MatDialogTitle,
} from '@angular/material/dialog';
import { MatIcon } from '@angular/material/icon';
import { MatSnackBar } from '@angular/material/snack-bar';

export interface TemporaryPasswordDialogData {
  temporaryPassword: string;
}

@Component({
  selector: 'app-temporary-password-dialog',
  imports: [MatDialogTitle, MatDialogContent, MatDialogActions, MatButton, MatIcon],
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './temporary-password-dialog.html',
  styleUrl: './temporary-password-dialog.scss',
})
export class TemporaryPasswordDialog {
  protected readonly data = inject<TemporaryPasswordDialogData>(MAT_DIALOG_DATA);
  private readonly dialogRef = inject(MatDialogRef<TemporaryPasswordDialog>);
  private readonly clipboard = inject(Clipboard);
  private readonly snackBar = inject(MatSnackBar);

  protected copy(): void {
    const copied = this.clipboard.copy(this.data.temporaryPassword);
    this.snackBar.open(
      copied ? 'Senha copiada' : 'Não foi possível copiar. Selecione e copie manualmente.',
      undefined,
      { duration: 4000 },
    );
  }

  protected continue(): void {
    this.dialogRef.close();
  }
}
