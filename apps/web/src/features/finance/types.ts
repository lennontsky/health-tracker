import type {
  CreateBusinessWithdrawalInput,
  FinanceScope,
  PaymentMethod,
  TransactionType,
} from '@health-tracker/shared';

export type { CreateBusinessWithdrawalInput, FinanceScope, PaymentMethod, TransactionType };

export type FinanceCategory = {
  id: string;
  name: string;
  color: string;
  icon: string;
  type?: TransactionType;
  scope?: FinanceScope;
  isDefault?: boolean;
};

export type FinanceTransaction = {
  id: string;
  type: TransactionType;
  scope?: FinanceScope;
  linkedTransactionId?: string | null;
  amount: number; // Em centavos
  description: string;
  categoryId: string;
  author?: string;
  authorName?: string | null;
  paymentMethod: PaymentMethod;
  subjectName?: string; // ADR-001 (ex: '🐾 Rex', '👶 Nina')
  subjectId?: string | null;
  transactionDate: string; // ISO-8601
  recurringBillId?: string | null;
  debtId?: string | null;
  createdAt: string;
};

export type FinanceRecurringBill = {
  id: string;
  title: string;
  categoryId: string;
  expectedAmount: number; // Em centavos
  dueDay: number; // 1 a 31
  status: 'pending' | 'paid';
  paidAmount?: number; // Em centavos quando pago
  paidAt?: string;
  paidTransactionId?: string;
  isActive?: boolean;
  skippedThisMonth?: boolean;
};

export type FinanceDebtType = 'installments' | 'free';

export type FinanceDebtPaymentItem = {
  transactionId: string;
  amount: number;
  paidAt: string;
  description: string;
  paymentMethod: PaymentMethod;
  authorName?: string | null;
};

export type FinanceDebt = {
  id: string;
  title: string;
  creditor: string;
  categoryId: string;
  type?: FinanceDebtType;
  installmentAmount: number; // Em centavos
  totalInstallments: number;
  paidInstallments: number;
  totalAmount?: number | null; // Em centavos
  paidAmount?: number; // Em centavos
  startMonthYear: string; // 'YYYY-MM'
  dueDay: number; // 1 a 31
  isActive?: boolean;
  createdAt?: string;
  currentInstallmentInMonth?: number | null;
  isProjectedInMonth?: boolean;
  statusInMonth?: 'paid' | 'pending' | 'not_applicable';
  paidAmountInMonth?: number;
  paidAtInMonth?: string;
  paidTransactionIdInMonth?: string;
  payments?: FinanceDebtPaymentItem[];
  amortizedAmount?: number;
  remainingBalance?: number;
  remainingInstallments?: number;
  progressPercentage?: number;
  category?: FinanceCategory | null;
};

export type FinanceBudget = {
  monthYear: string; // '2026-10'
  totalIncomeTarget: number; // Em centavos
  categoryCaps: Record<string, number>; // categoryId -> cap in cents
};

export type FinanceSummary = {
  monthYear: string;
  totalIncome: number;
  totalExpenses: number;
  balance: number;
  plannedIncome: number;
  budgetCaps: Record<string, number>;
  categoryExpenses: Record<string, number>;
  pendingBillsCount: number;
};
