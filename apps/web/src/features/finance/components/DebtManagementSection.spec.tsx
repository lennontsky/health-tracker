// @vitest-environment jsdom
import { afterEach, describe, expect, it, vi } from 'vitest';
import { fireEvent, render, screen, cleanup } from '@testing-library/react';
import { DebtManagementSection } from './DebtManagementSection';
import type { FinanceCategory, FinanceDebt } from '../types';

vi.mock('../../../contexts/ThemeContext', () => ({
  useTheme: () => ({ theme: 'light', toggleTheme: vi.fn(), setTheme: vi.fn() }),
}));

vi.mock('recharts', async () => {
  const actual = await vi.importActual<typeof import('recharts')>('recharts');
  return {
    ...actual,
    ResponsiveContainer: ({ children }: { children: React.ReactNode }) => (
      <div data-testid="recharts-responsive-container">{children}</div>
    ),
  };
});

const mockCategories: FinanceCategory[] = [
  {
    id: 'cat-moradia',
    name: 'Moradia & Contas',
    color: 'indigo',
    icon: 'Home',
    type: 'expense',
    isDefault: true,
  },
];

const mockDebt: FinanceDebt = {
  id: 'debt-1',
  title: 'Financiamento Automóvel',
  creditor: 'Itaú',
  categoryId: 'cat-moradia',
  installmentAmount: 150000, // R$ 1.500,00
  totalInstallments: 24,
  paidInstallments: 6,
  startMonthYear: '2026-04',
  dueDay: 10,
  isActive: true,
  totalAmount: 3600000, // R$ 36.000,00
  amortizedAmount: 900000, // R$ 9.000,00
  remainingBalance: 2700000, // R$ 27.000,00
  remainingInstallments: 18,
  progressPercentage: 25,
  currentInstallmentInMonth: 7,
  isProjectedInMonth: true,
  statusInMonth: 'pending',
  paidAmountInMonth: undefined,
};

describe('DebtManagementSection', () => {
  afterEach(() => {
    cleanup();
    vi.clearAllMocks();
  });

  it('deve exibir KPIs de saldo devedor, amortizado, gráfico e card da dívida', () => {
    render(
      <DebtManagementSection
        debts={[mockDebt]}
        categories={mockCategories}
        selectedMonthYear="2026-10"
        amortizationSchedule={[
          {
            monthYear: '2026-10',
            label: 'Out/26',
            installmentsTotal: 150000,
            remainingBalance: 2550000,
            activeDebtsCount: 1,
          },
        ]}
        onAddDebt={vi.fn()}
        onDeleteDebt={vi.fn()}
        onPayInstallment={vi.fn()}
      />,
    );

    expect(screen.getByText('Financiamento Automóvel')).toBeTruthy();
    expect(screen.getByText('Itaú')).toBeTruthy();
    expect(screen.getByText(/Progresso: 6\/24 parcelas pagas \(25%\)/i)).toBeTruthy();
    expect(screen.getByTestId('debt-amortization-chart')).toBeTruthy();
  });

  it('deve abrir o modal de nova dívida e submeter os dados corretamente', () => {
    const onAddDebt = vi.fn();
    render(
      <DebtManagementSection
        debts={[]}
        categories={mockCategories}
        selectedMonthYear="2026-10"
        amortizationSchedule={[]}
        onAddDebt={onAddDebt}
        onDeleteDebt={vi.fn()}
        onPayInstallment={vi.fn()}
      />,
    );

    fireEvent.click(screen.getByTestId('open-add-debt-modal-btn'));

    fireEvent.change(screen.getByTestId('debt-title-input'), {
      target: { value: 'Notebook MacBook' },
    });
    fireEvent.change(screen.getByTestId('debt-creditor-input'), {
      target: { value: 'Nubank' },
    });
    fireEvent.change(screen.getByTestId('debt-amount-input'), {
      target: { value: '850,00' },
    });
    fireEvent.change(screen.getByTestId('debt-total-installments-input'), {
      target: { value: '10' },
    });
    fireEvent.change(screen.getByTestId('debt-paid-installments-input'), {
      target: { value: '2' },
    });

    fireEvent.click(screen.getByTestId('submit-debt-btn'));

    expect(onAddDebt).toHaveBeenCalledWith(
      expect.objectContaining({
        title: 'Notebook MacBook',
        creditor: 'Nubank',
        categoryId: 'cat-moradia',
        installmentAmount: 85000,
        totalInstallments: 10,
        paidInstallments: 2,
      }),
    );
  });

  it('deve permitir quitar a parcela pendente do mês', () => {
    const onPayInstallment = vi.fn();
    render(
      <DebtManagementSection
        debts={[mockDebt]}
        categories={mockCategories}
        selectedMonthYear="2026-10"
        amortizationSchedule={[]}
        onAddDebt={vi.fn()}
        onDeleteDebt={vi.fn()}
        onPayInstallment={onPayInstallment}
      />,
    );

    fireEvent.click(screen.getByTestId('pay-debt-btn-debt-1'));
    fireEvent.click(screen.getByTestId('confirm-pay-debt-btn'));

    expect(onPayInstallment).toHaveBeenCalledWith('debt-1', 150000, 'Eu Zinho', 'pix');
  });
});
