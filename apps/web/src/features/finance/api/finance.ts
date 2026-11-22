import { api } from '../../../lib/api-client';
import type {
  CreateBusinessWithdrawalInput,
  CreateFinanceCategoryInput,
  CreateFinanceDebtInput,
  CreateFinanceRecurringBillInput,
  CreateFinanceTransactionInput,
  ExportFinanceSpreadsheetResponse,
  FinanceScope,
  ImportFinanceSpreadsheetInput,
  ImportFinanceSpreadsheetResult,
  PayFinanceDebtInstallmentInput,
  PayFinanceRecurringBillInput,
  UpdateFinanceBudgetInput,
  UpdateFinanceCategoryInput,
  UpdateFinanceDebtInput,
  UpdateFinanceDebtPaymentDateInput,
  UpdateFinanceRecurringBillInput,
  UpdateFinanceTransactionInput,
} from '@health-tracker/shared';
import type {
  FinanceCategory,
  FinanceDebt,
  FinanceRecurringBill,
  FinanceSummary,
  FinanceTransaction,
} from '../types';

// ==========================================
// CATEGORIAS
// ==========================================

export async function fetchFinanceCategories(
  scope: FinanceScope = 'personal',
): Promise<FinanceCategory[]> {
  const query = scope !== 'personal' ? `?scope=${encodeURIComponent(scope)}` : '';
  return api.get<FinanceCategory[]>(`/api/finance/categories${query}`);
}

export async function createFinanceCategory(
  data: CreateFinanceCategoryInput,
): Promise<FinanceCategory> {
  return api.post<FinanceCategory>('/api/finance/categories', data);
}

export async function updateFinanceCategory(
  id: string,
  data: UpdateFinanceCategoryInput,
): Promise<FinanceCategory> {
  return api.patch<FinanceCategory>(`/api/finance/categories/${id}`, data);
}

export async function deleteFinanceCategory(id: string): Promise<void> {
  return api.delete<void>(`/api/finance/categories/${id}`);
}

// ==========================================
// TRANSAÇÕES
// ==========================================

export async function fetchFinanceTransactions(filters?: {
  monthYear?: string;
  type?: 'expense' | 'income';
  authorName?: string;
  categoryId?: string;
  subjectId?: string;
  scope?: FinanceScope;
}): Promise<FinanceTransaction[]> {
  const params = new URLSearchParams();
  if (filters?.monthYear) params.append('monthYear', filters.monthYear);
  if (filters?.type) params.append('type', filters.type);
  if (filters?.authorName) params.append('authorName', filters.authorName);
  if (filters?.categoryId) params.append('categoryId', filters.categoryId);
  if (filters?.subjectId) params.append('subjectId', filters.subjectId);
  if (filters?.scope) params.append('scope', filters.scope);

  const query = params.toString();
  return api.get<FinanceTransaction[]>(
    `/api/finance/transactions${query ? `?${query}` : ''}`,
  );
}

export async function createFinanceTransaction(
  data: CreateFinanceTransactionInput,
): Promise<FinanceTransaction> {
  return api.post<FinanceTransaction>('/api/finance/transactions', data);
}

export async function createBusinessWithdrawal(
  data: CreateBusinessWithdrawalInput,
): Promise<{
  businessTransaction: FinanceTransaction;
  personalTransaction: FinanceTransaction;
}> {
  return api.post('/api/finance/business/withdrawals', data);
}

export async function updateFinanceTransaction(
  id: string,
  data: UpdateFinanceTransactionInput,
): Promise<FinanceTransaction> {
  return api.patch<FinanceTransaction>(`/api/finance/transactions/${id}`, data);
}

export async function deleteFinanceTransaction(id: string): Promise<void> {
  return api.delete<void>(`/api/finance/transactions/${id}`);
}

// ==========================================
// CONTAS FIXAS RECORRENTES
// ==========================================

export async function fetchFinanceRecurringBills(
  monthYear?: string,
): Promise<FinanceRecurringBill[]> {
  const query = monthYear ? `?monthYear=${monthYear}` : '';
  return api.get<FinanceRecurringBill[]>(`/api/finance/recurring-bills${query}`);
}

export async function createFinanceRecurringBill(
  data: CreateFinanceRecurringBillInput,
): Promise<FinanceRecurringBill> {
  return api.post<FinanceRecurringBill>('/api/finance/recurring-bills', data);
}

