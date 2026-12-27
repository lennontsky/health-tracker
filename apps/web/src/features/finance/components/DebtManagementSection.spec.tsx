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
        familyMembers={[
          { id: 'm-1', displayName: 'Member B' },
          { id: 'm-2', displayName: 'Member C' },
        ]}
        onAddDebt={vi.fn()}
        onDeleteDebt={vi.fn()}
        onPayInstallment={onPayInstallment}
      />,
    );

    fireEvent.click(screen.getByTestId('pay-debt-btn-debt-1'));
    const authorSelect = screen.getByTestId('pay-debt-author-select') as HTMLSelectElement;
    expect(authorSelect.value).toBe('Member B');
    fireEvent.change(authorSelect, { target: { value: 'Member C' } });
    fireEvent.change(screen.getByTestId('pay-debt-date-input'), {
      target: { value: '2026-10-05' },
    });
    fireEvent.click(screen.getByTestId('confirm-pay-debt-btn'));

    expect(onPayInstallment).toHaveBeenCalledWith(
      'debt-1',
      150000,
      'Member C',
      'pix',
      '2026-10-05',
    );
  });

  it('deve alternar campos no modal para o modo livre (vaquinha) e cadastrar com sucesso', () => {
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

    // Alternar para modo livre
    fireEvent.change(screen.getByTestId('debt-type-select'), {
      target: { value: 'free' },
    });

    // A linha de parcelas não deve mais existir no DOM
    expect(screen.queryByTestId('debt-amount-input')).toBeNull();
    expect(screen.queryByTestId('debt-total-installments-input')).toBeNull();
    expect(screen.queryByTestId('debt-paid-installments-input')).toBeNull();

    // Os novos campos do modo livre devem existir
    expect(screen.getByTestId('debt-total-amount-input')).toBeTruthy();
    expect(screen.getByTestId('debt-paid-amount-input')).toBeTruthy();

    fireEvent.change(screen.getByTestId('debt-title-input'), {
      target: { value: 'Empréstimo Familiar' },
    });
    fireEvent.change(screen.getByTestId('debt-creditor-input'), {
      target: { value: 'Tio Beto' },
    });
    fireEvent.change(screen.getByTestId('debt-total-amount-input'), {
      target: { value: '2.500,00' },
    });
    fireEvent.change(screen.getByTestId('debt-paid-amount-input'), {
      target: { value: '500,00' },
    });

    fireEvent.click(screen.getByTestId('submit-debt-btn'));

    expect(onAddDebt).toHaveBeenCalledWith(
      expect.objectContaining({
        title: 'Empréstimo Familiar',
        creditor: 'Tio Beto',
        type: 'free',
        totalAmount: 250000,
        paidAmount: 50000,
        installmentAmount: 0,
        totalInstallments: 1,
        paidInstallments: 0,
      }),
    );
  });

  it('deve renderizar card no modo livre com barra financeira e permitir abater valor', () => {
    const onPayInstallment = vi.fn();
    const freeDebt: FinanceDebt = {
      id: 'debt-free-1',
      title: 'Vaquinha Viagem',
      creditor: 'Família',
      categoryId: 'cat-moradia',
      type: 'free',
      installmentAmount: 0,
      totalInstallments: 1,
      paidInstallments: 0,
      totalAmount: 100000, // R$ 1.000,00
      paidAmount: 25000, // R$ 250,00
      amortizedAmount: 25000,
      remainingBalance: 75000, // R$ 750,00
      progressPercentage: 25,
      startMonthYear: '2026-10',
      dueDay: 20,
      statusInMonth: 'pending',
    };

    render(
      <DebtManagementSection
        debts={[freeDebt]}
        categories={mockCategories}
        selectedMonthYear="2026-10"
        amortizationSchedule={[]}
        familyMembers={[{ id: 'm-1', displayName: 'Member B' }]}
        onAddDebt={vi.fn()}
        onDeleteDebt={vi.fn()}
        onPayInstallment={onPayInstallment}
      />,
    );

    expect(screen.getByText('Vaquinha Viagem')).toBeTruthy();
    expect(screen.getByText(/Progresso: R\$ 250,00 de R\$ 1\.000,00 pagos \(25%\)/i)).toBeTruthy();
    expect(screen.getByText(/Resta R\$ 750,00/i)).toBeTruthy();
    expect(screen.getByText('Amortização livre')).toBeTruthy();

    // Botão de abater valor
    const payBtn = screen.getByTestId('pay-debt-btn-debt-free-1');
    expect(payBtn.textContent).toBe('Abater Valor');
    fireEvent.click(payBtn);

    // No modal de quitação
    expect(screen.getByText(/Abater Valor da Dívida - Vaquinha Viagem/i)).toBeTruthy();
    fireEvent.click(screen.getByTestId('confirm-pay-debt-btn'));

    expect(onPayInstallment).toHaveBeenCalledWith(
      'debt-free-1',
      75000,
      'Member B',
      'pix',
      expect.stringMatching(/^\d{4}-\d{2}-\d{2}$/),
    );
  });
});
