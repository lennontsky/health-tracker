// @vitest-environment jsdom
import { describe, it, expect, beforeEach, vi } from 'vitest';
import { renderHook, act } from '@testing-library/react';
import { useFinance } from './useFinance';

describe('useFinance', () => {
  beforeEach(() => {
    localStorage.clear();
    vi.restoreAllMocks();
  });

  it('deve inicializar com categorias e transações padrão', () => {
    const { result } = renderHook(() => useFinance());

    expect(result.current.categories.length).toBeGreaterThan(0);
    expect(result.current.transactions.length).toBeGreaterThan(0);
    expect(result.current.totalIncome).toBeGreaterThan(0);
    expect(result.current.totalExpenses).toBeGreaterThan(0);
    expect(result.current.balance).toBe(result.current.totalIncome - result.current.totalExpenses);
  });

  it('deve adicionar uma nova despesa corretamente', () => {
    const { result } = renderHook(() => useFinance());
    const initialExpenses = result.current.totalExpenses;

    act(() => {
      result.current.addTransaction({
        type: 'expense',
        amount: 5000, // R$ 50,00
        description: 'Cafeteria',
        categoryId: 'cat-alimentacao',
        author: 'Clara',
        paymentMethod: 'pix',
      });
    });

    expect(result.current.totalExpenses).toBe(initialExpenses + 5000);
    expect(result.current.transactions[0].description).toBe('Cafeteria');
    expect(result.current.transactions[0].author).toBe('Clara');
  });

  it('deve adicionar uma nova receita corretamente', () => {
    const { result } = renderHook(() => useFinance());
    const initialIncome = result.current.totalIncome;

    act(() => {
      result.current.addTransaction({
        type: 'income',
        amount: 100000, // R$ 1.000,00
        description: 'Bônus',
        categoryId: 'cat-familia',
        author: 'Lennon',
        paymentMethod: 'pix',
      });
    });

    expect(result.current.totalIncome).toBe(initialIncome + 100000);
    expect(result.current.transactions[0].description).toBe('Bônus');
  });

  it('deve marcar conta fixa como paga e gerar despesa no extrato', () => {
    const { result } = renderHook(() => useFinance());
    const pendingBill = result.current.recurringBills.find((b) => b.status === 'pending');
    expect(pendingBill).toBeDefined();

    if (!pendingBill) return;

    act(() => {
      result.current.payRecurringBill(pendingBill.id, 26500, 'Lennon', 'pix');
    });

    const updatedBill = result.current.recurringBills.find((b) => b.id === pendingBill.id);
    expect(updatedBill?.status).toBe('paid');
    expect(updatedBill?.paidAmount).toBe(26500);

    // Deve constar no extrato
    expect(result.current.transactions[0].description).toContain(pendingBill.title);
  });

  it('deve cadastrar uma nova categoria personalizada', () => {
    const { result } = renderHook(() => useFinance());

    act(() => {
      result.current.addCategory('Cursos & Livros', 'indigo', 'Book');
    });

    const nova = result.current.categories.find((c) => c.name === 'Cursos & Livros');
    expect(nova).toBeDefined();
    expect(nova?.color).toBe('indigo');
  });

  it('deve atualizar o teto orçamentário de uma categoria', () => {
    const { result } = renderHook(() => useFinance());

    act(() => {
      result.current.updateBudgetCap('cat-pets', 80000); // R$ 800,00
    });

    expect(result.current.budgetCaps['cat-pets']).toBe(80000);
  });

  it('deve atualizar o planejamento orçamentário completo (renda e tetos)', () => {
    const { result } = renderHook(() => useFinance());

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
    const { result } = renderHook(() => useFinance());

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
});
