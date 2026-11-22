// @vitest-environment jsdom
import { describe, it, expect, beforeEach, vi } from 'vitest';
import { renderHook, act } from '@testing-library/react';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import React from 'react';
import { useFinance } from './useFinance';

const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      retry: false,
    },
  },
});

const wrapper = ({ children }: { children: React.ReactNode }) =>
  React.createElement(QueryClientProvider, { client: queryClient }, children);

describe('useFinance', () => {
  beforeEach(() => {
    localStorage.clear();
    queryClient.clear();
    vi.restoreAllMocks();
  });

  it('deve inicializar com categorias padrão e listas vazias', () => {
    const { result } = renderHook(() => useFinance(), { wrapper });

    expect(result.current.categories.length).toBeGreaterThan(0);
    expect(result.current.expenseCategories.length).toBeGreaterThan(0);
    expect(result.current.incomeCategories.length).toBeGreaterThan(0);
    expect(result.current.expenseCategories.every((c) => (c.type || 'expense') === 'expense')).toBe(true);
    expect(result.current.incomeCategories.every((c) => c.type === 'income')).toBe(true);
    expect(result.current.transactions.length).toBe(0);
    expect(result.current.totalIncome).toBe(0);
    expect(result.current.totalExpenses).toBe(0);
    expect(result.current.balance).toBe(0);
    expect(result.current.totalBudgetCaps).toBe(0);
  });

  it('deve adicionar uma nova despesa corretamente', () => {
    const { result } = renderHook(() => useFinance(), { wrapper });

    act(() => {
      result.current.addTransaction({
        type: 'expense',
        amount: 5000, // R$ 50,00
        description: 'Cafeteria',
        categoryId: 'cat-alimentacao',
        author: 'Eu Zinho',
        paymentMethod: 'pix',
      });
    });

    expect(result.current.totalExpenses).toBe(5000);
    expect(result.current.transactions[0].description).toBe('Cafeteria');
    expect(result.current.transactions[0].author).toBe('Eu Zinho');
  });

  it('deve adicionar uma nova receita corretamente', () => {
    const { result } = renderHook(() => useFinance(), { wrapper });

    act(() => {
      result.current.addTransaction({
        type: 'income',
        amount: 100000, // R$ 1.000,00
        description: 'Bônus',
        categoryId: 'cat-familia',
        author: 'Amor Zinho',
        paymentMethod: 'pix',
      });
    });

    expect(result.current.totalIncome).toBe(100000);
    expect(result.current.transactions[0].description).toBe('Bônus');
  });

  it('deve marcar conta fixa como paga e gerar despesa no extrato', () => {
    const { result } = renderHook(() => useFinance(), { wrapper });

    let billId = '';
    act(() => {
      const b = result.current.addRecurringBill('Internet Fibra', 'cat-moradia', 13990, 15);
      billId = b.id;
    });

    act(() => {
      result.current.payRecurringBill(billId, 13990, 'Eu Zinho', 'pix');
    });

    const updatedBill = result.current.recurringBills.find((b) => b.id === billId);
    expect(updatedBill?.status).toBe('paid');
    expect(updatedBill?.paidAmount).toBe(13990);

    // Deve constar no extrato
    expect(result.current.transactions[0].description).toContain('Internet Fibra');
  });

  it('deve cadastrar uma nova categoria personalizada', () => {
    const { result } = renderHook(() => useFinance(), { wrapper });

    act(() => {
      result.current.addCategory('Cursos & Livros', 'indigo', 'Book', 'expense');
      result.current.addCategory('Dividendos FIIs', 'emerald', 'TrendingUp', 'income');
    });

    const novaDespesa = result.current.categories.find((c) => c.name === 'Cursos & Livros');
    expect(novaDespesa).toBeDefined();
    expect(novaDespesa?.color).toBe('indigo');
    expect(novaDespesa?.type).toBe('expense');
    expect(result.current.expenseCategories.some((c) => c.name === 'Cursos & Livros')).toBe(true);

    const novaReceita = result.current.categories.find((c) => c.name === 'Dividendos FIIs');
    expect(novaReceita).toBeDefined();
    expect(novaReceita?.color).toBe('emerald');
    expect(novaReceita?.type).toBe('income');
    expect(result.current.incomeCategories.some((c) => c.name === 'Dividendos FIIs')).toBe(true);
  });

  it('deve atualizar o teto orçamentário de uma categoria', () => {
    const { result } = renderHook(() => useFinance(), { wrapper });

    act(() => {
      result.current.updateBudgetCap('cat-pets', 80000); // R$ 800,00
    });

    expect(result.current.budgetCaps['cat-pets']).toBe(80000);
  });

  it('deve atualizar o planejamento orçamentário completo (renda e tetos)', () => {
    const { result } = renderHook(() => useFinance(), { wrapper });

    act(() => {
      result.current.updatePlannedBudget(1000000, {
        'cat-moradia': 300000,
        'cat-alimentacao': 250000,
      });
    });

    expect(result.current.plannedIncome).toBe(1000000);
    expect(result.current.budgetCaps['cat-moradia']).toBe(300000);
    expect(result.current.totalBudgetCaps).toBe(550000);
    expect(result.current.plannedSavings).toBe(450000);
  });

  it('deve adicionar e deletar uma conta fixa associada a uma categoria', () => {
    const { result } = renderHook(() => useFinance(), { wrapper });

    let createdBillId = '';
    act(() => {
      const bill = result.current.addRecurringBill('Seguro Casa', 'cat-moradia', 15000, 12);
      createdBillId = bill.id;
    });

    expect(result.current.recurringBills.some((b) => b.id === createdBillId)).toBe(true);

    act(() => {
      result.current.deleteRecurringBill(createdBillId);
    });

    expect(result.current.recurringBills.some((b) => b.id === createdBillId)).toBe(false);
  });

  it('deve calcular Saldo Disponível deduzindo despesas e contas a vencer da renda prevista', () => {
    const { result } = renderHook(() => useFinance(), { wrapper });

    act(() => {
      // Define renda prevista de R$ 5.000,00
      result.current.setPlannedIncome(500000);
      // Adiciona conta fixa a vencer de R$ 1.500,00
      result.current.addRecurringBill('Aluguel', 'cat-moradia', 150000, 10);
      // Adiciona despesa realizada de R$ 500,00
      result.current.addTransaction({
        type: 'expense',
        amount: 50000,
        description: 'Supermercado',
        categoryId: 'cat-alimentacao',
        author: 'Eu Zinho',
        paymentMethod: 'pix',
      });
    });

    expect(result.current.plannedIncome).toBe(500000);
    expect(result.current.totalExpenses).toBe(50000);
    expect(result.current.pendingBillsAmount).toBe(150000);
    // Saldo Disponível = 500.000 - 50.000 - 150.000 = 300.000 (R$ 3.000,00)
    expect(result.current.balance).toBe(300000);
    // Fluxo de caixa estrito em conta = 0 - 50.000 = -50.000
    expect(result.current.cashFlowBalance).toBe(-50000);
  });

  it('deve cadastrar dívida/parcelamento, projetar parcela no mês e gerar amortização de 12 meses', () => {
    const { result } = renderHook(() => useFinance('2026-10'), { wrapper });

    act(() => {
      result.current.addDebt({
        title: 'Notebook Dell',
        creditor: 'Nubank',
        categoryId: 'cat-lazer',
        installmentAmount: 50000, // R$ 500,00
        totalInstallments: 10,
        paidInstallments: 2,
        startMonthYear: '2026-08', // Ago=1, Set=2, Out=3
        dueDay: 15,
      });
    });

    expect(result.current.debts).toHaveLength(1);
    const debt = result.current.debts[0];
    expect(debt.currentInstallmentInMonth).toBe(3);
    expect(debt.isProjectedInMonth).toBe(true);
    expect(debt.statusInMonth).toBe('pending');
    expect(debt.totalAmount).toBe(500000);
    expect(debt.amortizedAmount).toBe(100000);
    expect(debt.remainingBalance).toBe(400000);
    expect(debt.progressPercentage).toBe(20);
    expect(result.current.pendingDebtsAmount).toBe(50000);
    expect(result.current.amortizationSchedule).toHaveLength(12);
    expect(result.current.amortizationSchedule[0].installmentsTotal).toBe(50000);
  });

  it('deve quitar parcela da dívida no mês e registrar despesa vinculada no extrato', () => {
    const { result } = renderHook(() => useFinance('2026-10'), { wrapper });

    let debtId = '';
    act(() => {
      const created = result.current.addDebt({
        title: 'Empréstimo Reforma',
        creditor: 'Itaú',
        categoryId: 'cat-moradia',
        installmentAmount: 120000,
        totalInstallments: 12,
        paidInstallments: 0,
        startMonthYear: '2026-10',
        dueDay: 10,
      });
      debtId = created.id;
    });

    act(() => {
      result.current.payDebtInstallment(debtId, 120000, 'Eu Zinho', 'pix', '2026-10-02');
    });

    const updatedDebt = result.current.debts.find((d) => d.id === debtId);
    expect(updatedDebt?.paidInstallments).toBe(1);
    expect(updatedDebt?.statusInMonth).toBe('paid');
    expect(updatedDebt?.paidAtInMonth).toBe('2026-10-02T12:00:00.000Z');
    expect(result.current.transactions[0].debtId).toBe(debtId);
    expect(result.current.transactions[0].transactionDate).toBe('2026-10-02T12:00:00.000Z');
    expect(result.current.transactions[0].description).toContain('Empréstimo Reforma - Parcela 1/12');

    const txId = result.current.transactions[0].id;
    act(() => {
      result.current.updateDebtPaymentDate(debtId, txId, '2026-10-05');
    });

    expect(result.current.transactions[0].transactionDate).toBe('2026-10-05T12:00:00.000Z');
    const debtAfterDateEdit = result.current.debts.find((d) => d.id === debtId);
    expect(debtAfterDateEdit?.paidAtInMonth).toBe('2026-10-05T12:00:00.000Z');
    expect(debtAfterDateEdit?.payments?.[0].paidAt).toBe('2026-10-05T12:00:00.000Z');
  });

  it('deve importar e substituir dívidas via planilha localmente quando offline', async () => {
    const { result } = renderHook(() => useFinance('2026-10'), { wrapper });

    act(() => {
      result.current.addDebt({
        title: 'Dívida Antiga',
        creditor: 'Banco X',
        categoryId: 'cat-moradia',
        installmentAmount: 30000,
        totalInstallments: 6,
        paidInstallments: 1,
        startMonthYear: '2026-09',
        dueDay: 5,
      });
    });

    expect(result.current.debts).toHaveLength(1);

    await act(async () => {
      await result.current.importSpreadsheet({
        sheets: [
          {
            monthYear: '2026-10',
            debts: [
              {
                title: 'Financiamento Solar',
                creditor: 'BV Financeira',
                categoryName: 'Moradia & Contas',
                installmentAmount: 75000,
                currentInstallment: 4,
                totalInstallments: 24,
                dueDay: 20,
                status: 'paid',
              },
            ],
            rows: [],
          },
        ],
      });
    });

    expect(result.current.debts).toHaveLength(1);
    expect(result.current.debts[0].title).toBe('Financiamento Solar');
    expect(result.current.debts[0].creditor).toBe('BV Financeira');
    expect(result.current.debts[0].paidInstallments).toBe(4);
    expect(result.current.debts[0].startMonthYear).toBe('2026-07');
  });

  it('deve cadastrar dívida em modo livre (vaquinha) e amortizar valor avulso', () => {
    const { result } = renderHook(() => useFinance('2026-10'), { wrapper });

    let debtId = '';
    act(() => {
      const created = result.current.addDebt({
        title: 'Empréstimo Familiar',
        creditor: 'Chico',
        categoryId: 'cat-moradia',
        type: 'free',
        totalAmount: 300000, // R$ 3.000,00
        paidAmount: 50000, // R$ 500,00
        startMonthYear: '2026-10',
        dueDay: 15,
      });
      debtId = created.id;
    });

    const debt = result.current.debts.find((d) => d.id === debtId);
    expect(debt?.type).toBe('free');
    expect(debt?.totalAmount).toBe(300000);
    expect(debt?.amortizedAmount).toBe(50000);
    expect(debt?.remainingBalance).toBe(250000);
    expect(debt?.progressPercentage).toBe(17);
    expect(debt?.isProjectedInMonth).toBe(false);

    act(() => {
      result.current.payDebtInstallment(debtId, 100000, 'Eu Zinho', 'pix');
    });

    const updated = result.current.debts.find((d) => d.id === debtId);
    expect(updated?.paidAmount).toBe(150000);
    expect(updated?.amortizedAmount).toBe(150000);
    expect(updated?.remainingBalance).toBe(150000);
    expect(result.current.transactions[0].description).toContain('Empréstimo Familiar - Amortização avulsa (Chico)');
    expect(result.current.transactions[0].amount).toBe(100000);
  });

  it('deve desmarcar conta fixa no mês (toggleSkipRecurringBill) e excluí-la de contas pendentes', () => {
    const { result } = renderHook(() => useFinance('2026-10'), { wrapper });

    let billId = '';
    act(() => {
      const bill = result.current.addRecurringBill('Internet Fibra', 'cat-moradia', 15000, 10);
      billId = bill.id;
    });

    expect(result.current.recurringBills.find((b) => b.id === billId)?.skippedThisMonth).toBeFalsy();
    const initialPendingCount = result.current.pendingBillsCount;

    // Desmarcar conta no mês
    act(() => {
      result.current.toggleSkipRecurringBill(billId);
    });

    const billSkipped = result.current.recurringBills.find((b) => b.id === billId);
    expect(billSkipped?.skippedThisMonth).toBe(true);
    // A conta desmarcada não deve ser contabilizada como pendente
    expect(result.current.pendingBillsCount).toBe(initialPendingCount - 1);

    // Re-marcar conta no mês
    act(() => {
      result.current.toggleSkipRecurringBill(billId);
    });

    const billReenabled = result.current.recurringBills.find((b) => b.id === billId);
    expect(billReenabled?.skippedThisMonth).toBe(false);
    expect(result.current.pendingBillsCount).toBe(initialPendingCount);
  });

  it('deve isolar lançamentos PJ do escopo PF e registrar retirada PJ -> PF vinculada (Issue #270)', () => {
    const { result, rerender } = renderHook(
      ({ scope }: { scope: 'personal' | 'business' }) => useFinance('2026-10', scope),
      {
        wrapper,
        initialProps: { scope: 'business' as 'personal' | 'business' },
      },
    );

    // No escopo PJ deve listar categorias da empresa
    expect(result.current.categories.some((c) => c.name === 'Faturamento')).toBe(true);
    expect(result.current.categories.some((c) => c.name === 'Impostos')).toBe(true);
    expect(result.current.categories.some((c) => c.name === 'Retirada / Pró-labore')).toBe(true);

    // Lança faturamento e imposto na PJ
    act(() => {
      result.current.addTransaction({
        type: 'income',
        amount: 2000000, // R$ 20.000,00
        description: 'NF Consultoria',
        categoryId: 'cat-pj-faturamento',
        author: '',
        paymentMethod: 'pix',
      });
      result.current.addTransaction({
        type: 'expense',
        amount: 120000, // R$ 1.200,00
        description: 'DAS Simples',
        categoryId: 'cat-pj-impostos',
        author: '',
        paymentMethod: 'pix',
      });
    });

    expect(result.current.totalIncome).toBe(2000000);
    expect(result.current.totalExpenses).toBe(120000);
    expect(result.current.balance).toBe(1880000);

    // Realiza retirada PJ -> PF de R$ 10.000,00
    let withdrawalPair: ReturnType<typeof result.current.withdrawToPersonal> | undefined;
    act(() => {
      withdrawalPair = result.current.withdrawToPersonal({
        amount: 1000000,
        description: 'Pró-labore Outubro',
        paymentMethod: 'pix',
      });
    });

    expect(withdrawalPair?.businessTransaction.linkedTransactionId).toBe(
      withdrawalPair?.personalTransaction.id,
    );
    expect(result.current.totalExpenses).toBe(1120000); // 120k + 1.000k
    expect(result.current.totalWithdrawals).toBe(1000000);
    expect(result.current.balance).toBe(880000);

    // Ao alternar para o escopo PF, apenas a retirada de R$ 10.000,00 aparece como receita (faturamento e DAS não entram)
    rerender({ scope: 'personal' });
    expect(result.current.totalIncome).toBe(1000000);
    expect(result.current.totalExpenses).toBe(0);
    expect(result.current.transactions).toHaveLength(1);
    expect(result.current.transactions[0].description).toBe('Pró-labore Outubro');

    // Excluir a retirada na PF deve remover também a saída vinculada na PJ
    const pfTxId = result.current.transactions[0].id;
    act(() => {
      result.current.deleteTransaction(pfTxId);
    });
    expect(result.current.transactions).toHaveLength(0);

    rerender({ scope: 'business' });
    expect(result.current.totalWithdrawals).toBe(0);
    expect(result.current.totalExpenses).toBe(120000);
  });
});
