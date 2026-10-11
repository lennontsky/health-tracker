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
});
