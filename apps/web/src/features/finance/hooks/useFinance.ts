import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useEffect, useMemo, useState } from 'react';
import {
  createBusinessWithdrawal,
  createFinanceCategory,
  createFinanceDebt,
  createFinanceRecurringBill,
  createFinanceTransaction,
  deleteFinanceDebt,
  deleteFinanceRecurringBill,
  deleteFinanceTransaction,
  exportFinanceSpreadsheetData,
  fetchFinanceBudget,
  fetchFinanceCategories,
  fetchFinanceDebts,
  fetchFinanceRecurringBills,
  fetchFinanceTransactions,
  importFinanceSpreadsheetData,
  payFinanceDebtInstallment,
  payFinanceRecurringBill,
  saveFinanceBudget,
  toggleSkipFinanceRecurringBill,
  updateFinanceDebt,
  updateFinanceDebtPaymentDate,
} from '../api/finance';
import type {
  ExportFinanceSpreadsheetResponse,
  FinanceScope,
  FinanceSpreadsheetDebtRow,
  FinanceSpreadsheetRow,
  FinanceSpreadsheetSheet,
  ImportFinanceSpreadsheetInput,
  ImportFinanceSpreadsheetResult,
} from '@health-tracker/shared';
import {
  INITIAL_BUDGET_CAPS,
  INITIAL_BUSINESS_CATEGORIES,
  INITIAL_CATEGORIES,
  INITIAL_DEBTS,
  INITIAL_RECURRING_BILLS,
  INITIAL_TRANSACTIONS,
} from '../mockData';
import type {
  FinanceCategory,
  FinanceDebt,
  FinanceDebtType,
  FinanceRecurringBill,
  FinanceTransaction,
  PaymentMethod,
  TransactionType,
} from '../types';
import { queryKeys } from '../../../lib/query-keys';

const STORAGE_KEY_CATEGORIES = 'ht_finance_categories_v3';
const STORAGE_KEY_TRANSACTIONS = 'ht_finance_transactions_v3';
const STORAGE_KEY_BILLS = 'ht_finance_bills_v3';
const STORAGE_KEY_DEBTS = 'ht_finance_debts_v3';
const STORAGE_KEY_CAPS = 'ht_finance_caps_v3';
const STORAGE_KEY_PLANNED_INCOME = 'ht_finance_planned_income_v3';

const DEFAULT_PLANNED_INCOME = 0;

function addMonthsToYearMonth(monthYear: string, deltaMonths: number): string {
  const [yearStr, monthStr] = monthYear.split('-');
  const totalMonths = Number(yearStr) * 12 + (Number(monthStr) - 1) + deltaMonths;
  const targetYear = Math.floor(totalMonths / 12);
  const targetMonth = (totalMonths % 12) + 1;
  return `${String(targetYear).padStart(4, '0')}-${String(targetMonth).padStart(2, '0')}`;
}

function enrichDebtForMonth(
  debt: FinanceDebt,
  targetMonthYear: string,
  monthTransactions: FinanceTransaction[],
  categoriesList: FinanceCategory[],
  allTransactions: FinanceTransaction[] = monthTransactions,
): FinanceDebt {
  const isFree = debt.type === 'free';
  const cat = categoriesList.find((c) => c.id === debt.categoryId);
  const debtTxs = allTransactions.filter((tx) => tx.debtId === debt.id);
  let paidTxInMonth = monthTransactions.find((tx) => tx.debtId === debt.id);

  const payments = [...debtTxs]
    .sort((a, b) => (b.transactionDate || '').localeCompare(a.transactionDate || ''))
    .map((tx) => ({
      transactionId: tx.id,
      amount: tx.amount,
      paidAt: tx.transactionDate,
      description: tx.description,
      paymentMethod: tx.paymentMethod,
      authorName: tx.authorName || tx.author || null,
    }));

  if (isFree) {
    const totalAmount = debt.totalAmount ?? 0;
    const amortizedAmount = Math.min(totalAmount, Math.max(0, debt.paidAmount ?? 0));
    const remainingBalance = Math.max(0, totalAmount - amortizedAmount);
    const progressPercentage =
      totalAmount > 0 ? Math.min(100, Math.round((amortizedAmount / totalAmount) * 100)) : 100;

    const statusInMonth: 'paid' | 'pending' | 'not_applicable' = paidTxInMonth
      ? 'paid'
      : remainingBalance > 0
        ? 'pending'
        : 'not_applicable';

    return {
      ...debt,
      type: 'free',
      totalAmount,
      amortizedAmount,
      remainingBalance,
      remainingInstallments: undefined,
      progressPercentage,
      currentInstallmentInMonth: null,
      isProjectedInMonth: false,
      statusInMonth,
      paidAmountInMonth: paidTxInMonth ? paidTxInMonth.amount : undefined,
      paidAtInMonth: paidTxInMonth ? paidTxInMonth.transactionDate : undefined,
      paidTransactionIdInMonth: paidTxInMonth ? paidTxInMonth.id : undefined,
      payments,
      category: cat
        ? {
            id: cat.id,
            name: cat.name,
            icon: cat.icon,
            color: cat.color,
          }
        : debt.category,
    };
  }

  const [startYear, startMonth] = debt.startMonthYear.split('-').map(Number);
  const [targetYear, targetMonth] = targetMonthYear.split('-').map(Number);
  const diffMonths = (targetYear - startYear) * 12 + (targetMonth - startMonth);
  const installmentInMonth = diffMonths + 1;

  const isProjectedInMonth =
    installmentInMonth >= 1 &&
    installmentInMonth <= debt.totalInstallments &&
    debt.isActive !== false;

  if (!paidTxInMonth && isProjectedInMonth) {
    const token = `Parcela ${installmentInMonth}/${debt.totalInstallments}`;
    paidTxInMonth = debtTxs.find((tx) => tx.description.includes(token));
  }

  const totalAmount = debt.installmentAmount * debt.totalInstallments;
  const amortizedAmount = debt.installmentAmount * debt.paidInstallments;
  const remainingBalance = Math.max(0, totalAmount - amortizedAmount);
  const remainingInstallments = Math.max(0, debt.totalInstallments - debt.paidInstallments);
  const progressPercentage =
    debt.totalInstallments > 0
      ? Math.min(100, Math.round((debt.paidInstallments / debt.totalInstallments) * 100))
      : 100;

  const statusInMonth: 'paid' | 'pending' | 'not_applicable' = !isProjectedInMonth
    ? 'not_applicable'
    : paidTxInMonth || installmentInMonth <= debt.paidInstallments
      ? 'paid'
      : 'pending';

  return {
    ...debt,
    type: 'installments',
    totalAmount,
    amortizedAmount,
    remainingBalance,
    remainingInstallments,
    progressPercentage,
    currentInstallmentInMonth: isProjectedInMonth ? installmentInMonth : null,
    isProjectedInMonth,
    statusInMonth,
    paidAmountInMonth: paidTxInMonth ? paidTxInMonth.amount : undefined,
    paidAtInMonth: paidTxInMonth ? paidTxInMonth.transactionDate : undefined,
    paidTransactionIdInMonth: paidTxInMonth ? paidTxInMonth.id : undefined,
    payments,
    category: cat
      ? {
          id: cat.id,
          name: cat.name,
          icon: cat.icon,
          color: cat.color,
        }
      : debt.category,
  };
}

