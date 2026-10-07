export type PaymentMethod = 'pix' | 'credit_card' | 'debit_card' | 'meal_voucher' | 'cash';

export type TransactionType = 'expense' | 'income';

export type FinanceCategory = {
  id: string;
  name: string;
  color: string;
  icon: string;
  type?: TransactionType;
  isDefault?: boolean;
};

export type FinanceTransaction = {
  id: string;
  type: TransactionType;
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
