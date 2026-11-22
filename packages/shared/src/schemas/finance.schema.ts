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

export const financeScopeSchema = z.enum(['personal', 'business']);

export type FinanceScope = z.infer<typeof financeScopeSchema>;

// Categorias
export const createFinanceCategorySchema = z.object({
  name: z.string().min(1, 'Nome da categoria é obrigatório'),
  color: z.string().default('indigo'),
  icon: z.string().default('Tag'),
  type: transactionTypeSchema.default('expense'),
  isDefault: z.boolean().default(false),
  scope: financeScopeSchema.default('personal'),
});

export type CreateFinanceCategoryInput = z.input<typeof createFinanceCategorySchema>;

export const updateFinanceCategorySchema = createFinanceCategorySchema.partial();

export type UpdateFinanceCategoryInput = z.infer<typeof updateFinanceCategorySchema>;

export const financeCategorySchema = createFinanceCategorySchema.extend({
  id: z.string().uuid(),
  userId: z.string().uuid(),
  familyId: z.string().uuid().nullable().optional(),
  scope: financeScopeSchema.default('personal'),
  createdAt: z.string(),
});

export type FinanceCategory = z.infer<typeof financeCategorySchema>;

// Transações (Despesas e Receitas)
export const createFinanceTransactionSchema = z.object({
  type: transactionTypeSchema.default('expense'),
  scope: financeScopeSchema.default('personal'),
  amount: z.number().int().min(1, 'O valor deve ser positivo e em centavos'),
  description: z.string().min(1, 'Descrição é obrigatória'),
  categoryId: z.string().uuid('ID da categoria inválido'),
  paymentMethod: paymentMethodSchema.default('pix'),
  authorName: z.string().optional(),
  subjectId: z.string().uuid().optional(),
  transactionDate: z.string().optional(),
  recurringBillId: z.string().uuid().optional(),
  debtId: z.string().uuid().optional(),
});

export type CreateFinanceTransactionInput = z.input<typeof createFinanceTransactionSchema>;

export const updateFinanceTransactionSchema = createFinanceTransactionSchema.partial();

export type UpdateFinanceTransactionInput = z.infer<typeof updateFinanceTransactionSchema>;

export const financeTransactionSchema = createFinanceTransactionSchema.extend({
  id: z.string().uuid(),
  userId: z.string().uuid(),
  familyId: z.string().uuid().nullable().optional(),
  createdByUserId: z.string().uuid().nullable().optional(),
  scope: financeScopeSchema.default('personal'),
  linkedTransactionId: z.string().uuid().nullable().optional(),
  transactionDate: z.string(),
  createdAt: z.string(),
});

export type FinanceTransaction = z.infer<typeof financeTransactionSchema>;

// Retirada PJ -> PF (Transação Vinculada)
export const createBusinessWithdrawalSchema = z.object({
  amount: z.number().int().min(1, 'O valor deve ser positivo e em centavos'),
  description: z.string().min(1, 'Descrição é obrigatória').default('Retirada / Pró-labore'),
  paymentMethod: paymentMethodSchema.default('pix'),
  transactionDate: z.string().optional(),
  businessCategoryId: z.string().uuid('ID da categoria PJ inválido').optional(),
  personalCategoryId: z.string().uuid('ID da categoria PF inválido').optional(),
});

export type CreateBusinessWithdrawalInput = z.input<typeof createBusinessWithdrawalSchema>;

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

export const toggleSkipFinanceRecurringBillSchema = z.object({
  monthYear: z.string().regex(/^\d{4}-\d{2}$/, 'Formato deve ser YYYY-MM'),
  skipped: z.boolean().optional(),
});

export type ToggleSkipFinanceRecurringBillInput = z.infer<typeof toggleSkipFinanceRecurringBillSchema>;

export const financeRecurringBillSchema = createFinanceRecurringBillSchema.extend({
  id: z.string().uuid(),
  userId: z.string().uuid(),
  familyId: z.string().uuid().nullable().optional(),
  isActive: z.boolean(),
  skippedThisMonth: z.boolean().optional(),
  createdAt: z.string(),
});

