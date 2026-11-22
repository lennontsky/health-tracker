// @vitest-environment jsdom
import { render, screen, cleanup, fireEvent } from '@testing-library/react';
import { describe, it, expect, afterEach, vi } from 'vitest';
import { EmptyState } from './EmptyState';

describe('EmptyState', () => {
  afterEach(() => {
    cleanup();
  });

  it('renderiza título e descrição sem ícone ou ação quando omitidos', () => {
    render(
      <EmptyState
        title="Nenhum registro encontrado"
        description="Adicione seu primeiro item para começar."
      />
    );

    expect(
      screen.getByRole('heading', { name: 'Nenhum registro encontrado' })
    ).toBeDefined();
    expect(
      screen.getByText('Adicione seu primeiro item para começar.')
    ).toBeDefined();
    expect(screen.queryByTestId('empty-state-icon')).toBeNull();
    expect(screen.queryByTestId('empty-state-action')).toBeNull();
  });

  it('renderiza ícone circular e dispara onAction ao clicar no botão de ação', () => {
    const onAction = vi.fn();

    render(
      <EmptyState
        icon={<span data-testid="custom-empty-icon">🌱</span>}
        iconClassName="bg-emerald-100 text-emerald-600"
        title="Sem plantas cadastradas"
        actionLabel="Cadastrar planta"
        onAction={onAction}
      />
    );

    const iconContainer = screen.getByTestId('empty-state-icon');
    expect(iconContainer.className).toContain('bg-emerald-100');
    expect(screen.getByTestId('custom-empty-icon')).toBeDefined();

    const button = screen.getByRole('button', { name: 'Cadastrar planta' });
    fireEvent.click(button);
    expect(onAction).toHaveBeenCalledTimes(1);
  });

  it('renderiza elemento customizado quando a prop action é fornecida', () => {
    render(
      <EmptyState
        title="Lista vazia"
        action={<a href="/listas">Ir para listas</a>}
      />
    );

    expect(screen.getByTestId('empty-state-action')).toBeDefined();
    expect(screen.getByRole('link', { name: 'Ir para listas' })).toBeDefined();
  });
});
