import { z } from 'zod';

export const paymentMethodSchema = z.enum([
  'pix',
  'credit_card',
  'debit_card',
  'meal_voucher',
  'cash',
]);

export type PaymentMethod = z.infer<typeof paymentMethodSchema>;

export const transactionTypeSchema = z.enum(['expense', 'income']);

export type TransactionType = z.infer<typeof transactionTypeSchema>;

// Categorias
export const createFinanceCategorySchema = z.object({
  name: z.string().min(1, 'Nome da categoria é obrigatório'),
  color: z.string().default('indigo'),
  icon: z.string().default('Tag'),
  type: transactionTypeSchema.default('expense'),
  isDefault: z.boolean().default(false),
});

export type CreateFinanceCategoryInput = z.infer<typeof createFinanceCategorySchema>;

export const updateFinanceCategorySchema = createFinanceCategorySchema.partial();

export type UpdateFinanceCategoryInput = z.infer<typeof updateFinanceCategorySchema>;

export const financeCategorySchema = createFinanceCategorySchema.extend({
  id: z.string().uuid(),
  userId: z.string().uuid(),
  familyId: z.string().uuid().nullable().optional(),
  createdAt: z.string(),
});

export type FinanceCategory = z.infer<typeof financeCategorySchema>;

// Transações (Despesas e Receitas)
export const createFinanceTransactionSchema = z.object({
  type: transactionTypeSchema.default('expense'),
  amount: z.number().int().min(1, 'O valor deve ser positivo e em centavos'),
  description: z.string().min(1, 'Descrição é obrigatória'),
  categoryId: z.string().uuid('ID da categoria inválido'),
  paymentMethod: paymentMethodSchema.default('pix'),
  authorName: z.string().optional(),
  subjectId: z.string().uuid().optional(),
  transactionDate: z.string().optional(),
  recurringBillId: z.string().uuid().optional(),
});

export type CreateFinanceTransactionInput = z.infer<typeof createFinanceTransactionSchema>;

export const updateFinanceTransactionSchema = createFinanceTransactionSchema.partial();

export type UpdateFinanceTransactionInput = z.infer<typeof updateFinanceTransactionSchema>;

export const financeTransactionSchema = createFinanceTransactionSchema.extend({
  id: z.string().uuid(),
  userId: z.string().uuid(),
  familyId: z.string().uuid().nullable().optional(),
  createdByUserId: z.string().uuid().nullable().optional(),
  transactionDate: z.string(),
  createdAt: z.string(),
});

export type FinanceTransaction = z.infer<typeof financeTransactionSchema>;

// Contas Fixas Recorrentes
export const createFinanceRecurringBillSchema = z.object({
  title: z.string().min(1, 'Título é obrigatório'),
  categoryId: z.string().uuid('ID da categoria inválido'),
  expectedAmount: z.number().int().min(1, 'O valor previsto deve ser positivo e em centavos'),
  dueDay: z.number().int().min(1).max(31, 'Dia de vencimento deve ser entre 1 e 31'),
});

export type CreateFinanceRecurringBillInput = z.infer<typeof createFinanceRecurringBillSchema>;

export const updateFinanceRecurringBillSchema = createFinanceRecurringBillSchema.partial().extend({
  isActive: z.boolean().optional(),
});

export type UpdateFinanceRecurringBillInput = z.infer<typeof updateFinanceRecurringBillSchema>;

export const payFinanceRecurringBillSchema = z.object({
  actualAmount: z.number().int().min(1, 'Valor efetivo deve ser positivo e em centavos'),
  paymentMethod: paymentMethodSchema.default('pix'),
  authorName: z.string().optional(),
});

export type PayFinanceRecurringBillInput = z.infer<typeof payFinanceRecurringBillSchema>;

export const financeRecurringBillSchema = createFinanceRecurringBillSchema.extend({
  id: z.string().uuid(),
  userId: z.string().uuid(),
  familyId: z.string().uuid().nullable().optional(),
  isActive: z.boolean(),
  createdAt: z.string(),
});

export type FinanceRecurringBill = z.infer<typeof financeRecurringBillSchema>;

// Planejamento Orçamentário Mensal
export const updateFinanceBudgetSchema = z.object({
  totalIncomeTarget: z.number().int().min(0, 'Renda prevista deve ser não negativa e em centavos'),
  categoryCaps: z.record(z.string(), z.number().int().min(0)),
});

export type UpdateFinanceBudgetInput = z.infer<typeof updateFinanceBudgetSchema>;

export const financeBudgetSchema = z.object({
  id: z.string().uuid(),
  userId: z.string().uuid(),
  familyId: z.string().uuid().nullable().optional(),
  monthYear: z.string().regex(/^\d{4}-\d{2}$/, 'Formato deve ser YYYY-MM'),
  totalIncomeTarget: z.number().int().nonnegative(),
  categoryCaps: z.record(z.string(), z.number().int().nonnegative()),
  createdAt: z.string(),
});

export type FinanceBudget = z.infer<typeof financeBudgetSchema>;
