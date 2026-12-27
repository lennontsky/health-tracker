// @vitest-environment jsdom
import { render, screen, cleanup, fireEvent } from '@testing-library/react';
import { describe, it, expect, vi, afterEach } from 'vitest';
import { QuickTransactionModal } from './QuickTransactionModal';
import type { FinanceCategory } from '../types';

const mockCategories: FinanceCategory[] = [
  { id: 'cat-alimentacao', name: 'Alimentação', color: 'amber', icon: 'Utensils', type: 'expense', isDefault: true },
  { id: 'cat-moradia', name: 'Moradia', color: 'indigo', icon: 'Home', type: 'expense', isDefault: true },
  { id: 'cat-salario', name: 'Salário', color: 'emerald', icon: 'Briefcase', type: 'income', isDefault: true },
  { id: 'cat-freelance', name: 'Freelance', color: 'sky', icon: 'Laptop', type: 'income', isDefault: true },
];

const mockFamilyMembers = [
  { id: 'user-1', name: 'Member B' },
  { id: 'user-2', name: 'Member C' },
];

const mockFamilyDependents: { id: string; name: string; type: 'child' | 'pet' }[] = [
  { id: 'dep-1', name: 'Nina', type: 'child' },
  { id: 'dep-2', name: 'Rex', type: 'pet' },
];

