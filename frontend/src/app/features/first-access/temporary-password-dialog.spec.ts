import { Clipboard } from '@angular/cdk/clipboard';
import { TestBed } from '@angular/core/testing';
import type { ComponentFixture } from '@angular/core/testing';
import { MAT_DIALOG_DATA, MatDialogRef } from '@angular/material/dialog';
import { MatSnackBar } from '@angular/material/snack-bar';

import { TemporaryPasswordDialog } from './temporary-password-dialog';

describe('TemporaryPasswordDialog', () => {
  const copy = vi.fn();
  const close = vi.fn();
  const openSnack = vi.fn();
  let fixture: ComponentFixture<TemporaryPasswordDialog>;
  let el: HTMLElement;

  beforeEach(async () => {
    copy.mockReset();
    close.mockReset();
    openSnack.mockReset();
    TestBed.configureTestingModule({
      providers: [
        { provide: MAT_DIALOG_DATA, useValue: { temporaryPassword: 'Abc23456Defg' } },
        { provide: MatDialogRef, useValue: { close } },
        { provide: Clipboard, useValue: { copy } },
        { provide: MatSnackBar, useValue: { open: openSnack } },
      ],
    });
    fixture = TestBed.createComponent(TemporaryPasswordDialog);
    el = fixture.nativeElement as HTMLElement;
    await fixture.whenStable();
  });

  function button(label: string): HTMLButtonElement {
    const found = Array.from(el.querySelectorAll('button')).find((b) =>
      b.textContent?.includes(label),
    );
    if (found === undefined) throw new Error(`botão ${label} ausente`);
    return found;
  }

  it('exibe a senha e o aviso de que precisa ser copiada', () => {
    expect(el.textContent).toContain('Sua senha temporária');
    expect(el.textContent).toContain('Abc23456Defg');
    expect(el.textContent).toContain(
      'Copie esta senha: ela é necessária para criar sua senha e não será exibida novamente.',
    );
  });

  it('copia a senha e confirma', () => {
    copy.mockReturnValue(true);
    button('Copiar senha').click();
    expect(copy).toHaveBeenCalledWith('Abc23456Defg');
    expect(openSnack).toHaveBeenCalledWith('Senha copiada', undefined, expect.anything());
    expect(close).not.toHaveBeenCalled();
  });

  it('avisa quando não consegue copiar', () => {
    copy.mockReturnValue(false);
    button('Copiar senha').click();
    expect(openSnack).toHaveBeenCalledWith(
      'Não foi possível copiar. Selecione e copie manualmente.',
      undefined,
      expect.anything(),
    );
  });

  it('"Já copiei, continuar" fecha o modal', () => {
    button('Já copiei, continuar').click();
    expect(close).toHaveBeenCalled();
  });
});
