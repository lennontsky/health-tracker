// @vitest-environment jsdom
import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { MemoryRouter } from 'react-router-dom';
import { FinancePage } from './FinancePage';
import { FINANCE_TRACKER_URL } from '../features/finance/components/BoardedUpFinanceOverlay';

vi.mock('../features/family/hooks/useFamily', () => ({
  useFamily: () => ({
    data: { members: [], dependents: [] },
  }),
}));

vi.mock('../features/finance/hooks/useFinance', () => ({
  useFinance: () => ({
    categories: [],
    expenseCategories: [],
    personalIncomeCategories: [],
    transactions: [],
    recurringBills: [],
    debts: [],
    amortizationSchedule: [],
    budgetCaps: {},
    plannedIncome: 0,
    totalBudgetCaps: 0,
    plannedSavings: 0,
    totalIncome: 0,
    totalExpenses: 0,
    totalWithdrawals: 0,
    balance: 0,
    pendingBillsCount: 0,
    pendingBillsAmount: 0,
    categoryExpenses: {},
    addTransaction: vi.fn(),
    withdrawToPersonal: vi.fn(),
    deleteTransaction: vi.fn(),
    addCategory: vi.fn(),
    updateBudgetCap: vi.fn(),
    setPlannedIncome: vi.fn(),
    addRecurringBill: vi.fn(),
    deleteRecurringBill: vi.fn(),
    toggleSkipRecurringBill: vi.fn(),
    payRecurringBill: vi.fn(),
    addDebt: vi.fn(),
    deleteDebt: vi.fn(),
    payDebtInstallment: vi.fn(),
    updateDebtPaymentDate: vi.fn(),
    resetToDefaults: vi.fn(),
    exportSpreadsheet: vi.fn(),
    importSpreadsheet: vi.fn(),
  }),
}));

describe('FinancePage (Boarded-up migration notice)', () => {
  afterEach(() => {
    cleanup();
  });

  const renderPage = () =>
    render(
      <MemoryRouter>
        <FinancePage />
      </MemoryRouter>,
    );

  it('renderiza o aviso de mudança, badge e link externo para o Finance Tracker', () => {
    renderPage();

    expect(
      screen.getByRole('heading', {
        level: 1,
        name: 'O Financeiro ganhou casa própria!',
      }),
    ).toBeTruthy();
    expect(screen.getByText(/Mudamos de endereço/i)).toBeTruthy();

    const externalLink = screen.getByRole('link', {
      name: /Ir para o Finance Tracker/i,
    });
    expect(externalLink.getAttribute('href')).toBe(FINANCE_TRACKER_URL);
    expect(externalLink.getAttribute('target')).toBe('_blank');
    expect(externalLink.getAttribute('rel')).toBe('noopener noreferrer');
  });

  it('exibe as 10 tábuas de madeira open source intactas e isola a vitrine legada', () => {
    renderPage();

    const boardsContainer = screen.getByTestId('finance-wooden-boards');
    const boardImages = boardsContainer.querySelectorAll('img');
    expect(boardImages.length).toBe(10);

    for (const img of boardImages) {
      expect(img.getAttribute('src')).toMatch(/^\/boards\/plank-(hinoki|raw)-\d+\.jpg$/);
    }

    const wrappers = boardsContainer.querySelectorAll('[data-board-dropped]');
    expect(wrappers.length).toBe(10);
    for (const wrapper of wrappers) {
      expect(wrapper.getAttribute('data-board-dropped')).toBe('false');
    }

    const backdrop = screen.getByTestId('finance-legacy-backdrop');
    expect(backdrop.getAttribute('aria-hidden')).toBe('true');
    expect(backdrop.getAttribute('data-blurred')).toBe('false');
    expect(backdrop.hasAttribute('inert')).toBe(true);
  });

  it('derruba as tábuas uma por uma, aplica blur total no final e permite pregar tudo de volta', () => {
    renderPage();

    expect(screen.queryByRole('status')).toBeNull();

    const boardsContainer = screen.getByTestId('finance-wooden-boards');
    const backdrop = screen.getByTestId('finance-legacy-backdrop');
    const knockBtn = screen.getByRole('button', { name: /Bater na madeira/i });

    // 1º clique: cai 1 tábua
    fireEvent.click(knockBtn);
    expect(boardsContainer.querySelectorAll('[data-board-dropped="true"]').length).toBe(1);
    expect(boardsContainer.querySelectorAll('.ht-plank-fall').length).toBe(1);
    const firstMessage = screen.getByRole('status').textContent;
    expect(firstMessage).toBeTruthy();

    // 2º clique: caem 2 tábuas e mensagem muda
    fireEvent.click(knockBtn);
    expect(boardsContainer.querySelectorAll('[data-board-dropped="true"]').length).toBe(2);
    const secondMessage = screen.getByRole('status').textContent;
    expect(secondMessage).toBeTruthy();
    expect(secondMessage).not.toBe(firstMessage);
    expect(backdrop.getAttribute('data-blurred')).toBe('false');

    // Demais cliques até derrubar todas as 10 tábuas
    for (let i = 2; i < 10; i++) {
      fireEvent.click(knockBtn);
    }

    expect(boardsContainer.querySelectorAll('[data-board-dropped="true"]').length).toBe(10);
    expect(backdrop.getAttribute('data-blurred')).toBe('true');
    expect(backdrop.className).toContain('blur-md');
    expect(screen.getByRole('status').textContent).toMatch(/borramos tudo/i);

    // Botão muda para "Pregar tudo de volta" e restaura estado inicial
    const resetBtn = screen.getByRole('button', { name: /Pregar tudo de volta/i });
    fireEvent.click(resetBtn);

    expect(boardsContainer.querySelectorAll('[data-board-dropped="false"]').length).toBe(10);
    expect(boardsContainer.querySelectorAll('[data-board-dropped="true"]').length).toBe(0);
    expect(backdrop.getAttribute('data-blurred')).toBe('false');
    expect(screen.getByRole('button', { name: /Bater na madeira/i })).toBeTruthy();
  });

  it('exibe link interno para Configurações para acesso ao backup local', () => {
    renderPage();

    const settingsLink = screen.getByRole('link', { name: 'Configurações' });
    expect(settingsLink.getAttribute('href')).toBe('/configuracoes');
  });
});
