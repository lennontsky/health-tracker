import { useState, useEffect, useMemo } from 'react';
import type { FinanceCategory, FinanceRecurringBill, FinanceTransaction, PaymentMethod, TransactionType } from '../types';
import { INITIAL_BUDGET_CAPS, INITIAL_CATEGORIES, INITIAL_RECURRING_BILLS, INITIAL_TRANSACTIONS } from '../mockData';

const STORAGE_KEY_CATEGORIES = 'ht_finance_categories_v1';
const STORAGE_KEY_TRANSACTIONS = 'ht_finance_transactions_v1';
const STORAGE_KEY_BILLS = 'ht_finance_bills_v1';
const STORAGE_KEY_CAPS = 'ht_finance_caps_v1';
const STORAGE_KEY_PLANNED_INCOME = 'ht_finance_planned_income_v1';

const DEFAULT_PLANNED_INCOME = 940000; // R$ 9.400,00

export function useFinance() {
  const [categories, setCategories] = useState<FinanceCategory[]>(() => {
    const saved = localStorage.getItem(STORAGE_KEY_CATEGORIES);
    return saved ? JSON.parse(saved) : INITIAL_CATEGORIES;
  });

  const [transactions, setTransactions] = useState<FinanceTransaction[]>(() => {
    const saved = localStorage.getItem(STORAGE_KEY_TRANSACTIONS);
    return saved ? JSON.parse(saved) : INITIAL_TRANSACTIONS;
  });

  const [recurringBills, setRecurringBills] = useState<FinanceRecurringBill[]>(() => {
    const saved = localStorage.getItem(STORAGE_KEY_BILLS);
    return saved ? JSON.parse(saved) : INITIAL_RECURRING_BILLS;
  });

  const [budgetCaps, setBudgetCaps] = useState<Record<string, number>>(() => {
    const saved = localStorage.getItem(STORAGE_KEY_CAPS);
    return saved ? JSON.parse(saved) : INITIAL_BUDGET_CAPS;
  });

  const [plannedIncome, setPlannedIncome] = useState<number>(() => {
    const saved = localStorage.getItem(STORAGE_KEY_PLANNED_INCOME);
    return saved ? JSON.parse(saved) : DEFAULT_PLANNED_INCOME;
  });

  useEffect(() => {
    localStorage.setItem(STORAGE_KEY_CATEGORIES, JSON.stringify(categories));
  }, [categories]);

  useEffect(() => {
    localStorage.setItem(STORAGE_KEY_TRANSACTIONS, JSON.stringify(transactions));
  }, [transactions]);

  useEffect(() => {
    localStorage.setItem(STORAGE_KEY_BILLS, JSON.stringify(recurringBills));
  }, [recurringBills]);

  useEffect(() => {
    localStorage.setItem(STORAGE_KEY_CAPS, JSON.stringify(budgetCaps));
  }, [budgetCaps]);

  useEffect(() => {
    localStorage.setItem(STORAGE_KEY_PLANNED_INCOME, JSON.stringify(plannedIncome));
  }, [plannedIncome]);

  // Total de tetos orçados comprometidos
  const totalBudgetCaps = useMemo(() => {
    return Object.values(budgetCaps).reduce((sum, cap) => sum + cap, 0);
  }, [budgetCaps]);

  // Sobra planejada (Renda Prevista - Soma dos Tetos)
  const plannedSavings = useMemo(() => {
    return plannedIncome - totalBudgetCaps;
  }, [plannedIncome, totalBudgetCaps]);

  // Cálculos financeiros consolidados
  const { totalIncome, totalExpenses, balance } = useMemo(() => {
    let income = 0;
    let expense = 0;

    for (const tx of transactions) {
      if (tx.type === 'income') {
        income += tx.amount;
      } else {
        expense += tx.amount;
      }
    }

    return {
      totalIncome: income,
      totalExpenses: expense,
      balance: income - expense,
    };
  }, [transactions]);

  // Despesas agregadas por categoria
  const categoryExpenses = useMemo(() => {
    const map: Record<string, number> = {};
    for (const tx of transactions) {
      if (tx.type === 'expense') {
        map[tx.categoryId] = (map[tx.categoryId] || 0) + tx.amount;
      }
    }
    return map;
  }, [transactions]);

  const pendingBillsCount = useMemo(() => {
    return recurringBills.filter((b) => b.status === 'pending').length;
  }, [recurringBills]);

  // Ações
  function addTransaction(data: {
    type: TransactionType;
    amount: number; // Em centavos
    description: string;
    categoryId: string;
    author: 'Clara' | 'Lennon';
    paymentMethod: PaymentMethod;
    subjectName?: string;
    transactionDate?: string;
  }) {
    const newTx: FinanceTransaction = {
      id: `tx-${Date.now()}`,
      type: data.type,
      amount: data.amount,
      description: data.description,
      categoryId: data.categoryId,
      author: data.author,
      paymentMethod: data.paymentMethod,
      subjectName: data.subjectName,
      transactionDate: data.transactionDate || new Date().toISOString(),
      createdAt: new Date().toISOString(),
    };

    setTransactions((prev) => [newTx, ...prev]);
    return newTx;
  }

  function deleteTransaction(id: string) {
    setTransactions((prev) => prev.filter((tx) => tx.id !== id));
  }

  function addCategory(name: string, color: string = 'indigo', icon: string = 'Tag') {
    const slug = name
      .toLowerCase()
      .normalize('NFD')
      .replace(/[\u0300-\u036f]/g, '')
      .replace(/[^a-z0-9]/g, '-');
    const newCat: FinanceCategory = {
      id: `cat-${slug}-${Date.now()}`,
      name,
      color,
      icon,
      isDefault: false,
    };

    setCategories((prev) => [...prev, newCat]);
    return newCat;
  }

  function updateBudgetCap(categoryId: string, capInCents: number) {
    setBudgetCaps((prev) => ({
      ...prev,
      [categoryId]: capInCents,
    }));
  }

  function payRecurringBill(
    billId: string,
    actualAmountInCents: number,
    author: 'Clara' | 'Lennon' = 'Clara',
    paymentMethod: PaymentMethod = 'pix',
  ) {
    const bill = recurringBills.find((b) => b.id === billId);
    if (!bill) return;

    // Atualiza status da conta fixa
    setRecurringBills((prev) =>
      prev.map((b) =>
        b.id === billId
          ? {
              ...b,
              status: 'paid',
              paidAmount: actualAmountInCents,
              paidAt: new Date().toISOString(),
            }
          : b,
      ),
    );

    // Registra a transação correspondente no extrato
    addTransaction({
      type: 'expense',
      amount: actualAmountInCents,
      description: `${bill.title} (Conta Fixa)`,
      categoryId: bill.categoryId,
      author,
      paymentMethod,
    });
  }

  function addRecurringBill(
    title: string,
    categoryId: string,
    expectedAmountInCents: number,
    dueDay: number,
  ) {
    const newBill: FinanceRecurringBill = {
      id: `bill-${Date.now()}`,
      title,
      categoryId,
      expectedAmount: expectedAmountInCents,
      dueDay,
      status: 'pending',
    };

    setRecurringBills((prev) => [...prev, newBill]);
    return newBill;
  }

  function deleteRecurringBill(billId: string) {
    setRecurringBills((prev) => prev.filter((b) => b.id !== billId));
  }

  function updatePlannedBudget(newIncomeInCents: number, newCaps: Record<string, number>) {
    setPlannedIncome(newIncomeInCents);
    setBudgetCaps(newCaps);
  }

  function resetToDefaults() {
    setCategories(INITIAL_CATEGORIES);
    setTransactions(INITIAL_TRANSACTIONS);
    setRecurringBills(INITIAL_RECURRING_BILLS);
    setBudgetCaps(INITIAL_BUDGET_CAPS);
    setPlannedIncome(DEFAULT_PLANNED_INCOME);
    localStorage.removeItem(STORAGE_KEY_CATEGORIES);
    localStorage.removeItem(STORAGE_KEY_TRANSACTIONS);
    localStorage.removeItem(STORAGE_KEY_BILLS);
    localStorage.removeItem(STORAGE_KEY_CAPS);
    localStorage.removeItem(STORAGE_KEY_PLANNED_INCOME);
  }

  return {
    categories,
    transactions,
    recurringBills,
    budgetCaps,
    plannedIncome,
    totalBudgetCaps,
    plannedSavings,
    totalIncome,
    totalExpenses,
    balance,
    pendingBillsCount,
    categoryExpenses,
    addTransaction,
    deleteTransaction,
    addCategory,
    updateBudgetCap,
    updatePlannedBudget,
    setPlannedIncome,
    payRecurringBill,
    addRecurringBill,
    deleteRecurringBill,
    resetToDefaults,
  };
}
