// @vitest-environment jsdom
import { render, screen, cleanup, fireEvent } from '@testing-library/react';
import { describe, it, expect, afterEach, vi } from 'vitest';
import { ConfirmDialog } from './ConfirmDialog';

describe('ConfirmDialog', () => {
  afterEach(() => {
    cleanup();
  });

  it('não renderiza quando open é false', () => {
    render(
      <ConfirmDialog
        open={false}
        onClose={vi.fn()}
        onConfirm={vi.fn()}
        title="Excluir item"
      />
    );

    expect(screen.queryByText('Excluir item')).toBeNull();
  });

  it('renderiza título, descrição e aciona onConfirm e onClose', () => {
    const onClose = vi.fn();
    const onConfirm = vi.fn();

    render(
      <ConfirmDialog
        open={true}
        onClose={onClose}
        onConfirm={onConfirm}
        title="Excluir medicamento?"
        description="Esta ação não poderá ser desfeita."
        confirmLabel="Sim, excluir"
        cancelLabel="Voltar"
        variant="danger"
      />
    );

    expect(
      screen.getByRole('heading', { name: 'Excluir medicamento?' })
    ).toBeDefined();
    expect(
      screen.getByText('Esta ação não poderá ser desfeita.')
    ).toBeDefined();

    const confirmBtn = screen.getByRole('button', { name: 'Sim, excluir' });
    expect(confirmBtn.className).toContain('bg-red-50');
    fireEvent.click(confirmBtn);
    expect(onConfirm).toHaveBeenCalledTimes(1);

    const cancelBtn = screen.getByRole('button', { name: 'Voltar' });
    fireEvent.click(cancelBtn);
    expect(onClose).toHaveBeenCalledTimes(1);
  });

  it('desabilita botões e exibe estado de carregamento quando isLoading é true', () => {
    const onClose = vi.fn();
    const onConfirm = vi.fn();

    render(
      <ConfirmDialog
        open={true}
        onClose={onClose}
        onConfirm={onConfirm}
        title="Salvar alterações"
        variant="primary"
        isLoading={true}
        loadingLabel="Salvando..."
      />
    );

    const loadingBtn = screen.getByRole('button', {
      name: 'Salvando...',
    }) as HTMLButtonElement;
    const cancelBtn = screen.getByRole('button', {
      name: 'Cancelar',
    }) as HTMLButtonElement;

    expect(loadingBtn.disabled).toBe(true);
    expect(loadingBtn.className).toContain('bg-indigo-600');
    expect(cancelBtn.disabled).toBe(true);

    // O botão de fechar (X) do Modal não deve fechar enquanto isLoading=true
    const closeIconBtn = screen.getByRole('button', { name: 'Fechar' });
    fireEvent.click(closeIconBtn);
    expect(onClose).not.toHaveBeenCalled();
  });
});