export type FinanceRecurringBill = z.infer<typeof financeRecurringBillSchema>;

// Dívidas, Empréstimos e Parcelamentos Longos (Issue #129, #195)
export const financeDebtTypeSchema = z.enum(['installments', 'free']);
export type FinanceDebtType = z.infer<typeof financeDebtTypeSchema>;

export const createFinanceDebtSchema = z.object({
  title: z.string().min(1, 'Descrição da dívida é obrigatória'),
  creditor: z.string().min(1, 'Instituição/credor é obrigatório'),
  categoryId: z.string().uuid('ID da categoria inválido'),
  type: financeDebtTypeSchema.default('installments'),
  installmentAmount: z.number().int().min(0, 'O valor da parcela deve ser não-negativo').default(0),
  totalInstallments: z.number().int().min(1, 'O total de parcelas deve ser pelo menos 1').default(1),
  paidInstallments: z.number().int().min(0).default(0),
  totalAmount: z.number().int().min(0).optional().nullable(),
  paidAmount: z.number().int().min(0).default(0),
  startMonthYear: z.string().regex(/^\d{4}-\d{2}$/, 'Mês de início deve ser YYYY-MM'),
  dueDay: z.number().int().min(1).max(31, 'Dia de vencimento deve ser entre 1 e 31').default(10),
});

export type CreateFinanceDebtInput = z.infer<typeof createFinanceDebtSchema>;

export const updateFinanceDebtSchema = createFinanceDebtSchema.partial().extend({
  isActive: z.boolean().optional(),
});

export type UpdateFinanceDebtInput = z.infer<typeof updateFinanceDebtSchema>;

