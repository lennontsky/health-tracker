// @vitest-environment jsdom
import { render, screen, cleanup, fireEvent } from '@testing-library/react';
import { describe, it, expect, vi, afterEach } from 'vitest';
import { RecurrenceActionDialog } from './RecurrenceActionDialog';

describe('RecurrenceActionDialog', () => {
  afterEach(() => {
    cleanup();
  });

  it('não deve renderizar quando open for false', () => {
    render(
      <RecurrenceActionDialog
        open={false}
        onClose={vi.fn()}
        onConfirm={vi.fn()}
      />
    );

    expect(screen.queryByText('Editar evento recorrente')).toBeNull();
  });

  it('deve renderizar as 3 opções de escopo e selecionar "this" por padrão no modo edição', () => {
    render(
      <RecurrenceActionDialog
        open={true}
        action="edit"
        onClose={vi.fn()}
        onConfirm={vi.fn()}
      />
    );

    expect(screen.getByText('Editar evento recorrente')).toBeTruthy();
    expect(screen.getByText('Apenas este evento')).toBeTruthy();
    expect(screen.getByText('Este e todos os seguintes')).toBeTruthy();
    expect(screen.getByText('Todos os eventos da série')).toBeTruthy();

    const radioThis = screen.getByDisplayValue('this') as HTMLInputElement;
    expect(radioThis.checked).toBe(true);
  });

  it('deve chamar onConfirm com o escopo selecionado ao confirmar', () => {
    const onConfirm = vi.fn();
    render(
      <RecurrenceActionDialog
        open={true}
        action="delete"
        onClose={vi.fn()}
        onConfirm={onConfirm}
      />
    );

    expect(screen.getByText('Excluir evento recorrente')).toBeTruthy();

    // Seleciona a opção "all"
    const radioAll = screen.getByDisplayValue('all');
    fireEvent.click(radioAll);

    // Clica no botão Excluir
    const confirmBtn = screen.getByRole('button', { name: 'Excluir' });
    fireEvent.click(confirmBtn);

    expect(onConfirm).toHaveBeenCalledWith('all');
  });

  it('deve chamar onClose ao clicar em Cancelar', () => {
    const onClose = vi.fn();
    render(
      <RecurrenceActionDialog
        open={true}
        action="edit"
        onClose={onClose}
        onConfirm={vi.fn()}
      />
    );

    const cancelBtn = screen.getByRole('button', { name: 'Cancelar' });
    fireEvent.click(cancelBtn);

    expect(onClose).toHaveBeenCalled();
  });
});