export function useFinance(monthYear: string = '2026-10', scope: FinanceScope = 'personal') {
  const queryClient = useQueryClient();

  // Limpeza de chaves legadas de versões anteriores
  useEffect(() => {
    const staleKeys = [
      'ht_finance_categories_v1',
      'ht_finance_transactions_v1',
      'ht_finance_bills_v1',
      'ht_finance_caps_v1',
      'ht_finance_planned_income_v1',
      'ht_finance_categories_v2',
      'ht_finance_transactions_v2',
      'ht_finance_bills_v2',
      'ht_finance_caps_v2',
      'ht_finance_planned_income_v2',
    ];
    for (const key of staleKeys) {
      localStorage.removeItem(key);
    }
  }, []);

  // ==========================================
  // QUERIES VIA TANSTACK REACT QUERY
  // ==========================================

  const categoriesQuery = useQuery({
    queryKey: queryKeys.finance.categoriesByScope(scope),
    queryFn: () => fetchFinanceCategories(scope),
  });

  const personalCategoriesQuery = useQuery({
    queryKey: queryKeys.finance.categoriesByScope('personal'),
    queryFn: () => fetchFinanceCategories('personal'),
    enabled: scope === 'business',
  });

  const txFilters = scope === 'personal' ? { monthYear } : { monthYear, scope };

  const transactionsQuery = useQuery({
    queryKey: queryKeys.finance.transactions(txFilters),
    queryFn: () => fetchFinanceTransactions(txFilters),
  });

  const recurringBillsQuery = useQuery({
    queryKey: queryKeys.finance.recurringBills(monthYear),
    queryFn: () => fetchFinanceRecurringBills(monthYear),
    enabled: scope === 'personal',
  });

  const debtsQuery = useQuery({
    queryKey: queryKeys.finance.debts(monthYear),
    queryFn: () => fetchFinanceDebts(monthYear),
    enabled: scope === 'personal',
  });

  const budgetQuery = useQuery({
    queryKey: queryKeys.finance.budget(monthYear),
    queryFn: () => fetchFinanceBudget(monthYear),
    enabled: scope === 'personal',
  });

  // ==========================================
  // LOCALSTORAGE FALLBACK STATE
  // ==========================================

  const [localCategories, setLocalCategories] = useState<FinanceCategory[]>(() => {
    const defaultAll = [...INITIAL_CATEGORIES, ...INITIAL_BUSINESS_CATEGORIES];
    const saved = localStorage.getItem(STORAGE_KEY_CATEGORIES);
    if (!saved) return defaultAll;
    try {
      const parsed: FinanceCategory[] = JSON.parse(saved);
      let next: FinanceCategory[] = parsed.map((c) => ({
        ...c,
        type: c.type || ('expense' as const),
        scope: c.scope || ('personal' as const),
      }));
      const hasPersonalIncome = next.some((c) => c.scope === 'personal' && c.type === 'income');
      if (!hasPersonalIncome) {
        const incomeDefaults = INITIAL_CATEGORIES.filter((c) => c.type === 'income');
        next = [...next, ...incomeDefaults];
      }
      const hasBusiness = next.some((c) => c.scope === 'business');
      if (!hasBusiness) {
        next = [...next, ...INITIAL_BUSINESS_CATEGORIES];
      }
      localStorage.setItem(STORAGE_KEY_CATEGORIES, JSON.stringify(next));
      return next;
    } catch {
      return defaultAll;
    }
  });

  const [localTransactions, setLocalTransactions] = useState<FinanceTransaction[]>(() => {
    const saved = localStorage.getItem(STORAGE_KEY_TRANSACTIONS);
    if (!saved) return INITIAL_TRANSACTIONS;
    try {
      const parsed: FinanceTransaction[] = JSON.parse(saved);
      return parsed.map((tx) => {
        if (tx.type === 'income') {
          return {
            ...tx,
            scope: tx.scope || 'personal',
            author: undefined,
            authorName: undefined,
            subjectId: undefined,
            subjectName: undefined,
            categoryId:
              tx.categoryId === 'cat-moradia' || tx.categoryId === 'cat-alimentacao'
                ? 'cat-salario'
                : tx.categoryId,
          };
        }
        return {
          ...tx,
          scope: tx.scope || 'personal',
        };
      });
    } catch {
      return INITIAL_TRANSACTIONS;
    }
  });

  const [localRecurringBills, setLocalRecurringBills] = useState<FinanceRecurringBill[]>(() => {
    const saved = localStorage.getItem(STORAGE_KEY_BILLS);
    return saved ? JSON.parse(saved) : INITIAL_RECURRING_BILLS;
  });

  const [localDebts, setLocalDebts] = useState<FinanceDebt[]>(() => {
    const saved = localStorage.getItem(STORAGE_KEY_DEBTS);
    if (!saved) return INITIAL_DEBTS;
    try {
      return JSON.parse(saved);
    } catch {
      return INITIAL_DEBTS;
    }
  });

  const [localBudgetCaps, setLocalBudgetCaps] = useState<Record<string, number>>(() => {
    const saved = localStorage.getItem(STORAGE_KEY_CAPS);
    return saved ? JSON.parse(saved) : INITIAL_BUDGET_CAPS;
  });

  const [localPlannedIncome, setLocalPlannedIncome] = useState<number>(() => {
    const saved = localStorage.getItem(STORAGE_KEY_PLANNED_INCOME);
    return saved ? JSON.parse(saved) : DEFAULT_PLANNED_INCOME;
  });

  // Salva no localStorage quando mudar
  useEffect(() => {
    localStorage.setItem(STORAGE_KEY_CATEGORIES, JSON.stringify(localCategories));
  }, [localCategories]);

  useEffect(() => {
    localStorage.setItem(STORAGE_KEY_TRANSACTIONS, JSON.stringify(localTransactions));
  }, [localTransactions]);

  useEffect(() => {
    localStorage.setItem(STORAGE_KEY_BILLS, JSON.stringify(localRecurringBills));
  }, [localRecurringBills]);

  useEffect(() => {
    localStorage.setItem(STORAGE_KEY_DEBTS, JSON.stringify(localDebts));
  }, [localDebts]);

  useEffect(() => {
    localStorage.setItem(STORAGE_KEY_CAPS, JSON.stringify(localBudgetCaps));
  }, [localBudgetCaps]);

  useEffect(() => {
    localStorage.setItem(STORAGE_KEY_PLANNED_INCOME, JSON.stringify(localPlannedIncome));
  }, [localPlannedIncome]);

  const categories: FinanceCategory[] = useMemo(() => {
    if (categoriesQuery.data && categoriesQuery.data.length > 0) {
      return categoriesQuery.data;
    }
    return localCategories.filter((c) => (c.scope || 'personal') === scope);
  }, [categoriesQuery.data, localCategories, scope]);

  const personalIncomeCategories: FinanceCategory[] = useMemo(() => {
    if (scope === 'personal') {
      return categories.filter((cat) => cat.type === 'income');
    }
    if (personalCategoriesQuery.data && personalCategoriesQuery.data.length > 0) {
      return personalCategoriesQuery.data.filter((cat) => cat.type === 'income');
    }
    return localCategories.filter(
      (cat) => (cat.scope || 'personal') === 'personal' && cat.type === 'income',
    );
  }, [scope, categories, personalCategoriesQuery.data, localCategories]);

  const expenseCategories: FinanceCategory[] = useMemo(() => {
    return categories.filter((cat) => (cat.type || 'expense') === 'expense');
  }, [categories]);

  const incomeCategories: FinanceCategory[] = useMemo(() => {
    return categories.filter((cat) => cat.type === 'income');
  }, [categories]);

  const transactions: FinanceTransaction[] = useMemo(() => {
    const localForMonth = localTransactions.filter(
      (tx) =>
        (tx.scope || 'personal') === scope &&
        (!tx.transactionDate || tx.transactionDate.slice(0, 7) === monthYear),
    );
    if (transactionsQuery.data && !transactionsQuery.isError) {
      const apiTxIds = new Set(transactionsQuery.data.map((tx) => tx.id));
      const apiLinkedIds = new Set(
        transactionsQuery.data
          .map((tx) => tx.linkedTransactionId)
          .filter((id): id is string => Boolean(id)),
      );
      const apiBillIds = new Set(
        transactionsQuery.data
          .map((tx) => tx.recurringBillId)
          .filter((id): id is string => Boolean(id)),
      );
      const apiDebtIds = new Set(
        transactionsQuery.data
          .map((tx) => tx.debtId)
          .filter((id): id is string => Boolean(id)),
      );
      const localOnly = localForMonth.filter((tx) => {
        if (apiTxIds.has(tx.id)) return false;
        if (tx.linkedTransactionId && apiLinkedIds.has(tx.linkedTransactionId)) return false;
        if (tx.recurringBillId && apiBillIds.has(tx.recurringBillId)) return false;
        if (tx.debtId && apiDebtIds.has(tx.debtId)) return false;
        return true;
      });
      return [...localOnly, ...transactionsQuery.data];
    }
    return localForMonth;
  }, [transactionsQuery.data, transactionsQuery.isError, localTransactions, monthYear, scope]);

  const recurringBills: FinanceRecurringBill[] = useMemo(() => {
    if (recurringBillsQuery.data && !recurringBillsQuery.isError) {
      return recurringBillsQuery.data;
    }
    return localRecurringBills;
  }, [recurringBillsQuery.data, recurringBillsQuery.isError, localRecurringBills]);

  const debts: FinanceDebt[] = useMemo(() => {
    if (debtsQuery.data && !debtsQuery.isError) {
      return debtsQuery.data;
    }
    return localDebts.map((debt) =>
      enrichDebtForMonth(debt, monthYear, transactions, categories, localTransactions),
    );
  }, [debtsQuery.data, debtsQuery.isError, localDebts, monthYear, transactions, categories, localTransactions]);

  const projectedDebtsInMonth: FinanceDebt[] = useMemo(() => {
    return debts.filter((d) => d.isProjectedInMonth);
  }, [debts]);

  const pendingDebtsInMonth: FinanceDebt[] = useMemo(() => {
    return projectedDebtsInMonth.filter((d) => d.statusInMonth === 'pending');
  }, [projectedDebtsInMonth]);

  const pendingDebtsAmount: number = useMemo(() => {
    return pendingDebtsInMonth.reduce((sum, d) => sum + d.installmentAmount, 0);
  }, [pendingDebtsInMonth]);

  const amortizationSchedule = useMemo(() => {
    const monthsCount = 12;
    const schedule: Array<{
      monthYear: string;
      label: string;
      installmentsTotal: number;
      remainingBalance: number;
      activeDebtsCount: number;
    }> = [];

    for (let offset = 0; offset < monthsCount; offset++) {
      const targetMy = addMonthsToYearMonth(monthYear, offset);
      const [yStr, mStr] = targetMy.split('-');
      const monthNames = [
        'Jan',
        'Fev',
        'Mar',
        'Abr',
        'Mai',
        'Jun',
        'Jul',
        'Ago',
        'Set',
        'Out',
        'Nov',
        'Dez',
      ];
      const label = `${monthNames[Number(mStr) - 1]}/${yStr.slice(2)}`;

      let installmentsTotal = 0;
      let remainingBalance = 0;
      let activeDebtsCount = 0;

      for (const debt of debts) {
        if (debt.isActive === false) continue;
        const [startY, startM] = debt.startMonthYear.split('-').map(Number);
        const [targetY, targetM] = targetMy.split('-').map(Number);
        const instNum = (targetY - startY) * 12 + (targetM - startM) + 1;

        if (instNum >= 1 && instNum <= debt.totalInstallments) {
          installmentsTotal += debt.installmentAmount;
          activeDebtsCount++;
        }

        const effectivePaidAfterMonth = Math.min(
          debt.totalInstallments,
          Math.max(debt.paidInstallments, instNum >= 1 ? instNum : 0),
        );
        const debtRemainingAfterMonth = Math.max(
          0,
          (debt.totalInstallments - effectivePaidAfterMonth) * debt.installmentAmount,
        );
        remainingBalance += debtRemainingAfterMonth;
      }

      schedule.push({
        monthYear: targetMy,
        label,
        installmentsTotal,
        remainingBalance,
        activeDebtsCount,
      });
    }

    return schedule;
  }, [debts, monthYear]);

  const budgetCaps: Record<string, number> = useMemo(() => {
    if (budgetQuery.data && !budgetQuery.isError) {
      return budgetQuery.data.categoryCaps || {};
    }
    return localBudgetCaps;
  }, [budgetQuery.data, budgetQuery.isError, localBudgetCaps]);

  const plannedIncome: number = useMemo(() => {
    if (budgetQuery.data && !budgetQuery.isError) {
      return budgetQuery.data.totalIncomeTarget ?? 0;
    }
    return localPlannedIncome;
  }, [budgetQuery.data, budgetQuery.isError, localPlannedIncome]);

  // ==========================================
  // CÁLCULOS FINANCEIROS CONSOLIDADOS
  // ==========================================

  const totalBudgetCaps = useMemo(() => {
    return categories.reduce((sum, cat) => sum + (budgetCaps[cat.id] || 0), 0);
  }, [categories, budgetCaps]);

  const plannedSavings = useMemo(() => {
    return plannedIncome - totalBudgetCaps;
  }, [plannedIncome, totalBudgetCaps]);

  const pendingBills = useMemo(() => {
    return recurringBills.filter((b) => b.status === 'pending' && !b.skippedThisMonth);
  }, [recurringBills]);

  const pendingBillsCount = useMemo(() => {
    return pendingBills.length;
  }, [pendingBills]);

  const pendingBillsAmount = useMemo(() => {
    return pendingBills.reduce((sum, b) => sum + b.expectedAmount, 0);
  }, [pendingBills]);

  const { totalIncome, totalExpenses, cashFlowBalance, totalWithdrawals } = useMemo(() => {
    let income = 0;
    let expense = 0;
    let withdrawals = 0;

    for (const tx of transactions) {
      if (tx.type === 'income') {
        income += tx.amount;
      } else {
        expense += tx.amount;
        if (tx.linkedTransactionId || tx.categoryId === 'cat-pj-retirada') {
          withdrawals += tx.amount;
        }
      }
    }

    return {
      totalIncome: income,
      totalExpenses: expense,
      cashFlowBalance: income - expense,
      totalWithdrawals: withdrawals,
    };
  }, [transactions]);

  // Saldo Disponível:
  // - No escopo PJ (business): Fluxo de caixa direto (Entradas - Saídas)
  // - No escopo PF (personal): Renda Prevista (ou receitas realizadas) - Despesas realizadas - Contas a vencer - Parcelas de dívidas pendentes no mês
  const balance = useMemo(() => {
    if (scope === 'business') {
      return cashFlowBalance;
    }
    const effectiveIncome = Math.max(plannedIncome, totalIncome);
    return effectiveIncome - totalExpenses - pendingBillsAmount - pendingDebtsAmount;
  }, [scope, cashFlowBalance, plannedIncome, totalIncome, totalExpenses, pendingBillsAmount, pendingDebtsAmount]);

  const categoryExpenses = useMemo(() => {
    const map: Record<string, number> = {};
    for (const tx of transactions) {
      if (tx.type === 'expense') {
        map[tx.categoryId] = (map[tx.categoryId] || 0) + tx.amount;
      }
    }
    return map;
  }, [transactions]);

  // ==========================================
  // MUTAÇÕES
  // ==========================================

  const addTransactionMutation = useMutation({
    mutationFn: createFinanceTransaction,
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['finance', 'transactions'] });
      queryClient.invalidateQueries({ queryKey: ['finance', 'summary'] });
    },
  });

  const withdrawToPersonalMutation = useMutation({
    mutationFn: createBusinessWithdrawal,
    onSuccess: (result) => {
      setLocalTransactions((prev) =>
        prev.filter((tx) => !tx.id.startsWith('tx-withdraw-opt-')),
      );
      if (result?.businessTransaction && result?.personalTransaction) {
        setLocalTransactions((prev) => [
          result.businessTransaction,
          result.personalTransaction,
          ...prev.filter(
            (tx) =>
              tx.id !== result.businessTransaction.id &&
              tx.id !== result.personalTransaction.id,
          ),
        ]);
      }
      queryClient.invalidateQueries({ queryKey: ['finance', 'transactions'] });
      queryClient.invalidateQueries({ queryKey: ['finance', 'summary'] });
    },
  });

  const deleteTransactionMutation = useMutation({
    mutationFn: deleteFinanceTransaction,
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['finance', 'transactions'] });
      queryClient.invalidateQueries({ queryKey: ['finance', 'summary'] });
    },
  });

  const addCategoryMutation = useMutation({
    mutationFn: createFinanceCategory,
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['finance', 'categories'] });
    },
  });

  const saveBudgetMutation = useMutation({
    mutationFn: (variables: { totalIncomeTarget: number; categoryCaps: Record<string, number> }) =>
      saveFinanceBudget(monthYear, variables),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['finance', 'budget'] });
      queryClient.invalidateQueries({ queryKey: ['finance', 'summary'] });
    },
  });

  const addRecurringBillMutation = useMutation({
    mutationFn: createFinanceRecurringBill,
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['finance', 'recurring-bills'] });
    },
  });

  const deleteRecurringBillMutation = useMutation({
    mutationFn: deleteFinanceRecurringBill,
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['finance', 'recurring-bills'] });
    },
  });

  const payRecurringBillMutation = useMutation({
    mutationFn: ({ id, ...data }: { id: string; actualAmount: number; authorName?: string; paymentMethod: PaymentMethod }) =>
      payFinanceRecurringBill(id, data),
    onSuccess: (_result, variables) => {
      // Remove a transação local otimista criada para esta conta fixa,
      // permitindo que a transação retornada pela API assuma sem duplicação
      setLocalTransactions((prev) =>
        prev.filter((tx) => tx.id !== `tx-bill-${variables.id}` && tx.recurringBillId !== variables.id),
      );
      queryClient.invalidateQueries({ queryKey: ['finance', 'recurring-bills'] });
      queryClient.invalidateQueries({ queryKey: ['finance', 'transactions'] });
      queryClient.invalidateQueries({ queryKey: ['finance', 'summary'] });
      queryClient.invalidateQueries({ queryKey: ['calendar'] });
    },
  });

  const toggleSkipRecurringBillMutation = useMutation({
    mutationFn: ({ id, data }: { id: string; data: { monthYear: string; skipped?: boolean } }) =>
      toggleSkipFinanceRecurringBill(id, data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['finance', 'recurring-bills'] });
      queryClient.invalidateQueries({ queryKey: ['finance', 'summary'] });
    },
  });

  const addDebtMutation = useMutation({
    mutationFn: createFinanceDebt,
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['finance', 'debts'] });
      queryClient.invalidateQueries({ queryKey: ['finance', 'summary'] });
    },
  });

  const updateDebtMutation = useMutation({
    mutationFn: ({ id, data }: { id: string; data: Parameters<typeof updateFinanceDebt>[1] }) =>
      updateFinanceDebt(id, data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['finance', 'debts'] });
      queryClient.invalidateQueries({ queryKey: ['finance', 'summary'] });
    },
  });

  const deleteDebtMutation = useMutation({
    mutationFn: deleteFinanceDebt,
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['finance', 'debts'] });
      queryClient.invalidateQueries({ queryKey: ['finance', 'summary'] });
    },
  });

  const payDebtInstallmentMutation = useMutation({
    mutationFn: ({
      id,
      ...data
    }: {
      id: string;
      monthYear: string;
      actualAmount?: number;
      authorName?: string;
      paymentMethod: PaymentMethod;
      paidAt?: string;
    }) => payFinanceDebtInstallment(id, data),
    onSuccess: (_result, variables) => {
      setLocalTransactions((prev) =>
        prev.filter(
          (tx) => tx.id !== `tx-debt-${variables.id}-${variables.monthYear}` && tx.debtId !== variables.id,
        ),
      );
      queryClient.invalidateQueries({ queryKey: ['finance', 'debts'] });
      queryClient.invalidateQueries({ queryKey: ['finance', 'transactions'] });
      queryClient.invalidateQueries({ queryKey: ['finance', 'summary'] });
    },
  });

  const updateDebtPaymentDateMutation = useMutation({
    mutationFn: ({
      debtId,
      transactionId,
      paidAt,
    }: {
      debtId: string;
      transactionId: string;
      paidAt: string;
    }) => updateFinanceDebtPaymentDate(debtId, transactionId, { paidAt }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['finance', 'debts'] });
      queryClient.invalidateQueries({ queryKey: ['finance', 'transactions'] });
      queryClient.invalidateQueries({ queryKey: ['finance', 'summary'] });
    },
  });

  // ==========================================
  // FUNÇÕES DE AÇÃO DISPONIBILIZADAS AO FRONT
  // ==========================================

  function addTransaction(data: {
    type: TransactionType;
    amount: number;
    description: string;
    categoryId: string;
    author: string;
    paymentMethod: PaymentMethod;
    subjectName?: string;
    subjectId?: string;
    transactionDate?: string;
    scope?: FinanceScope;
  }) {
    const targetScope = data.scope || scope;
    const newTx: FinanceTransaction = {
      id: `tx-${Date.now()}`,
      type: data.type,
      scope: targetScope,
      amount: data.amount,
      description: data.description,
      categoryId: data.categoryId,
      author: data.author,
      authorName: data.author,
      paymentMethod: data.paymentMethod,
      subjectName: data.subjectName,
      subjectId: data.subjectId,
      transactionDate: data.transactionDate || new Date().toISOString(),
      createdAt: new Date().toISOString(),
    };

    setLocalTransactions((prev) => [newTx, ...prev]);

    // Atualiza optimisticamente o cache do React Query
    const cacheFilters = targetScope === 'personal' ? { monthYear } : { monthYear, scope: targetScope };
    queryClient.setQueryData<FinanceTransaction[]>(
      queryKeys.finance.transactions(cacheFilters),
      (old) => [newTx, ...(old || [])],
    );

    // Tenta persistir na API em background se for um UUID válido
    const isUuid = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(data.categoryId);
    if (isUuid) {
      addTransactionMutation.mutate({
        type: data.type,
        scope: targetScope,
        amount: data.amount,
        description: data.description,
        categoryId: data.categoryId,
        paymentMethod: data.paymentMethod,
        authorName: data.author || undefined,
        subjectId: data.subjectId,
        transactionDate: newTx.transactionDate,
      });
    }

    return newTx;
  }

  function withdrawToPersonal(data: {
    amount: number;
    description?: string;
    paymentMethod?: PaymentMethod;
    transactionDate?: string;
    businessCategoryId?: string;
    personalCategoryId?: string;
  }) {
    const now = new Date().toISOString();
    const txDate = data.transactionDate || now;
    const description = (data.description || 'Retirada / Pró-labore').trim();
    const paymentMethod = data.paymentMethod || 'pix';

    const defaultBizCat =
      categories.find(
        (c) =>
          (c.type || 'expense') === 'expense' &&
          c.name.toLowerCase().includes('retirada'),
      ) ||
      localCategories.find(
        (c) =>
          c.scope === 'business' &&
          (c.type || 'expense') === 'expense' &&
          c.name.toLowerCase().includes('retirada'),
      );
    const resolvedBizCategoryId = data.businessCategoryId || defaultBizCat?.id || 'cat-pj-retirada';

    const defaultPersCat =
      personalIncomeCategories.find((c) => c.name.toLowerCase().includes('salário')) ||
      personalIncomeCategories[0];
    const resolvedPersCategoryId = data.personalCategoryId || defaultPersCat?.id || 'cat-salario';

    const ts = Date.now();
    const businessTxId = `tx-withdraw-opt-pj-${ts}`;
    const personalTxId = `tx-withdraw-opt-pf-${ts}`;

    const businessTx: FinanceTransaction = {
      id: businessTxId,
      type: 'expense',
      scope: 'business',
      linkedTransactionId: personalTxId,
      amount: data.amount,
      description,
      categoryId: resolvedBizCategoryId,
      paymentMethod,
      transactionDate: txDate,
      createdAt: now,
    };

    const personalTx: FinanceTransaction = {
      id: personalTxId,
      type: 'income',
      scope: 'personal',
      linkedTransactionId: businessTxId,
      amount: data.amount,
      description,
      categoryId: resolvedPersCategoryId,
      paymentMethod,
      transactionDate: txDate,
      createdAt: now,
    };

    setLocalTransactions((prev) => [businessTx, personalTx, ...prev]);

    queryClient.setQueryData<FinanceTransaction[]>(
      queryKeys.finance.transactions({ monthYear, scope: 'business' }),
      (old) => [businessTx, ...(old || [])],
    );
    queryClient.setQueryData<FinanceTransaction[]>(
      queryKeys.finance.transactions({ monthYear }),
      (old) => [personalTx, ...(old || [])],
    );

    const uuidRegex = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
    withdrawToPersonalMutation.mutate({
      amount: data.amount,
      description,
      paymentMethod,
      transactionDate: txDate,
      ...(uuidRegex.test(resolvedBizCategoryId) ? { businessCategoryId: resolvedBizCategoryId } : {}),
      ...(uuidRegex.test(resolvedPersCategoryId) ? { personalCategoryId: resolvedPersCategoryId } : {}),
    });

    return {
      businessTransaction: businessTx,
      personalTransaction: personalTx,
    };
  }

  function deleteTransaction(id: string) {
    const targetTx =
      transactions.find((tx) => tx.id === id) ||
      localTransactions.find((tx) => tx.id === id);
    const linkedId = targetTx?.linkedTransactionId;
    const shouldKeep = (tx: FinanceTransaction) =>
      tx.id !== id &&
      tx.linkedTransactionId !== id &&
      (!linkedId || tx.id !== linkedId);

    setLocalTransactions((prev) => prev.filter(shouldKeep));

    queryClient.setQueryData<FinanceTransaction[]>(
      queryKeys.finance.transactions({ monthYear }),
      (old) => (old ? old.filter(shouldKeep) : old),
    );
    queryClient.setQueryData<FinanceTransaction[]>(
      queryKeys.finance.transactions({ monthYear, scope: 'business' }),
      (old) => (old ? old.filter(shouldKeep) : old),
    );

    deleteTransactionMutation.mutate(id);
  }

  function addCategory(
    name: string,
    color: string = 'indigo',
    icon: string = 'Tag',
    type: TransactionType = 'expense',
    targetScope: FinanceScope = scope,
  ) {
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
      type,
      scope: targetScope,
      isDefault: false,
    };

    setLocalCategories((prev) => [...prev, newCat]);
    addCategoryMutation.mutate({
      name,
      color,
      icon,
      type,
      scope: targetScope,
      isDefault: false,
    });

    return newCat;
  }

  function updateBudgetCap(categoryId: string, capInCents: number) {
    const updatedCaps = {
      ...budgetCaps,
      [categoryId]: capInCents,
    };
    setLocalBudgetCaps(updatedCaps);
    saveBudgetMutation.mutate({
      totalIncomeTarget: plannedIncome,
      categoryCaps: updatedCaps,
    });
  }

  function updatePlannedBudget(newIncomeInCents: number, newCaps: Record<string, number>) {
    setLocalPlannedIncome(newIncomeInCents);
    setLocalBudgetCaps(newCaps);
    saveBudgetMutation.mutate({
      totalIncomeTarget: newIncomeInCents,
      categoryCaps: newCaps,
    });
  }

  function setPlannedIncome(newIncomeInCents: number) {
    setLocalPlannedIncome(newIncomeInCents);
    saveBudgetMutation.mutate({
      totalIncomeTarget: newIncomeInCents,
      categoryCaps: budgetCaps,
    });
  }

  function payRecurringBill(
    billId: string,
    actualAmountInCents: number,
    author: string = 'Eu Zinho',
    paymentMethod: PaymentMethod = 'pix',
  ) {
    const bill = recurringBills.find((b) => b.id === billId);
    if (!bill) return;

    setLocalRecurringBills((prev) =>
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

    const now = new Date().toISOString();
    const optimisticTx: FinanceTransaction = {
      id: `tx-bill-${billId}`,
      type: 'expense',
      amount: actualAmountInCents,
      description: `${bill.title} (Conta Fixa)`,
      categoryId: bill.categoryId,
      author,
      authorName: author,
      paymentMethod,
      recurringBillId: billId,
      transactionDate: now,
      createdAt: now,
    };

    setLocalTransactions((prev) => [optimisticTx, ...prev]);

    // Atualiza optimisticamente o cache do React Query
    queryClient.setQueryData<FinanceTransaction[]>(
      queryKeys.finance.transactions({ monthYear }),
      (old) => [optimisticTx, ...(old || [])],
    );

    payRecurringBillMutation.mutate({
      id: billId,
      actualAmount: actualAmountInCents,
      authorName: author,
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

    setLocalRecurringBills((prev) => [...prev, newBill]);
    addRecurringBillMutation.mutate({
      title,
      categoryId,
      expectedAmount: expectedAmountInCents,
      dueDay,
    });

    return newBill;
  }

  function deleteRecurringBill(billId: string) {
    setLocalRecurringBills((prev) => prev.filter((b) => b.id !== billId));
    deleteRecurringBillMutation.mutate(billId);
  }

  function toggleSkipRecurringBill(billId: string) {
    const bill = recurringBills.find((b) => b.id === billId);
    const newSkipped = !bill?.skippedThisMonth;

    setLocalRecurringBills((prev) =>
      prev.map((b) => (b.id === billId ? { ...b, skippedThisMonth: newSkipped } : b)),
    );

    queryClient.setQueryData<FinanceRecurringBill[]>(
      queryKeys.finance.recurringBills(monthYear),
      (old) => {
        if (!old) return old;
        return old.map((b) => (b.id === billId ? { ...b, skippedThisMonth: newSkipped } : b));
      },
    );

    toggleSkipRecurringBillMutation.mutate({
      id: billId,
      data: {
        monthYear,
        skipped: newSkipped,
      },
    });
  }

  function addDebt(data: {
    title: string;
    creditor: string;
    categoryId: string;
    type?: FinanceDebtType;
    installmentAmount?: number;
    totalInstallments?: number;
    paidInstallments?: number;
    totalAmount?: number | null;
    paidAmount?: number;
    startMonthYear: string;
    dueDay: number;
    notes?: string;
  }) {
    const isFree = data.type === 'free';
    const paidInstallments = isFree ? 0 : Math.min(data.paidInstallments ?? 0, data.totalInstallments ?? 1);
    const totalInstallments = isFree ? 1 : (data.totalInstallments ?? 1);
    const installmentAmount = isFree ? 0 : (data.installmentAmount ?? 0);
    const totalAmount = isFree
      ? (data.totalAmount ?? 0)
      : installmentAmount * totalInstallments;
    const paidAmount = isFree
      ? (data.paidAmount ?? 0)
      : installmentAmount * paidInstallments;

    const baseDebt: FinanceDebt = {
      id: `debt-${Date.now()}`,
      title: data.title,
      creditor: data.creditor,
      categoryId: data.categoryId,
      type: data.type ?? 'installments',
      installmentAmount,
      totalInstallments,
      paidInstallments,
      totalAmount,
      paidAmount,
      startMonthYear: data.startMonthYear,
      dueDay: data.dueDay,
      isActive: isFree ? paidAmount < totalAmount : paidInstallments < totalInstallments,
      amortizedAmount: paidAmount,
      remainingBalance: Math.max(0, totalAmount - paidAmount),
      remainingInstallments: isFree ? undefined : totalInstallments - paidInstallments,
      progressPercentage:
        totalAmount > 0 ? Math.round((paidAmount / totalAmount) * 100) : 100,
      currentInstallmentInMonth: null,
      isProjectedInMonth: false,
      statusInMonth: 'not_applicable',
      paidAmountInMonth: undefined,
    };

    const enriched = enrichDebtForMonth(baseDebt, monthYear, transactions, categories);
    setLocalDebts((prev) => [...prev, enriched]);

    const isUuid = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(
      data.categoryId,
    );
    if (isUuid) {
      addDebtMutation.mutate({
        title: data.title,
        creditor: data.creditor,
        categoryId: data.categoryId,
        type: data.type ?? 'installments',
        installmentAmount,
        totalInstallments,
        paidInstallments,
        totalAmount,
        paidAmount,
        startMonthYear: data.startMonthYear,
        dueDay: data.dueDay,
      });
    }

    return enriched;
  }

  function updateDebt(
    debtId: string,
    data: Partial<{
      title: string;
      creditor: string;
      categoryId: string;
      type: FinanceDebtType;
      installmentAmount: number;
      totalInstallments: number;
      paidInstallments: number;
      totalAmount: number | null;
      paidAmount: number;
      startMonthYear: string;
      dueDay: number;
      isActive: boolean;
      notes: string | null;
    }>,
  ) {
    setLocalDebts((prev) =>
      prev.map((d) => {
        if (d.id !== debtId) return d;
        const nextTotal = data.totalInstallments ?? d.totalInstallments;
        const nextPaid = Math.min(data.paidInstallments ?? d.paidInstallments, nextTotal);
        return enrichDebtForMonth(
          {
            ...d,
            ...data,
            totalInstallments: nextTotal,
            paidInstallments: nextPaid,
            isActive: data.isActive ?? nextPaid < nextTotal,
          },
          monthYear,
          transactions,
          categories,
        );
      }),
    );

    const isUuid = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(debtId);
    if (isUuid) {
      updateDebtMutation.mutate({ id: debtId, data });
    }
  }

  function deleteDebt(debtId: string) {
    setLocalDebts((prev) => prev.filter((d) => d.id !== debtId));
    const isUuid = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(debtId);
    if (isUuid) {
      deleteDebtMutation.mutate(debtId);
    }
  }

  function payDebtInstallment(
    debtId: string,
    actualAmountInCents?: number,
    author: string = 'Eu Zinho',
    paymentMethod: PaymentMethod = 'pix',
    paidAt?: string,
  ) {
    const debt = debts.find((d) => d.id === debtId);
    if (!debt) return;

    const isFree = debt.type === 'free';
    const amountToPay =
      actualAmountInCents ??
      (isFree ? (debt.remainingBalance ?? 0) : debt.installmentAmount);
    const installmentNumber =
      debt.currentInstallmentInMonth ?? Math.min(debt.totalInstallments, debt.paidInstallments + 1);
    const nextPaidInstallments = Math.min(
      debt.totalInstallments,
      Math.max(debt.paidInstallments + 1, installmentNumber),
    );

    setLocalDebts((prev) =>
      prev.map((d) => {
        if (d.id !== debtId) return d;
        if (isFree) {
          const nextPaidAmount = (d.paidAmount ?? 0) + amountToPay;
          const totalAmt = d.totalAmount ?? 0;
          return {
            ...d,
            paidAmount: nextPaidAmount,
            amortizedAmount: Math.min(totalAmt, nextPaidAmount),
            remainingBalance: Math.max(0, totalAmt - nextPaidAmount),
            isActive: nextPaidAmount < totalAmt,
          };
        }
        return {
          ...d,
          paidInstallments: nextPaidInstallments,
          isActive: nextPaidInstallments < d.totalInstallments,
        };
      }),
    );

    const dayPadded = String(Math.min(28, Math.max(1, debt.dueDay))).padStart(2, '0');
    const txDateIso =
      paidAt && /^\d{4}-\d{2}-\d{2}$/.test(paidAt)
        ? `${paidAt}T12:00:00.000Z`
        : `${monthYear}-${dayPadded}T12:00:00.000Z`;
    const description = isFree
      ? `${debt.title} - Amortização avulsa (${debt.creditor})`
      : `${debt.title} - Parcela ${installmentNumber}/${debt.totalInstallments} (${debt.creditor})`;

    const optimisticTx: FinanceTransaction = {
      id: `tx-debt-${debtId}-${monthYear}`,
      type: 'expense',
      amount: amountToPay,
      description,
      categoryId: debt.categoryId,
      author,
      authorName: author,
      paymentMethod,
      debtId,
      transactionDate: txDateIso,
      createdAt: new Date().toISOString(),
    };

    setLocalTransactions((prev) => [optimisticTx, ...prev]);

    if (txDateIso.startsWith(monthYear)) {
      queryClient.setQueryData<FinanceTransaction[]>(
        queryKeys.finance.transactions({ monthYear }),
        (old) => [optimisticTx, ...(old || [])],
      );
    }

    const isUuid = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(debtId);
    if (isUuid) {
      payDebtInstallmentMutation.mutate({
        id: debtId,
        monthYear,
        actualAmount: amountToPay,
        authorName: author,
        paymentMethod,
        ...(paidAt ? { paidAt } : {}),
      });
    }
  }

  function updateDebtPaymentDate(debtId: string, transactionId: string, paidAt: string) {
    if (!/^\d{4}-\d{2}-\d{2}$/.test(paidAt)) return;
    const nextIso = `${paidAt}T12:00:00.000Z`;
    const newMonthYear = paidAt.slice(0, 7);

    setLocalTransactions((prev) =>
      prev.map((tx) =>
        tx.id === transactionId && tx.debtId === debtId
          ? { ...tx, transactionDate: nextIso }
          : tx,
      ),
    );

    queryClient.setQueryData<FinanceTransaction[]>(
      queryKeys.finance.transactions({ monthYear }),
      (old) => {
        if (!old) return old;
        if (newMonthYear !== monthYear) {
          return old.filter((tx) => !(tx.id === transactionId && tx.debtId === debtId));
        }
        return old.map((tx) =>
          tx.id === transactionId && tx.debtId === debtId
            ? { ...tx, transactionDate: nextIso }
            : tx,
        );
      },
    );

    const isUuid =
      /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(debtId) &&
      /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(transactionId);

    if (isUuid) {
      updateDebtPaymentDateMutation.mutate({
        debtId,
        transactionId,
        paidAt,
      });
    }
  }

  function resetToDefaults() {
    setLocalCategories([...INITIAL_CATEGORIES, ...INITIAL_BUSINESS_CATEGORIES]);
    setLocalTransactions(INITIAL_TRANSACTIONS);
    setLocalRecurringBills(INITIAL_RECURRING_BILLS);
    setLocalDebts(INITIAL_DEBTS);
    setLocalBudgetCaps(INITIAL_BUDGET_CAPS);
    setLocalPlannedIncome(DEFAULT_PLANNED_INCOME);
    localStorage.removeItem(STORAGE_KEY_CATEGORIES);
    localStorage.removeItem(STORAGE_KEY_TRANSACTIONS);
    localStorage.removeItem(STORAGE_KEY_BILLS);
    localStorage.removeItem(STORAGE_KEY_DEBTS);
    localStorage.removeItem(STORAGE_KEY_CAPS);
    localStorage.removeItem(STORAGE_KEY_PLANNED_INCOME);
  }

  async function exportSpreadsheet(): Promise<ExportFinanceSpreadsheetResponse> {
    try {
      const apiExport = await exportFinanceSpreadsheetData(monthYear);
      if (apiExport && apiExport.sheets && apiExport.sheets.length > 0) {
        const hasAnyRows = apiExport.sheets.some(
          (s) => s.rows.length > 0 || (s.debts && s.debts.length > 0),
        );
        if (hasAnyRows || (localTransactions.length === 0 && localDebts.length === 0)) {
          return apiExport;
        }
      }
    } catch {
      // Fallback para dados locais caso a API esteja indisponível
    }

    const catMap = new Map(categories.map((c) => [c.id, c.name]));
    const sheetsMap = new Map<string, FinanceSpreadsheetRow[]>();
    sheetsMap.set(monthYear, []);

    for (const tx of localTransactions) {
      if ((tx.scope || 'personal') !== 'personal') continue;
      const m = (tx.transactionDate || `${monthYear}-01`).slice(0, 7);
      if (!/^\d{4}-\d{2}$/.test(m)) continue;
      if (!sheetsMap.has(m)) {
        sheetsMap.set(m, []);
      }
      sheetsMap.get(m)!.push({
        date: (tx.transactionDate || `${m}-01`).slice(0, 10),
        type: tx.type,
        categoryName: catMap.get(tx.categoryId) || 'Outros',
        description: tx.description,
        amount: tx.amount,
        paymentMethod: tx.paymentMethod,
        authorName: tx.authorName || tx.author || undefined,
      });
    }

    const sheets: FinanceSpreadsheetSheet[] = Array.from(sheetsMap.entries())
      .sort(([a], [b]) => a.localeCompare(b))
      .map(([m, rows]) => {
        const monthTxs = localTransactions.filter(
          (tx) => (tx.transactionDate || '').slice(0, 7) === m,
        );
        const sheetDebts: FinanceSpreadsheetDebtRow[] = localDebts
          .map((d) => enrichDebtForMonth(d, m, monthTxs, categories))
          .filter((d) => d.isProjectedInMonth && d.currentInstallmentInMonth !== null)
          .map((d) => ({
            title: d.title,
            creditor: d.creditor,
            categoryName: catMap.get(d.categoryId) || 'Outros',
            installmentAmount: d.installmentAmount,
            currentInstallment: d.currentInstallmentInMonth!,
            totalInstallments: d.totalInstallments,
            dueDay: d.dueDay,
            status: d.statusInMonth === 'paid' ? ('paid' as const) : ('pending' as const),
          }));

        return {
          monthYear: m,
          budget: {
            totalIncomeTarget: plannedIncome,
            categoryBudgets: expenseCategories.map((c) => ({
              categoryName: c.name,
              plannedAmount: budgetCaps[c.id] ?? 0,
            })),
          },
          ...(sheetDebts.length > 0 ? { debts: sheetDebts } : {}),
          rows: rows.sort((a, b) => a.date.localeCompare(b.date)),
        };
      });

    return { sheets };
  }

  async function importSpreadsheet(
    input: ImportFinanceSpreadsheetInput,
  ): Promise<ImportFinanceSpreadsheetResult> {
    // Atualiza também o estado local para sincronia imediata
    const importedMonthsSet = new Set(input.sheets.map((s) => s.monthYear));
    const nextCategories = [...localCategories];
    let localCreatedCats = 0;
    let localTotalTx = 0;
    let localUpdatedBudgets = 0;
    let localUpdatedDebts = 0;
    let nextPlannedIncome = localPlannedIncome;
    const nextBudgetCaps: Record<string, number> = { ...localBudgetCaps };

    const newLocalTx: FinanceTransaction[] = [];
    for (const sheet of input.sheets) {
      if (sheet.budget) {
        localUpdatedBudgets++;
        const sheetCaps: Record<string, number> = {};
        for (const catBudget of sheet.budget.categoryBudgets) {
          const normalizedName = catBudget.categoryName.trim().toLowerCase();
          if (!normalizedName) continue;
          let cat =
            nextCategories.find(
              (c) => c.name.trim().toLowerCase() === normalizedName && (c.type || 'expense') === 'expense',
            ) || nextCategories.find((c) => c.name.trim().toLowerCase() === normalizedName);

          if (!cat) {
            cat = {
              id: `cat-${Date.now()}-${localCreatedCats}`,
              name: catBudget.categoryName.trim(),
              color: 'indigo',
              icon: 'Tag',
              type: 'expense',
              isDefault: false,
            };
            nextCategories.push(cat);
            localCreatedCats++;
          }
          sheetCaps[cat.id] = catBudget.plannedAmount;
        }

        if (sheet.monthYear === monthYear || input.sheets.length === 1) {
          nextPlannedIncome = sheet.budget.totalIncomeTarget;
          Object.assign(nextBudgetCaps, sheetCaps);
        }
      }

      for (const row of sheet.rows) {
        localTotalTx++;
        const normalizedName = row.categoryName.trim().toLowerCase();
        let cat =
          nextCategories.find(
            (c) => c.name.trim().toLowerCase() === normalizedName && c.type === row.type,
          ) || nextCategories.find((c) => c.name.trim().toLowerCase() === normalizedName);

        if (!cat) {
          cat = {
            id: `cat-${Date.now()}-${localCreatedCats}`,
            name: row.categoryName.trim(),
            color: row.type === 'income' ? 'emerald' : 'indigo',
            icon: row.type === 'income' ? 'TrendingUp' : 'Tag',
            type: row.type,
            isDefault: false,
          };
          nextCategories.push(cat);
          localCreatedCats++;
        }

        newLocalTx.push({
          id: `tx-imp-${sheet.monthYear}-${localTotalTx}-${Date.now()}`,
          type: row.type,
          amount: row.amount,
          description: row.description,
          categoryId: cat.id,
          author: row.authorName || 'Eu',
          authorName: row.authorName,
          paymentMethod: row.paymentMethod,
          transactionDate: `${row.date}T12:00:00.000Z`,
          createdAt: new Date().toISOString(),
        });
      }
    }

    // Consolida dívidas da planilha localmente caso alguma aba possua a seção de dívidas
    const hasDebtsSection = input.sheets.some((s) => s.debts !== undefined);
    if (hasDebtsSection) {
      const consolidatedDebts = new Map<
        string,
        {
          title: string;
          creditor: string;
          categoryId: string;
          installmentAmount: number;
          totalInstallments: number;
          paidInstallments: number;
          startMonthYear: string;
          dueDay: number;
        }
      >();

      const sortedSheets = [...input.sheets].sort((a, b) =>
        a.monthYear.localeCompare(b.monthYear),
      );
      for (const sheet of sortedSheets) {
        if (!sheet.debts) continue;
        for (const debtRow of sheet.debts) {
          const normalizedCatName = debtRow.categoryName.trim().toLowerCase();
          let cat =
            nextCategories.find(
              (c) =>
                c.name.trim().toLowerCase() === normalizedCatName &&
                (c.type || 'expense') === 'expense',
            ) || nextCategories.find((c) => c.name.trim().toLowerCase() === normalizedCatName);

          if (!cat) {
            cat = {
              id: `cat-${Date.now()}-${localCreatedCats}`,
              name: debtRow.categoryName.trim(),
              color: 'indigo',
              icon: 'Tag',
              type: 'expense',
              isDefault: false,
            };
            nextCategories.push(cat);
            localCreatedCats++;
          }

          const inferredStartMonthYear = addMonthsToYearMonth(
            sheet.monthYear,
            -(debtRow.currentInstallment - 1),
          );
          const inferredPaidInstallments =
            debtRow.status === 'paid'
              ? debtRow.currentInstallment
              : Math.max(0, debtRow.currentInstallment - 1);

          const key = `${debtRow.title.trim().toLowerCase()}::${debtRow.creditor.trim().toLowerCase()}`;
          const existing = consolidatedDebts.get(key);
          if (!existing) {
            consolidatedDebts.set(key, {
              title: debtRow.title.trim(),
              creditor: debtRow.creditor.trim(),
              categoryId: cat.id,
              installmentAmount: debtRow.installmentAmount,
              totalInstallments: debtRow.totalInstallments,
              paidInstallments: Math.min(inferredPaidInstallments, debtRow.totalInstallments),
              startMonthYear: inferredStartMonthYear,
              dueDay: debtRow.dueDay,
            });
          } else {
            existing.categoryId = cat.id;
            existing.installmentAmount = debtRow.installmentAmount;
            existing.totalInstallments = Math.max(
              existing.totalInstallments,
              debtRow.totalInstallments,
            );
            existing.paidInstallments = Math.min(
              existing.totalInstallments,
              Math.max(existing.paidInstallments, inferredPaidInstallments),
            );
            existing.dueDay = debtRow.dueDay;
            if (inferredStartMonthYear < existing.startMonthYear) {
              existing.startMonthYear = inferredStartMonthYear;
            }
          }
        }
      }

      const nextDebts: FinanceDebt[] = Array.from(consolidatedDebts.values()).map((d, idx) =>
        enrichDebtForMonth(
          {
            id: `debt-imp-${Date.now()}-${idx}`,
            title: d.title,
            creditor: d.creditor,
            categoryId: d.categoryId,
            installmentAmount: d.installmentAmount,
            totalInstallments: d.totalInstallments,
            paidInstallments: d.paidInstallments,
            startMonthYear: d.startMonthYear,
            dueDay: d.dueDay,
            isActive: d.paidInstallments < d.totalInstallments,
            totalAmount: d.installmentAmount * d.totalInstallments,
            amortizedAmount: d.installmentAmount * d.paidInstallments,
            remainingBalance: d.installmentAmount * (d.totalInstallments - d.paidInstallments),
            remainingInstallments: d.totalInstallments - d.paidInstallments,
            progressPercentage:
              d.totalInstallments > 0
                ? Math.round((d.paidInstallments / d.totalInstallments) * 100)
                : 100,
            currentInstallmentInMonth: null,
            isProjectedInMonth: false,
            statusInMonth: 'not_applicable',
            paidAmountInMonth: undefined,
          },
          monthYear,
          newLocalTx,
          nextCategories,
        ),
      );
      localUpdatedDebts = nextDebts.length;
      setLocalDebts(nextDebts);
    }

    if (localCreatedCats > 0) {
      setLocalCategories(nextCategories);
    }

    if (localUpdatedBudgets > 0) {
      setLocalPlannedIncome(nextPlannedIncome);
      setLocalBudgetCaps(nextBudgetCaps);
    }

    setLocalTransactions((prev) => {
      const kept = prev.filter((tx) => {
        const m = (tx.transactionDate || '').slice(0, 7);
        return !importedMonthsSet.has(m);
      });
      return [...newLocalTx, ...kept];
    });

    try {
      const apiResult = await importFinanceSpreadsheetData(input);
      // Como o servidor agora é a fonte da verdade para os meses importados, limpa duplicatas locais daqueles meses
      setLocalTransactions((prev) =>
        prev.filter((tx) => !importedMonthsSet.has((tx.transactionDate || '').slice(0, 7))),
      );
      await Promise.all([
        queryClient.invalidateQueries({ queryKey: queryKeys.finance.categories }),
        queryClient.invalidateQueries({ queryKey: ['finance', 'transactions'] }),
        queryClient.invalidateQueries({ queryKey: ['finance', 'debts'] }),
        queryClient.invalidateQueries({ queryKey: ['finance', 'budget'] }),
        queryClient.invalidateQueries({ queryKey: ['finance', 'summary'] }),
      ]);
      return apiResult;
    } catch {
      return {
        importedMonths: input.sheets.map((s) => s.monthYear),
        totalTransactions: localTotalTx,
        createdCategories: localCreatedCats,
        updatedBudgets: localUpdatedBudgets,
        updatedDebts: localUpdatedDebts,
      };
    }
  }

  return {
    scope,
    categories,
    expenseCategories,
    incomeCategories,
    personalIncomeCategories,
    transactions,
    recurringBills,
    debts,
    projectedDebtsInMonth,
    pendingDebtsInMonth,
    pendingDebtsAmount,
    amortizationSchedule,
    budgetCaps,
    plannedIncome,
    totalBudgetCaps,
    plannedSavings,
    totalIncome,
    totalExpenses,
    totalWithdrawals,
    balance,
    cashFlowBalance,
    pendingBillsCount,
    pendingBillsAmount,
    categoryExpenses,
    isLoading:
      categoriesQuery.isLoading ||
      transactionsQuery.isLoading ||
      recurringBillsQuery.isLoading ||
      debtsQuery.isLoading ||
      budgetQuery.isLoading,
    isError:
      categoriesQuery.isError &&
      transactionsQuery.isError &&
      recurringBillsQuery.isError &&
      debtsQuery.isError &&
      budgetQuery.isError,
    addTransaction,
    withdrawToPersonal,
    deleteTransaction,
    addCategory,
    updateBudgetCap,
    updatePlannedBudget,
    setPlannedIncome,
    payRecurringBill,
    addRecurringBill,
    deleteRecurringBill,
    toggleSkipRecurringBill,
    addDebt,
    updateDebt,
    deleteDebt,
    payDebtInstallment,
    updateDebtPaymentDate,
    resetToDefaults,
    exportSpreadsheet,
    importSpreadsheet,
  };
}

