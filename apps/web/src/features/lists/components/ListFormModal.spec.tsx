// @vitest-environment jsdom
import { render, screen, cleanup, fireEvent } from '@testing-library/react';
import { describe, it, expect, vi, afterEach } from 'vitest';
import { ListFormModal } from './ListFormModal';

describe('ListFormModal', () => {
  afterEach(() => {
    cleanup();
    vi.clearAllMocks();
  });

  it('deve preencher a categoria ao clicar em uma sugestão pré-definida', () => {
    const handleSubmit = vi.fn();
    render(
      <ListFormModal
        isOpen={true}
        onClose={vi.fn()}
        onSubmit={handleSubmit}
      />
    );

    const titleInput = screen.getByPlaceholderText(/Ex: Compras de Mercado/i);
    fireEvent.change(titleInput, { target: { value: 'Compras da Semana' } });

    // Clicar na sugestão "Compras"
    const comprasSugChip = screen.getByRole('button', { name: 'Compras' });
    fireEvent.click(comprasSugChip);

    const categoryInput = screen.getByPlaceholderText(/Ex: Compras, Viagem/i) as HTMLInputElement;
    expect(categoryInput.value).toBe('Compras');

    // Submeter o formulário
    const submitBtn = screen.getByRole('button', { name: 'Criar Lista' });
    fireEvent.click(submitBtn);

    expect(handleSubmit).toHaveBeenCalledWith({
      title: 'Compras da Semana',
      category: 'Compras',
      visibility: 'personal',
      notes: '',
      isFeatured: false,
      eventId: undefined,
    });
  });

  it('deve permitir digitar uma categoria customizada livremente', () => {
    const handleSubmit = vi.fn();
    render(
      <ListFormModal
        isOpen={true}
        onClose={vi.fn()}
        onSubmit={handleSubmit}
      />
    );

    const titleInput = screen.getByPlaceholderText(/Ex: Compras de Mercado/i);
    fireEvent.change(titleInput, { target: { value: 'Equipamentos de Escalada' } });

    const categoryInput = screen.getByPlaceholderText(/Ex: Compras, Viagem/i);
    fireEvent.change(categoryInput, { target: { value: 'Aventura' } });

    const submitBtn = screen.getByRole('button', { name: 'Criar Lista' });
    fireEvent.click(submitBtn);

    expect(handleSubmit).toHaveBeenCalledWith({
      title: 'Equipamentos de Escalada',
      category: 'Aventura',
      visibility: 'personal',
      notes: '',
      isFeatured: false,
      eventId: undefined,
    });
  });
});
