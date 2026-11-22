// @vitest-environment jsdom
import { render, screen, cleanup } from '@testing-library/react';
import { describe, it, expect, vi, afterEach } from 'vitest';
import { TransactionHistory } from './TransactionHistory';
import type { FinanceCategory, FinanceTransaction } from '../types';

const mockCategories: FinanceCategory[] = [
  { id: 'cat-alimentacao', name: 'Alimentação', color: 'amber', icon: 'Utensils', type: 'expense', isDefault: true },
  { id: 'cat-moradia', name: 'Moradia', color: 'indigo', icon: 'Home', type: 'expense', isDefault: true },
  { id: 'cat-salario', name: 'Salário', color: 'emerald', icon: 'Briefcase', type: 'income', isDefault: true },
  { id: 'cat-freelance', name: 'Freelance / Extra', color: 'sky', icon: 'Laptop', type: 'income', isDefault: true },
];

const mockTransactions: FinanceTransaction[] = [
  {
    id: 'tx-1',
    type: 'expense',
    amount: 5000,
    description: 'Mercado Semanal',
    categoryId: 'cat-alimentacao',
    author: 'Eu Zinho',
    authorName: 'Eu Zinho',
    paymentMethod: 'pix',
    transactionDate: '2026-10-05T12:00:00.000Z',
    createdAt: '2026-10-05T12:00:00.000Z',
  },
  {
    id: 'tx-2',
    type: 'income',
    amount: 350000,
    description: 'Salário',
    categoryId: 'cat-salario',
    author: 'Eu Zinho', // Mesmo se vier preenchido de legado/fallback
    authorName: 'Eu Zinho',
    paymentMethod: 'pix',
    transactionDate: '2026-10-05T12:00:00.000Z',
    createdAt: '2026-10-05T12:00:00.000Z',
  },
  {
    id: 'tx-3',
    type: 'income',
    amount: 120000,
    description: 'Projeto Website',
    categoryId: 'cat-freelance',
    paymentMethod: 'pix',
    transactionDate: '2026-10-05T12:00:00.000Z',
    createdAt: '2026-10-05T12:00:00.000Z',
  },
];

describe('TransactionHistory', () => {
  afterEach(() => {
    cleanup();
    vi.clearAllMocks();
  });

  it('deve exibir todos os detalhes para transações de despesa (categoria, forma de pagamento e autor)', () => {
    const onDelete = vi.fn();

    render(
      <TransactionHistory
        transactions={mockTransactions}
        categories={mockCategories}
        onDeleteTransaction={onDelete}
      />
    );

    expect(screen.getByText('Mercado Semanal')).toBeDefined();
    expect(screen.getByText('Alimentação')).toBeDefined();
    expect(screen.getByText(/pix/i)).toBeDefined();
    expect(screen.getByText('por Eu Zinho')).toBeDefined();
    expect(screen.getByText(/-.*50,00/)).toBeDefined();
  });

  it('não deve exibir forma de pagamento, nem autor, nem tag de despesa em transações de receita', () => {
    const onDelete = vi.fn();

    render(
      <TransactionHistory
        transactions={mockTransactions}
        categories={mockCategories}
        onDeleteTransaction={onDelete}
      />
    );

    // O lançamento Salário deve ter apenas data e valor, sem Pix nem autor
    expect(screen.getByText('Salário')).toBeDefined();
    expect(screen.getByText(/\+.*3\.500,00/)).toBeDefined();

    // Como tx-2 tem descrição 'Salário' e categoria 'Salário', não deve repetir 'Salário' na segunda linha
    const salarioHeaders = screen.getAllByText('Salário');
    expect(salarioHeaders.length).toBe(1);

    // Para receita com categoria distinta (tx-3: 'Projeto Website' com categoria 'Freelance / Extra')
    expect(screen.getByText('Projeto Website')).toBeDefined();
    expect(screen.getByText('Freelance / Extra')).toBeDefined();
    expect(screen.getByText(/\+.*1\.200,00/)).toBeDefined();

    // Verifica que não existe 'por Eu Zinho' para a receita (apenas o único do Mercado Semanal)
    const authorElements = screen.getAllByText('por Eu Zinho');
    expect(authorElements.length).toBe(1); // Somente na despesa tx-1!

    // Verifica que 'pix' só aparece 1 vez (somente na despesa tx-1)
    const paymentElements = screen.getAllByText(/pix/i);
    expect(paymentElements.length).toBe(1);
  });

  it('deve exibir badge de Retirada PJ ↔ PF quando a transação possuir linkedTransactionId (Issue #270)', () => {
    const onDelete = vi.fn();

    render(
      <TransactionHistory
        scope="business"
        transactions={[
          {
            id: 'tx-pj-ret',
            type: 'expense',
            scope: 'business',
            linkedTransactionId: 'tx-pf-inc',
            amount: 1000000,
            description: 'Pró-labore Outubro',
            categoryId: 'cat-salario',
            paymentMethod: 'pix',
            transactionDate: '2026-10-10T12:00:00.000Z',
            createdAt: '2026-10-10T12:00:00.000Z',
          },
        ]}
        categories={mockCategories}
        onDeleteTransaction={onDelete}
      />,
    );

    expect(screen.getByText('Pró-labore Outubro')).toBeDefined();
    expect(screen.getByTestId('linked-withdrawal-badge')).toBeDefined();
    expect(screen.getByText('Retirada PJ ↔ PF')).toBeDefined();
  });
});