function isNotFutureDateString(val: string): boolean {
  const now = new Date();
  const localToday = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}-${String(now.getDate()).padStart(2, '0')}`;
  const utcToday = now.toISOString().slice(0, 10);
  const maxAllowed = localToday > utcToday ? localToday : utcToday;
  return val <= maxAllowed;
}

export const payFinanceDebtInstallmentSchema = z.object({
  monthYear: z.string().regex(/^\d{4}-\d{2}$/, 'Formato deve ser YYYY-MM').optional(),
  actualAmount: z.number().int().min(1, 'Valor efetivo deve ser positivo e em centavos').optional(),
  paymentMethod: paymentMethodSchema.default('pix'),
  authorName: z.string().optional(),
  paidAt: z
    .string()
    .regex(/^\d{4}-\d{2}-\d{2}$/, 'Data deve estar no formato YYYY-MM-DD')
    .refine(isNotFutureDateString, 'A data do pagamento não pode ser futura')
    .optional(),
});

export type PayFinanceDebtInstallmentInput = z.infer<typeof payFinanceDebtInstallmentSchema>;

export const financeDebtPaymentItemSchema = z.object({
  transactionId: z.string(),
  amount: z.number().int(),
  paidAt: z.string(),
  description: z.string(),
  paymentMethod: paymentMethodSchema,
  authorName: z.string().nullable().optional(),
});

export type FinanceDebtPaymentItem = z.infer<typeof financeDebtPaymentItemSchema>;

export const updateFinanceDebtPaymentDateSchema = z.object({
  paidAt: z
    .string()
    .regex(/^\d{4}-\d{2}-\d{2}$/, 'Data deve estar no formato YYYY-MM-DD')
    .refine(isNotFutureDateString, 'A data do pagamento não pode ser futura'),
});

export type UpdateFinanceDebtPaymentDateInput = z.infer<
  typeof updateFinanceDebtPaymentDateSchema
>;

export const financeDebtSchema = createFinanceDebtSchema.extend({
  id: z.string().uuid(),
  userId: z.string().uuid(),
  familyId: z.string().uuid().nullable().optional(),
  type: financeDebtTypeSchema,
  totalAmount: z.number().int().optional().nullable(),
  paidAmount: z.number().int().optional().default(0),
  isActive: z.boolean(),
  createdAt: z.string(),
  currentInstallmentInMonth: z.number().int().nullable().optional(),
  isProjectedInMonth: z.boolean().optional(),
  statusInMonth: z.enum(['paid', 'pending', 'not_applicable']).optional(),
  paidAmountInMonth: z.number().int().optional(),
  paidAtInMonth: z.string().optional(),
  paidTransactionIdInMonth: z.string().optional(),
  payments: z.array(financeDebtPaymentItemSchema).optional(),
  amortizedAmount: z.number().int().optional(),
  remainingBalance: z.number().int().optional(),
  remainingInstallments: z.number().int().optional(),
  progressPercentage: z.number().optional(),
});

export type FinanceDebt = z.infer<typeof financeDebtSchema>;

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

// Exportação e Importação de Planilha Mensal (.xlsx)
export const financeSpreadsheetCategoryBudgetSchema = z.object({
  categoryName: z.string().min(1, 'Nome da categoria é obrigatório'),
  plannedAmount: z.number().int().min(0, 'O valor planejado deve ser não negativo e em centavos'),
  actualAmount: z.number().int().min(0).optional(),
});

export type FinanceSpreadsheetCategoryBudget = z.infer<
  typeof financeSpreadsheetCategoryBudgetSchema
>;

export const financeSpreadsheetBudgetSchema = z.object({
  totalIncomeTarget: z.number().int().min(0).default(0),
  categoryBudgets: z.array(financeSpreadsheetCategoryBudgetSchema).default([]),
});

export type FinanceSpreadsheetBudget = z.infer<typeof financeSpreadsheetBudgetSchema>;

export const financeSpreadsheetDebtRowSchema = z.object({
  title: z.string().min(1, 'Descrição da dívida é obrigatória'),
  creditor: z.string().min(1, 'Credor é obrigatório'),
  categoryName: z.string().min(1, 'Nome da categoria é obrigatório'),
  installmentAmount: z.number().int().min(1, 'O valor da parcela deve ser positivo e em centavos'),
  currentInstallment: z.number().int().min(1),
  totalInstallments: z.number().int().min(1),
  dueDay: z.number().int().min(1).max(31).default(10),
  status: z.enum(['paid', 'pending']).default('pending'),
});

export type FinanceSpreadsheetDebtRow = z.infer<typeof financeSpreadsheetDebtRowSchema>;

export const financeSpreadsheetRowSchema = z.object({
  date: z.string().regex(/^\d{4}-\d{2}-\d{2}$/, 'Data deve estar no formato YYYY-MM-DD'),
  type: transactionTypeSchema.default('expense'),
  categoryName: z.string().min(1, 'Nome da categoria é obrigatório'),
  description: z.string().min(1, 'Descrição é obrigatória'),
  amount: z.number().int().min(1, 'O valor deve ser positivo e em centavos'),
  paymentMethod: paymentMethodSchema.default('pix'),
  authorName: z.string().optional(),
});

export type FinanceSpreadsheetRow = z.infer<typeof financeSpreadsheetRowSchema>;

export const financeSpreadsheetSheetSchema = z.object({
  monthYear: z.string().regex(/^\d{4}-\d{2}$/, 'Aba deve seguir o formato YYYY-MM'),
  budget: financeSpreadsheetBudgetSchema.optional(),
  debts: z.array(financeSpreadsheetDebtRowSchema).optional(),
  rows: z.array(financeSpreadsheetRowSchema),
});

export type FinanceSpreadsheetSheet = z.infer<typeof financeSpreadsheetSheetSchema>;

export const importFinanceSpreadsheetSchema = z.object({
  sheets: z
    .array(financeSpreadsheetSheetSchema)
    .min(1, 'Pelo menos uma aba mensal deve ser informada'),
});

export type ImportFinanceSpreadsheetInput = z.infer<typeof importFinanceSpreadsheetSchema>;

export type ExportFinanceSpreadsheetResponse = {
  sheets: FinanceSpreadsheetSheet[];
};

export type ImportFinanceSpreadsheetResult = {
  importedMonths: string[];
  totalTransactions: number;
  createdCategories: number;
  updatedBudgets?: number;
  updatedDebts?: number;
};
