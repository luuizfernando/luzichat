import { TestBed } from '@angular/core/testing';

import { WorkspaceStore } from './workspace.store';

describe('WorkspaceStore', () => {
  let store: WorkspaceStore;

  beforeEach(() => {
    TestBed.configureTestingModule({ providers: [WorkspaceStore] });
    store = TestBed.inject(WorkspaceStore);
  });

  it('começa no canal geral', () => {
    expect(store.selectedChannelId()).toBe('geral');
    expect(store.selectedChannel().name).toBe('geral');
  });

  it('selectChannel troca o canal selecionado e o computado', () => {
    store.selectChannel('estudos');
    expect(store.selectedChannelId()).toBe('estudos');
    expect(store.selectedChannel().topic).toBe('Listas, provas e resumos');
  });

  it('ignora canal inexistente', () => {
    store.selectChannel('nao-existe');
    expect(store.selectedChannelId()).toBe('geral');
  });

  it('indexa membros por id', () => {
    expect(store.membersById().get('bia')?.name).toBe('Bia');
  });
});