describe('QuickTransactionModal', () => {
  afterEach(() => {
    cleanup();
    vi.clearAllMocks();
  });

  it('deve renderizar modal de despesa por padrão com todos os campos visíveis', () => {
    const onSave = vi.fn();
    const onClose = vi.fn();

    render(
      <QuickTransactionModal
        open={true}
        onClose={onClose}
        categories={mockCategories}
        familyMembers={mockFamilyMembers}
        familyDependents={mockFamilyDependents}
        onSave={onSave}
      />
    );

    // Título e abas
    expect(screen.getByRole('heading', { name: /lançar despesa/i })).toBeDefined();
    expect(screen.getByRole('button', { name: /- despesa/i })).toBeDefined();
    expect(screen.getByRole('button', { name: /\+ receita/i })).toBeDefined();

    // Campos básicos
    expect(screen.getByPlaceholderText('0,00')).toBeDefined();
    expect(screen.getByPlaceholderText('Ex: Padaria, Farmácia')).toBeDefined();
    expect(screen.getByText('Data')).toBeDefined();

    // Categorias de despesa presentes, categorias de receita ausentes
    expect(screen.getByRole('button', { name: 'Alimentação' })).toBeDefined();
    expect(screen.getByRole('button', { name: 'Moradia' })).toBeDefined();
    expect(screen.queryByRole('button', { name: 'Salário' })).toBeNull();
    expect(screen.queryByRole('button', { name: 'Freelance' })).toBeNull();

    // Campos específicos de despesa visíveis
    expect(screen.getByText('Quem realizou?')).toBeDefined();
    expect(screen.getByText('Forma de Pagamento')).toBeDefined();
    expect(screen.getByText('Vínculo Específico (Opcional)')).toBeDefined();
    expect(screen.getByRole('button', { name: /salvar despesa/i })).toBeDefined();
  });

  it('ao alternar para a aba de Receita, deve ocultar Quem realizou, Forma de Pagamento e Vínculo', () => {
    const onSave = vi.fn();
    const onClose = vi.fn();

    render(
      <QuickTransactionModal
        open={true}
        onClose={onClose}
        categories={mockCategories}
        familyMembers={mockFamilyMembers}
        familyDependents={mockFamilyDependents}
        onSave={onSave}
      />
    );

    // Clica na aba + Receita
    fireEvent.click(screen.getByRole('button', { name: /\+ receita/i }));

    // Título atualizado
    expect(screen.getByRole('heading', { name: /lançar receita/i })).toBeDefined();

    // Categorias de receita presentes, categorias de despesa ausentes
    expect(screen.getByRole('button', { name: 'Salário' })).toBeDefined();
    expect(screen.getByRole('button', { name: 'Freelance' })).toBeDefined();
    expect(screen.queryByRole('button', { name: 'Alimentação' })).toBeNull();
    expect(screen.queryByRole('button', { name: 'Moradia' })).toBeNull();

    // Campos omitidos na receita
    expect(screen.queryByText('Quem realizou?')).toBeNull();
    expect(screen.queryByText('Forma de Pagamento')).toBeNull();
    expect(screen.queryByText('Vínculo Específico (Opcional)')).toBeNull();

    // Campos essenciais mantidos
    expect(screen.getByPlaceholderText('0,00')).toBeDefined();
    expect(screen.getByPlaceholderText('Ex: Salário, Freelance')).toBeDefined();
    expect(screen.getByText('Data')).toBeDefined();
    expect(screen.getByRole('button', { name: /salvar receita/i })).toBeDefined();
  });

  it('deve submeter uma receita com valores default de autor e forma de pagamento transparente', () => {
    const onSave = vi.fn();
    const onClose = vi.fn();

    render(
      <QuickTransactionModal
        open={true}
        onClose={onClose}
        categories={mockCategories}
        familyMembers={mockFamilyMembers}
        familyDependents={mockFamilyDependents}
        onSave={onSave}
      />
    );

    // Muda para receita
    fireEvent.click(screen.getByRole('button', { name: /\+ receita/i }));

    // Preenche valor e descrição
    fireEvent.change(screen.getByPlaceholderText('0,00'), { target: { value: '2500,00' } });
    fireEvent.change(screen.getByPlaceholderText('Ex: Salário, Freelance'), { target: { value: 'Salário Mensal' } });

    // Clica em Salvar Receita
    fireEvent.click(screen.getByRole('button', { name: /salvar receita/i }));

    expect(onSave).toHaveBeenCalledTimes(1);
    const savedData = onSave.mock.calls[0][0];

    expect(savedData.type).toBe('income');
    expect(savedData.amount).toBe(250000); // 2500,00 em centavos
    expect(savedData.description).toBe('Salário Mensal');
    expect(savedData.categoryId).toBe('cat-salario');
    expect(savedData.author).toBe('');
    expect(savedData.paymentMethod).toBe('pix');
    expect(savedData.subjectId).toBeUndefined();
    expect(savedData.subjectName).toBeUndefined();
    expect(savedData.transactionDate).toBeDefined();
    expect(onClose).toHaveBeenCalledTimes(1);
  });

  it('deve submeter uma despesa com vínculo a dependente', () => {
    const onSave = vi.fn();
    const onClose = vi.fn();

    render(
      <QuickTransactionModal
        open={true}
        onClose={onClose}
        categories={mockCategories}
        familyMembers={mockFamilyMembers}
        familyDependents={mockFamilyDependents}
        onSave={onSave}
      />
    );

    // Preenche despesa
    fireEvent.change(screen.getByPlaceholderText('0,00'), { target: { value: '150,00' } });
    fireEvent.change(screen.getByPlaceholderText('Ex: Padaria, Farmácia'), { target: { value: 'Ração Especial' } });

    // Seleciona categoria Moradia
    fireEvent.click(screen.getByRole('button', { name: 'Moradia' }));

    // Seleciona vínculo ao pet Rex
    const selectSubject = screen.getByText('🏠 Despesa Geral da Família').closest('select')!;
    fireEvent.change(selectSubject, { target: { value: 'dep:dep-2' } });

    // Salvar Despesa
    fireEvent.click(screen.getByRole('button', { name: /salvar despesa/i }));

    expect(onSave).toHaveBeenCalledTimes(1);
    const savedData = onSave.mock.calls[0][0];

    expect(savedData.type).toBe('expense');
    expect(savedData.amount).toBe(15000);
    expect(savedData.description).toBe('Ração Especial');
    expect(savedData.categoryId).toBe('cat-moradia');
    expect(savedData.subjectId).toBe('dep-2');
    expect(savedData.subjectName).toBe('🐾 Rex');
    expect(onClose).toHaveBeenCalledTimes(1);
  });
});