export async function updateFinanceRecurringBill(
  id: string,
  data: UpdateFinanceRecurringBillInput,
): Promise<FinanceRecurringBill> {
  return api.patch<FinanceRecurringBill>(`/api/finance/recurring-bills/${id}`, data);
}

export async function deleteFinanceRecurringBill(id: string): Promise<void> {
  return api.delete<void>(`/api/finance/recurring-bills/${id}`);
}

export async function payFinanceRecurringBill(
  id: string,
  data: PayFinanceRecurringBillInput,
): Promise<{ billId: string; paidAmount: number; transaction: FinanceTransaction }> {
  return api.post(`/api/finance/recurring-bills/${id}/pay`, data);
}

export async function toggleSkipFinanceRecurringBill(
  id: string,
  data: { monthYear: string; skipped?: boolean },
): Promise<{ recurringBillId: string; monthYear: string; skippedThisMonth: boolean }> {
  return api.post(`/api/finance/recurring-bills/${id}/toggle-skip`, data);
}

// ==========================================
// DÍVIDAS, EMPRÉSTIMOS E PARCELAMENTOS (Issue #129)
// ==========================================

export async function fetchFinanceDebts(monthYear?: string): Promise<FinanceDebt[]> {
  const query = monthYear ? `?monthYear=${monthYear}` : '';
  return api.get<FinanceDebt[]>(`/api/finance/debts${query}`);
}

export async function createFinanceDebt(data: CreateFinanceDebtInput): Promise<FinanceDebt> {
  return api.post<FinanceDebt>('/api/finance/debts', data);
}

export async function updateFinanceDebt(
  id: string,
  data: UpdateFinanceDebtInput,
): Promise<FinanceDebt> {
  return api.patch<FinanceDebt>(`/api/finance/debts/${id}`, data);
}

export async function deleteFinanceDebt(id: string): Promise<void> {
  return api.delete<void>(`/api/finance/debts/${id}`);
}

export async function payFinanceDebtInstallment(
  id: string,
  data: PayFinanceDebtInstallmentInput,
): Promise<{
  debtId: string;
  paidAmount: number;
  installmentNumber: number;
  debt: FinanceDebt;
  transaction: FinanceTransaction;
}> {
  return api.post(`/api/finance/debts/${id}/pay`, data);
}

export async function updateFinanceDebtPaymentDate(
  debtId: string,
  transactionId: string,
  data: UpdateFinanceDebtPaymentDateInput,
): Promise<{
  debtId: string;
  transaction: FinanceTransaction;
}> {
  return api.patch(`/api/finance/debts/${debtId}/payments/${transactionId}`, data);
}

// ==========================================
// ORÇAMENTO E RESUMO MENSAL
// ==========================================

export async function fetchFinanceBudget(monthYear: string): Promise<{
  monthYear: string;
  totalIncomeTarget: number;
  categoryCaps: Record<string, number>;
}> {
  return api.get(`/api/finance/budgets/${monthYear}`);
}

export async function saveFinanceBudget(
  monthYear: string,
  data: UpdateFinanceBudgetInput,
): Promise<{
  monthYear: string;
  totalIncomeTarget: number;
  categoryCaps: Record<string, number>;
}> {
  return api.put(`/api/finance/budgets/${monthYear}`, data);
}

export async function fetchFinanceSummary(monthYear: string): Promise<FinanceSummary> {
  return api.get<FinanceSummary>(`/api/finance/summary/${monthYear}`);
}

// ==========================================
// PLANILHA MENSAL (.XLSX)
// ==========================================

export async function exportFinanceSpreadsheetData(
  monthYear?: string,
): Promise<ExportFinanceSpreadsheetResponse> {
  const query = monthYear ? `?monthYear=${encodeURIComponent(monthYear)}` : '';
  return api.get<ExportFinanceSpreadsheetResponse>(
    `/api/finance/spreadsheet/export${query}`,
  );
}

export async function importFinanceSpreadsheetData(
  data: ImportFinanceSpreadsheetInput,
): Promise<ImportFinanceSpreadsheetResult> {
  return api.post<ImportFinanceSpreadsheetResult>(
    '/api/finance/spreadsheet/import',
    data,
  );
}

