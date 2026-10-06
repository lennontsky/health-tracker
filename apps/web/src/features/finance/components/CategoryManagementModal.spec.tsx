// @vitest-environment jsdom
import { render, screen, cleanup, fireEvent } from '@testing-library/react';
import { describe, it, expect, vi, afterEach } from 'vitest';
import { CategoryManagementModal } from './CategoryManagementModal';
import type { FinanceCategory } from '../types';

const mockCategories: FinanceCategory[] = [
  { id: 'cat-alimentacao', name: 'Alimentação', color: 'amber', icon: 'Utensils', type: 'expense', isDefault: true },
  { id: 'cat-moradia', name: 'Moradia', color: 'indigo', icon: 'Home', type: 'expense', isDefault: true },
  { id: 'cat-salario', name: 'Salário', color: 'emerald', icon: 'Briefcase', type: 'income', isDefault: true },
  { id: 'cat-freelance', name: 'Freelance', color: 'sky', icon: 'Laptop', type: 'income', isDefault: true },
];

describe('CategoryManagementModal', () => {
  afterEach(() => {
    cleanup();
    vi.clearAllMocks();
  });

  it('deve listar categorias de despesa por padrão e permitir alternar para receitas', () => {
    const onAddCategory = vi.fn();
    const onClose = vi.fn();

    render(
      <CategoryManagementModal
        open={true}
        onClose={onClose}
        categories={mockCategories}
        onAddCategory={onAddCategory}
      />
    );

    // Contadores nas abas
    expect(screen.getByRole('button', { name: /despesas \(2\)/i })).toBeDefined();
    expect(screen.getByRole('button', { name: /receitas \(2\)/i })).toBeDefined();

    // Na aba de despesas:
    expect(screen.getByText('Alimentação')).toBeDefined();
    expect(screen.getByText('Moradia')).toBeDefined();
    expect(screen.queryByText('Salário')).toBeNull();
    expect(screen.queryByText('Freelance')).toBeNull();

    // Alterna para aba de receitas
    fireEvent.click(screen.getByRole('button', { name: /receitas \(2\)/i }));

    // Na aba de receitas:
    expect(screen.getByText('Salário')).toBeDefined();
    expect(screen.getByText('Freelance')).toBeDefined();
    expect(screen.queryByText('Alimentação')).toBeNull();
    expect(screen.queryByText('Moradia')).toBeNull();
  });

  it('deve adicionar categoria de despesa com o tipo expense', () => {
    const onAddCategory = vi.fn();
    const onClose = vi.fn();

    render(
      <CategoryManagementModal
        open={true}
        onClose={onClose}
        categories={mockCategories}
        onAddCategory={onAddCategory}
      />
    );

    const inputName = screen.getByPlaceholderText('Ex: 🚗 Veículo, 🎓 Cursos, ☕ Cafés');
    fireEvent.change(inputName, { target: { value: 'Educação' } });

    fireEvent.click(screen.getByRole('button', { name: /adicionar categoria de despesa/i }));

    expect(onAddCategory).toHaveBeenCalledTimes(1);
    expect(onAddCategory).toHaveBeenCalledWith('Educação', 'indigo', 'expense');
  });

  it('deve adicionar categoria de receita com o tipo income ao estar na aba de receitas', () => {
    const onAddCategory = vi.fn();
    const onClose = vi.fn();

    render(
      <CategoryManagementModal
        open={true}
        onClose={onClose}
        categories={mockCategories}
        onAddCategory={onAddCategory}
      />
    );

    // Muda para receitas
    fireEvent.click(screen.getByRole('button', { name: /receitas \(2\)/i }));

    const inputName = screen.getByPlaceholderText('Ex: 💼 Consultoria, 📈 Dividendos, 🎁 Presente');
    fireEvent.change(inputName, { target: { value: 'Dividendos' } });

    fireEvent.click(screen.getByRole('button', { name: /adicionar categoria de receita/i }));

    expect(onAddCategory).toHaveBeenCalledTimes(1);
    expect(onAddCategory).toHaveBeenCalledWith('Dividendos', 'indigo', 'income');
  });
});
