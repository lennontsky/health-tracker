import { and, asc, desc, eq, gte, lte, sql } from 'drizzle-orm';
import crypto from 'node:crypto';
import { db } from '../../db/client.js';
import {
  financeBudgets,
  financeCategories,
  financeDebts,
  financeRecurringBills,
  financeRecurringBillSkips,
  financeTransactions,
  users,
} from '../../db/schema.js';
import type {
  CreateBusinessWithdrawalInput,
  CreateFinanceCategoryInput,
  CreateFinanceDebtInput,
  CreateFinanceRecurringBillInput,
  CreateFinanceTransactionInput,
  ExportFinanceSpreadsheetResponse,
  FinanceDebtPaymentItem,
  FinanceScope,
  FinanceSpreadsheetDebtRow,
  FinanceSpreadsheetRow,
  FinanceSpreadsheetSheet,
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

export const DEFAULT_FINANCE_CATEGORIES = [
  // Despesas
  { name: 'Moradia', color: 'indigo', icon: 'Home', type: 'expense' as const, isDefault: true },
  { name: 'Alimentação', color: 'amber', icon: 'Utensils', type: 'expense' as const, isDefault: true },
  { name: 'Pets', color: 'emerald', icon: 'HeartHandshake', type: 'expense' as const, isDefault: true },
  { name: 'Mudança', color: 'sky', icon: 'Package', type: 'expense' as const, isDefault: true },
  { name: 'Família', color: 'purple', icon: 'Users', type: 'expense' as const, isDefault: true },
  { name: 'Saúde', color: 'rose', icon: 'Activity', type: 'expense' as const, isDefault: true },
  { name: 'Transporte', color: 'blue', icon: 'Car', type: 'expense' as const, isDefault: true },
  { name: 'Lazer', color: 'orange', icon: 'Smile', type: 'expense' as const, isDefault: true },

  // Receitas (Issue #133)
  { name: 'Salário', color: 'emerald', icon: 'Briefcase', type: 'income' as const, isDefault: true },
  { name: 'Freelance / Extra', color: 'sky', icon: 'Laptop', type: 'income' as const, isDefault: true },
  { name: 'Investimentos', color: 'indigo', icon: 'TrendingUp', type: 'income' as const, isDefault: true },
  { name: 'Reembolsos / Benefícios', color: 'amber', icon: 'Receipt', type: 'income' as const, isDefault: true },
  { name: 'Outros (Receita)', color: 'purple', icon: 'PlusCircle', type: 'income' as const, isDefault: true },
];

export const DEFAULT_BUSINESS_FINANCE_CATEGORIES = [
  // Receitas PJ (Issue #270)
  { name: 'Faturamento', color: 'emerald', icon: 'TrendingUp', type: 'income' as const, isDefault: true },

  // Despesas PJ (Issue #270)
  { name: 'Impostos', color: 'rose', icon: 'Receipt', type: 'expense' as const, isDefault: true },
  { name: 'Encargos', color: 'amber', icon: 'FileText', type: 'expense' as const, isDefault: true },
  { name: 'Contador', color: 'indigo', icon: 'Calculator', type: 'expense' as const, isDefault: true },
  { name: 'Despesas operacionais', color: 'sky', icon: 'Briefcase', type: 'expense' as const, isDefault: true },
  { name: 'Retirada / Pró-labore', color: 'purple', icon: 'ArrowRightLeft', type: 'expense' as const, isDefault: true },
];

async function getUserFamilyId(userId: string) {
  const currentUser = await db.query.users.findFirst({
    where: eq(users.id, userId),
  });
  return currentUser?.familyId || null;
}

// ==========================================
// CATEGORIAS
// ==========================================

export async function listFinanceCategories(
  userId: string,
  filterType?: 'expense' | 'income',
  scope: FinanceScope = 'personal',
) {
  const defaultTemplate =
    scope === 'business' ? DEFAULT_BUSINESS_FINANCE_CATEGORIES : DEFAULT_FINANCE_CATEGORIES;

  let categories = await db.query.financeCategories.findMany({
    where: and(
      eq(financeCategories.userId, userId),
      eq(financeCategories.scope, scope),
    ),
    orderBy: [asc(financeCategories.createdAt)],
  });

  // Se o usuário não possui categorias cadastradas para este escopo ou faltam categorias de receita, semeia
  const hasIncome = categories.some((c) => c.type === 'income');
  if (categories.length === 0 || !hasIncome) {
    const familyId = await getUserFamilyId(userId);
    const now = new Date().toISOString();

    const toInsert =
      categories.length === 0
        ? defaultTemplate
        : defaultTemplate.filter((c) => c.type === 'income');

    for (const def of toInsert) {
      await db.insert(financeCategories).values({
        id: crypto.randomUUID(),
        userId,
        familyId,
        name: def.name,
        color: def.color,
        icon: def.icon,
        type: def.type,
        scope,
        isDefault: def.isDefault,
        createdAt: now,
      });
    }

    categories = await db.query.financeCategories.findMany({
      where: and(
        eq(financeCategories.userId, userId),
        eq(financeCategories.scope, scope),
      ),
      orderBy: [asc(financeCategories.createdAt)],
    });
  }

  let result = (categories || [])
    .filter((c) => !c.scope || c.scope === scope)
    .map((c) => ({
      ...c,
      isDefault: Boolean(c.isDefault),
    }));

  if (filterType) {
    result = result.filter((c) => c.type === filterType);
  }

  return result;
}

export async function createFinanceCategory(
  userId: string,
  data: CreateFinanceCategoryInput,
) {
  const familyId = await getUserFamilyId(userId);
  const now = new Date().toISOString();
  const id = crypto.randomUUID();
  const scope = data.scope || 'personal';

  await db.insert(financeCategories).values({
    id,
    userId,
    familyId,
    name: data.name,
    color: data.color || 'indigo',
    icon: data.icon || 'Tag',
    type: data.type || 'expense',
    scope,
    isDefault: Boolean(data.isDefault),
    createdAt: now,
  });

  const created = await db.query.financeCategories.findFirst({
    where: eq(financeCategories.id, id),
  });

  return {
    ...created!,
    isDefault: Boolean(created!.isDefault),
  };
}

export async function updateFinanceCategory(
  userId: string,
  id: string,
  data: UpdateFinanceCategoryInput,
) {
  const existing = await db.query.financeCategories.findFirst({
    where: and(eq(financeCategories.id, id), eq(financeCategories.userId, userId)),
  });

  if (!existing) return null;

  await db
    .update(financeCategories)
    .set({
      name: data.name ?? existing.name,
      color: data.color ?? existing.color,
      icon: data.icon ?? existing.icon,
      isDefault: data.isDefault !== undefined ? Boolean(data.isDefault) : existing.isDefault,
    })
    .where(eq(financeCategories.id, id));

  const updated = await db.query.financeCategories.findFirst({
    where: eq(financeCategories.id, id),
  });

  return {
    ...updated!,
    isDefault: Boolean(updated!.isDefault),
  };
}

export async function deleteFinanceCategory(userId: string, id: string) {
  const existing = await db.query.financeCategories.findFirst({
    where: and(eq(financeCategories.id, id), eq(financeCategories.userId, userId)),
  });

  if (!existing) return false;

  await db.delete(financeCategories).where(eq(financeCategories.id, id));
  return true;
}

// ==========================================
// TRANSAÇÕES (DESPESAS E RECEITAS)
// ==========================================

export async function listFinanceTransactions(
  userId: string,
  filters?: {
    monthYear?: string;
    type?: string;
    authorName?: string;
    categoryId?: string;
    subjectId?: string;
    scope?: FinanceScope;
  },
) {
  const targetScope: FinanceScope = filters?.scope || 'personal';
  const conditions = [
    eq(financeTransactions.userId, userId),
    eq(financeTransactions.scope, targetScope),
  ];

  if (filters?.type) {
    conditions.push(eq(financeTransactions.type, filters.type as any));
  }
  if (filters?.authorName) {
    conditions.push(eq(financeTransactions.authorName, filters.authorName));
  }
  if (filters?.categoryId) {
    conditions.push(eq(financeTransactions.categoryId, filters.categoryId));
  }
  if (filters?.subjectId) {
    conditions.push(eq(financeTransactions.subjectId, filters.subjectId));
  }

  // Filtro por mês/ano (ex: '2026-10')
  if (filters?.monthYear) {
    const startOfMonth = `${filters.monthYear}-01T00:00:00.000Z`;
    const [yearStr, monthStr] = filters.monthYear.split('-');
    const nextMonth =
      monthStr === '12'
        ? `${parseInt(yearStr, 10) + 1}-01`
        : `${yearStr}-${(parseInt(monthStr, 10) + 1).toString().padStart(2, '0')}`;
    const endOfMonth = `${nextMonth}-01T00:00:00.000Z`;

    conditions.push(gte(financeTransactions.transactionDate, startOfMonth));
    conditions.push(sql`${financeTransactions.transactionDate} < ${endOfMonth}`);
  }

  const transactions = await db.query.financeTransactions.findMany({
    where: and(...conditions),
    orderBy: [desc(financeTransactions.transactionDate), desc(financeTransactions.createdAt)],
  });

  return (transactions || []).filter((tx) => !tx.scope || tx.scope === targetScope);
}

export async function createFinanceTransaction(
  userId: string,
  data: CreateFinanceTransactionInput,
) {
  const familyId = await getUserFamilyId(userId);
  const now = new Date().toISOString();
  const id = crypto.randomUUID();

  await db.insert(financeTransactions).values({
    id,
    userId,
    familyId,
    createdByUserId: userId,
    subjectId: data.subjectId || null,
    categoryId: data.categoryId,
    type: data.type || 'expense',
    scope: data.scope || 'personal',
    linkedTransactionId: null,
    amount: data.amount,
    description: data.description,
    paymentMethod: data.paymentMethod || 'pix',
    authorName: data.authorName || null,
    recurringBillId: data.recurringBillId || null,
    debtId: data.debtId || null,
    transactionDate: data.transactionDate || now,
    createdAt: now,
  });

  const created = await db.query.financeTransactions.findFirst({
    where: eq(financeTransactions.id, id),
  });

  return created!;
}

export async function updateFinanceTransaction(
  userId: string,
  id: string,
  data: UpdateFinanceTransactionInput,
) {
  const existing = await db.query.financeTransactions.findFirst({
    where: and(eq(financeTransactions.id, id), eq(financeTransactions.userId, userId)),
  });

  if (!existing) return null;

  const nextAmount = data.amount ?? existing.amount;
  const nextDescription = data.description ?? existing.description;
  const nextPaymentMethod = data.paymentMethod ?? existing.paymentMethod;
  const nextTransactionDate = data.transactionDate ?? existing.transactionDate;

  await db
    .update(financeTransactions)
    .set({
      type: data.type ?? existing.type,
      amount: nextAmount,
      description: nextDescription,
      categoryId: data.categoryId ?? existing.categoryId,
      paymentMethod: nextPaymentMethod,
      authorName: data.authorName ?? existing.authorName,
      subjectId: data.subjectId !== undefined ? data.subjectId : existing.subjectId,
      transactionDate: nextTransactionDate,
    })
    .where(eq(financeTransactions.id, id));

  if (existing.linkedTransactionId) {
    await db
      .update(financeTransactions)
      .set({
        amount: nextAmount,
        description: nextDescription,
        paymentMethod: nextPaymentMethod,
        transactionDate: nextTransactionDate,
      })
      .where(
        and(
          eq(financeTransactions.id, existing.linkedTransactionId),
          eq(financeTransactions.userId, userId),
        ),
      );
  }

  const updated = await db.query.financeTransactions.findFirst({
    where: eq(financeTransactions.id, id),
  });

  return updated!;
}

export async function deleteFinanceTransaction(userId: string, id: string) {
  const existing = await db.query.financeTransactions.findFirst({
    where: and(eq(financeTransactions.id, id), eq(financeTransactions.userId, userId)),
  });

  if (!existing) return false;

  await db.delete(financeTransactions).where(eq(financeTransactions.id, id));

  if (existing.linkedTransactionId) {
    await db
      .delete(financeTransactions)
      .where(
        and(
          eq(financeTransactions.id, existing.linkedTransactionId),
          eq(financeTransactions.userId, userId),
        ),
      );
  }

  return true;
}

export async function createBusinessWithdrawal(
  userId: string,
  data: CreateBusinessWithdrawalInput,
) {
  const familyId = await getUserFamilyId(userId);
  const now = new Date().toISOString();
  const txDate = data.transactionDate || now;
  const description = (data.description || 'Retirada / Pró-labore').trim();
  const paymentMethod = data.paymentMethod || 'pix';

  let resolvedBusinessCategoryId = data.businessCategoryId;
  if (!resolvedBusinessCategoryId) {
    const businessCategories = await listFinanceCategories(userId, 'expense', 'business');
    const withdrawalCat =
      businessCategories.find((c) => c.name.toLowerCase().includes('retirada')) ||
      businessCategories[0];
    resolvedBusinessCategoryId = withdrawalCat?.id;
  }

  let resolvedPersonalCategoryId = data.personalCategoryId;
  if (!resolvedPersonalCategoryId) {
    const personalCategories = await listFinanceCategories(userId, 'income', 'personal');
    const salaryCat =
      personalCategories.find((c) => c.name.toLowerCase().includes('salário')) ||
      personalCategories[0];
    resolvedPersonalCategoryId = salaryCat?.id;
  }

  const businessTxId = crypto.randomUUID();
  const personalTxId = crypto.randomUUID();

  const businessRecord = {
    id: businessTxId,
    userId,
    familyId,
    createdByUserId: userId,
    subjectId: null,
    categoryId: resolvedBusinessCategoryId || null,
    type: 'expense' as const,
    scope: 'business' as const,
    linkedTransactionId: personalTxId,
    amount: data.amount,
    description,
    paymentMethod,
    authorName: null,
    recurringBillId: null,
    debtId: null,
    transactionDate: txDate,
    createdAt: now,
  };

  const personalRecord = {
    id: personalTxId,
    userId,
    familyId,
    createdByUserId: userId,
    subjectId: null,
    categoryId: resolvedPersonalCategoryId || null,
    type: 'income' as const,
    scope: 'personal' as const,
    linkedTransactionId: businessTxId,
    amount: data.amount,
    description,
    paymentMethod,
    authorName: null,
    recurringBillId: null,
    debtId: null,
    transactionDate: txDate,
    createdAt: now,
  };

  const runInserts = async (executor: typeof db) => {
    await executor.insert(financeTransactions).values(businessRecord);
    await executor.insert(financeTransactions).values(personalRecord);
  };

  if (typeof (db as any).transaction === 'function') {
    await db.transaction(async (tx) => {
      await runInserts(tx as unknown as typeof db);
    });
  } else {
    await runInserts(db);
  }

  const [createdBusiness, createdPersonal] = await Promise.all([
    db.query.financeTransactions.findFirst({
      where: eq(financeTransactions.id, businessTxId),
    }),
    db.query.financeTransactions.findFirst({
      where: eq(financeTransactions.id, personalTxId),
    }),
  ]);

  return {
    businessTransaction: createdBusiness || businessRecord,
    personalTransaction: createdPersonal || personalRecord,
  };
}

// ==========================================
// CONTAS FIXAS RECORRENTES
// ==========================================

export async function listFinanceRecurringBills(userId: string, monthYear?: string) {
  const bills = await db.query.financeRecurringBills.findMany({
    where: and(eq(financeRecurringBills.userId, userId), eq(financeRecurringBills.isActive, true)),
    orderBy: [asc(financeRecurringBills.dueDay)],
  });

  if (!monthYear) {
    return bills.map((b) => ({
      ...b,
      isActive: Boolean(b.isActive),
      status: 'pending' as const,
      skippedThisMonth: false,
    }));
  }

  // Verifica se a conta foi desmarcada para este mês
  const skips = await db.query.financeRecurringBillSkips.findMany({
    where: and(
      eq(financeRecurringBillSkips.userId, userId),
      eq(financeRecurringBillSkips.monthYear, monthYear),
    ),
  });
  const skippedSet = new Set(skips.map((s) => s.recurringBillId));

  // Verifica se já existe transação de pagamento desta conta no mês informado
  const paidTransactions = await listFinanceTransactions(userId, {
    monthYear,
    type: 'expense',
  });

  const paidMap = new Map<string, typeof paidTransactions[0]>();
  for (const tx of paidTransactions) {
    if (tx.recurringBillId) {
      paidMap.set(tx.recurringBillId, tx);
    }
  }

  return bills.map((b) => {
    const paidTx = paidMap.get(b.id);
    return {
      ...b,
      isActive: Boolean(b.isActive),
      status: paidTx ? ('paid' as const) : ('pending' as const),
      paidAmount: paidTx ? paidTx.amount : undefined,
      paidAt: paidTx ? paidTx.transactionDate : undefined,
      paidTransactionId: paidTx ? paidTx.id : undefined,
      skippedThisMonth: skippedSet.has(b.id),
    };
  });
}

export async function createFinanceRecurringBill(
  userId: string,
  data: CreateFinanceRecurringBillInput,
) {
  const familyId = await getUserFamilyId(userId);
  const now = new Date().toISOString();
  const id = crypto.randomUUID();

  await db.insert(financeRecurringBills).values({
    id,
    userId,
    familyId,
    categoryId: data.categoryId,
    title: data.title,
    expectedAmount: data.expectedAmount,
    dueDay: data.dueDay,
    isActive: true,
    createdAt: now,
  });

  const created = await db.query.financeRecurringBills.findFirst({
    where: eq(financeRecurringBills.id, id),
  });

  return {
    ...created!,
    isActive: Boolean(created!.isActive),
    status: 'pending' as const,
  };
}

export async function updateFinanceRecurringBill(
  userId: string,
  id: string,
  data: UpdateFinanceRecurringBillInput,
) {
  const existing = await db.query.financeRecurringBills.findFirst({
    where: and(eq(financeRecurringBills.id, id), eq(financeRecurringBills.userId, userId)),
  });

  if (!existing) return null;

  await db
    .update(financeRecurringBills)
    .set({
      title: data.title ?? existing.title,
      categoryId: data.categoryId ?? existing.categoryId,
      expectedAmount: data.expectedAmount ?? existing.expectedAmount,
      dueDay: data.dueDay ?? existing.dueDay,
      isActive: data.isActive !== undefined ? Boolean(data.isActive) : existing.isActive,
    })
    .where(eq(financeRecurringBills.id, id));

  const updated = await db.query.financeRecurringBills.findFirst({
    where: eq(financeRecurringBills.id, id),
  });

  return {
    ...updated!,
    isActive: Boolean(updated!.isActive),
  };
}

export async function deleteFinanceRecurringBill(userId: string, id: string) {
  const existing = await db.query.financeRecurringBills.findFirst({
    where: and(eq(financeRecurringBills.id, id), eq(financeRecurringBills.userId, userId)),
  });

  if (!existing) return false;

  await db.delete(financeRecurringBills).where(eq(financeRecurringBills.id, id));
  return true;
}

export async function payFinanceRecurringBill(
  userId: string,
  billId: string,
  data: PayFinanceRecurringBillInput,
) {
  const bill = await db.query.financeRecurringBills.findFirst({
    where: and(eq(financeRecurringBills.id, billId), eq(financeRecurringBills.userId, userId)),
  });

  if (!bill) return null;

  const now = new Date().toISOString();

  // Cria a transação de despesa vinculada
  const transaction = await createFinanceTransaction(userId, {
    type: 'expense',
    amount: data.actualAmount,
    description: `${bill.title} (Conta Fixa)`,
    categoryId: bill.categoryId || '',
    paymentMethod: data.paymentMethod,
    authorName: data.authorName,
    recurringBillId: bill.id,
    transactionDate: now,
  });

  return {
    billId,
    paidAmount: data.actualAmount,
    transaction,
  };
}

export async function toggleSkipFinanceRecurringBill(
  userId: string,
  recurringBillId: string,
  monthYear: string,
  skipped?: boolean,
) {
  const bill = await db.query.financeRecurringBills.findFirst({
    where: and(
      eq(financeRecurringBills.id, recurringBillId),
      eq(financeRecurringBills.userId, userId),
    ),
  });

  if (!bill) {
    throw new Error('Conta fixa não encontrada');
  }

  const existingSkip = await db.query.financeRecurringBillSkips.findFirst({
    where: and(
      eq(financeRecurringBillSkips.userId, userId),
      eq(financeRecurringBillSkips.recurringBillId, recurringBillId),
      eq(financeRecurringBillSkips.monthYear, monthYear),
    ),
  });

  const shouldSkip = skipped !== undefined ? skipped : !existingSkip;

  if (shouldSkip && !existingSkip) {
    await db.insert(financeRecurringBillSkips).values({
      id: crypto.randomUUID(),
      userId,
      recurringBillId,
      monthYear,
      createdAt: new Date().toISOString(),
    });
  } else if (!shouldSkip && existingSkip) {
    await db
      .delete(financeRecurringBillSkips)
      .where(eq(financeRecurringBillSkips.id, existingSkip.id));
  }

  return {
    recurringBillId,
    monthYear,
    skippedThisMonth: shouldSkip,
  };
}

// ==========================================
// DÍVIDAS, EMPRÉSTIMOS E PARCELAMENTOS LONGOS (Issue #129)
// ==========================================

export function getInstallmentIndexForMonth(
  startMonthYear: string,
  targetMonthYear: string,
): number {
  const [startY, startM] = startMonthYear.split('-').map(Number);
  const [targetY, targetM] = targetMonthYear.split('-').map(Number);
  if (!startY || !startM || !targetY || !targetM) return 0;
  return (targetY - startY) * 12 + (targetM - startM) + 1;
}

export function shiftMonthYearString(monthYear: string, deltaMonths: number): string {
  const [y, m] = monthYear.split('-').map(Number);
  if (!y || !m) return monthYear;
  const date = new Date(Date.UTC(y, m - 1 + deltaMonths, 1));
  return `${date.getUTCFullYear()}-${String(date.getUTCMonth() + 1).padStart(2, '0')}`;
}

function enrichDebtRecord(
  debt: typeof financeDebts.$inferSelect,
  monthYear?: string,
  paidTxInfo?: {
    latestTx?: typeof financeTransactions.$inferSelect;
    totalPaidInMonth?: number;
    allDebtTxs?: Array<typeof financeTransactions.$inferSelect>;
  },
) {
  const isFree = debt.type === 'free';
  let paidTx = paidTxInfo?.latestTx;
  const totalPaidInMonth = paidTxInfo?.totalPaidInMonth;
  const allDebtTxs = paidTxInfo?.allDebtTxs ?? (paidTx ? [paidTx] : []);

  let totalAmount: number;
  let amortizedAmount: number;
  let remainingBalance: number;
  let remainingInstallments: number | undefined;
  let progressPercentage: number;
  let currentInstallmentInMonth: number | null = null;
  let isProjectedInMonth = false;
  let statusInMonth: 'paid' | 'pending' | 'not_applicable' = 'not_applicable';

  const paidInstallments = Math.min(
    debt.totalInstallments,
    Math.max(0, debt.paidInstallments || 0),
  );

  if (isFree) {
    totalAmount = debt.totalAmount ?? 0;
    amortizedAmount = Math.min(totalAmount, Math.max(0, debt.paidAmount || 0));
    remainingBalance = Math.max(0, totalAmount - amortizedAmount);
    progressPercentage = totalAmount > 0 ? Math.round((amortizedAmount / totalAmount) * 100) : 100;
    remainingInstallments = undefined;

    if (monthYear && /^\d{4}-\d{2}$/.test(monthYear)) {
      if (totalPaidInMonth && totalPaidInMonth > 0) {
        statusInMonth = 'paid';
      } else if (remainingBalance > 0) {
        statusInMonth = 'pending';
      }
      isProjectedInMonth = false;
    }
  } else {
    totalAmount = debt.installmentAmount * debt.totalInstallments;
    amortizedAmount = debt.installmentAmount * paidInstallments;
    remainingInstallments = Math.max(0, debt.totalInstallments - paidInstallments);
    remainingBalance = debt.installmentAmount * remainingInstallments;
    progressPercentage =
      debt.totalInstallments > 0
        ? Math.round((paidInstallments / debt.totalInstallments) * 100)
        : 0;

    if (monthYear && /^\d{4}-\d{2}$/.test(monthYear)) {
      const idx = getInstallmentIndexForMonth(debt.startMonthYear, monthYear);
      if (idx >= 1 && idx <= debt.totalInstallments) {
        currentInstallmentInMonth = idx;
        isProjectedInMonth = true;
        if (!paidTx && allDebtTxs.length > 0) {
          const token = `Parcela ${idx}/${debt.totalInstallments}`;
          paidTx = allDebtTxs.find((tx) => tx.description.includes(token));
        }
        const isPaidByOffsetOrTx = Boolean(paidTx) || idx <= paidInstallments;
        statusInMonth = isPaidByOffsetOrTx ? 'paid' : 'pending';
      }
    }
  }

  const payments: FinanceDebtPaymentItem[] = [...allDebtTxs]
    .sort((a, b) => b.transactionDate.localeCompare(a.transactionDate))
    .map((tx) => ({
      transactionId: tx.id,
      amount: tx.amount,
      paidAt: tx.transactionDate,
      description: tx.description,
      paymentMethod: tx.paymentMethod,
      authorName: tx.authorName,
    }));

  return {
    ...debt,
    type: (debt.type as 'installments' | 'free') || 'installments',
    paidInstallments,
    isActive: Boolean(debt.isActive),
    currentInstallmentInMonth,
    isProjectedInMonth,
    statusInMonth,
    paidAmountInMonth: totalPaidInMonth ?? (paidTx ? paidTx.amount : undefined),
    paidAtInMonth: paidTx ? paidTx.transactionDate : undefined,
    paidTransactionIdInMonth: paidTx ? paidTx.id : undefined,
    payments,
    totalAmount,
    amortizedAmount,
    remainingBalance,
    remainingInstallments,
    progressPercentage,
  };
}

export async function listFinanceDebts(userId: string, monthYear?: string) {
  const debts = await db.query.financeDebts.findMany({
    where: and(eq(financeDebts.userId, userId), eq(financeDebts.isActive, true)),
    orderBy: [asc(financeDebts.dueDay), asc(financeDebts.createdAt)],
  });

  if (debts.length === 0) {
    return [];
  }

  const allExpenseTxs = await listFinanceTransactions(userId, {
    type: 'expense',
  });

  const paidDebtMap = new Map<
    string,
    {
      latestTx?: (typeof allExpenseTxs)[0];
      totalPaidInMonth: number;
      allDebtTxs: typeof allExpenseTxs;
    }
  >();

  for (const tx of allExpenseTxs) {
    if (!tx.debtId) continue;
    let entry = paidDebtMap.get(tx.debtId);
    if (!entry) {
      entry = { latestTx: undefined, totalPaidInMonth: 0, allDebtTxs: [] };
      paidDebtMap.set(tx.debtId, entry);
    }
    entry.allDebtTxs.push(tx);

    if (monthYear && tx.transactionDate.startsWith(`${monthYear}-`)) {
      entry.totalPaidInMonth += tx.amount;
      if (!entry.latestTx || tx.transactionDate >= entry.latestTx.transactionDate) {
        entry.latestTx = tx;
      }
    }
  }

  return debts.map((d) => enrichDebtRecord(d, monthYear, paidDebtMap.get(d.id)));
}

export async function createFinanceDebt(userId: string, data: CreateFinanceDebtInput) {
  const familyId = await getUserFamilyId(userId);
  const now = new Date().toISOString();
  const id = crypto.randomUUID();
  const type = data.type ?? 'installments';

  const paidInstallments =
    type === 'free'
      ? 0
      : Math.min(
          data.totalInstallments ?? 1,
          Math.max(0, data.paidInstallments ?? 0),
        );

  const totalAmount =
    type === 'free'
      ? (data.totalAmount ?? 0)
      : (data.installmentAmount ?? 0) * (data.totalInstallments ?? 1);

  const paidAmount =
    type === 'free'
      ? Math.max(0, data.paidAmount ?? 0)
      : (data.installmentAmount ?? 0) * paidInstallments;

  await db.insert(financeDebts).values({
    id,
    userId,
    familyId,
    categoryId: data.categoryId,
    title: data.title.trim(),
    creditor: data.creditor.trim(),
    type,
    installmentAmount: data.installmentAmount ?? 0,
    totalInstallments: data.totalInstallments ?? 1,
    paidInstallments,
    totalAmount,
    paidAmount,
    startMonthYear: data.startMonthYear,
    dueDay: data.dueDay ?? 10,
    isActive: true,
    createdAt: now,
  });

  const created = await db.query.financeDebts.findFirst({
    where: eq(financeDebts.id, id),
  });

  return enrichDebtRecord(created!, data.startMonthYear);
}

export async function updateFinanceDebt(
  userId: string,
  id: string,
  data: UpdateFinanceDebtInput,
) {
  const existing = await db.query.financeDebts.findFirst({
    where: and(eq(financeDebts.id, id), eq(financeDebts.userId, userId)),
  });

  if (!existing) return null;

  const type = data.type ?? existing.type;
  const nextTotalInstallments = data.totalInstallments ?? existing.totalInstallments;
  const nextPaidInstallments =
    data.paidInstallments !== undefined
      ? Math.min(nextTotalInstallments, Math.max(0, data.paidInstallments))
      : Math.min(nextTotalInstallments, existing.paidInstallments);

  const nextTotalAmount =
    data.totalAmount !== undefined
      ? data.totalAmount
      : existing.totalAmount;

  const nextPaidAmount =
    data.paidAmount !== undefined
      ? data.paidAmount
      : existing.paidAmount;

  await db
    .update(financeDebts)
    .set({
      title: data.title !== undefined ? data.title.trim() : existing.title,
      creditor: data.creditor !== undefined ? data.creditor.trim() : existing.creditor,
      categoryId: data.categoryId ?? existing.categoryId,
      type,
      installmentAmount: data.installmentAmount ?? existing.installmentAmount,
      totalInstallments: nextTotalInstallments,
      paidInstallments: nextPaidInstallments,
      totalAmount: nextTotalAmount,
      paidAmount: nextPaidAmount,
      startMonthYear: data.startMonthYear ?? existing.startMonthYear,
      dueDay: data.dueDay ?? existing.dueDay,
      isActive: data.isActive !== undefined ? Boolean(data.isActive) : existing.isActive,
    })
    .where(eq(financeDebts.id, id));

  const updated = await db.query.financeDebts.findFirst({
    where: eq(financeDebts.id, id),
  });

  return enrichDebtRecord(updated!);
}

export async function deleteFinanceDebt(userId: string, id: string) {
  const existing = await db.query.financeDebts.findFirst({
    where: and(eq(financeDebts.id, id), eq(financeDebts.userId, userId)),
  });

  if (!existing) return false;

  await db.delete(financeDebts).where(eq(financeDebts.id, id));
  return true;
}

export async function payFinanceDebtInstallment(
  userId: string,
  debtId: string,
  data: PayFinanceDebtInstallmentInput,
) {
  const debt = await db.query.financeDebts.findFirst({
    where: and(eq(financeDebts.id, debtId), eq(financeDebts.userId, userId)),
  });

  if (!debt) return null;

  const now = new Date().toISOString();
  const targetMonthYear = data.monthYear || now.slice(0, 7);
  const isFree = debt.type === 'free';

  let installmentNumber: number | null = null;
  let actualAmount: number;

  if (isFree) {
    actualAmount = data.actualAmount ?? 0;
    const nextPaidAmount = (debt.paidAmount || 0) + actualAmount;
    await db
      .update(financeDebts)
      .set({ paidAmount: nextPaidAmount })
      .where(eq(financeDebts.id, debtId));
  } else {
    const idxInMonth = getInstallmentIndexForMonth(debt.startMonthYear, targetMonthYear);
    installmentNumber =
      idxInMonth >= 1 && idxInMonth <= debt.totalInstallments
        ? idxInMonth
        : Math.min(debt.totalInstallments, (debt.paidInstallments || 0) + 1);

    actualAmount = data.actualAmount ?? debt.installmentAmount;
    const nextPaidInstallments = Math.min(
      debt.totalInstallments,
      Math.max((debt.paidInstallments || 0) + 1, installmentNumber),
    );

    await db
      .update(financeDebts)
      .set({ paidInstallments: nextPaidInstallments })
      .where(eq(financeDebts.id, debtId));
  }

  const transactionDate = data.paidAt
    ? `${data.paidAt}T12:00:00.000Z`
    : now.startsWith(targetMonthYear)
      ? now
      : `${targetMonthYear}-${String(Math.min(28, debt.dueDay || 10)).padStart(2, '0')}T12:00:00.000Z`;

  const description = isFree
    ? `${debt.title} - Amortização avulsa (${debt.creditor})`
    : `${debt.title} - Parcela ${installmentNumber}/${debt.totalInstallments} (${debt.creditor})`;

  const transaction = await createFinanceTransaction(userId, {
    type: 'expense',
    amount: actualAmount,
    description,
    categoryId: debt.categoryId || '',
    paymentMethod: data.paymentMethod || 'pix',
    authorName: data.authorName,
    debtId: debt.id,
    transactionDate,
  });

  const updatedDebt = await db.query.financeDebts.findFirst({
    where: eq(financeDebts.id, debtId),
  });

  const allDebtTxs = await db.query.financeTransactions.findMany({
    where: and(
      eq(financeTransactions.userId, userId),
      eq(financeTransactions.debtId, debtId),
    ),
    orderBy: [desc(financeTransactions.transactionDate)],
  });

  return {
    debtId,
    paidAmount: actualAmount,
    installmentNumber,
    debt: enrichDebtRecord(updatedDebt!, targetMonthYear, {
      latestTx: transaction,
      totalPaidInMonth: actualAmount,
      allDebtTxs,
    }),
    transaction,
  };
}

export async function updateFinanceDebtPaymentDate(
  userId: string,
  debtId: string,
  transactionId: string,
  data: UpdateFinanceDebtPaymentDateInput,
) {
  const debt = await db.query.financeDebts.findFirst({
    where: and(eq(financeDebts.id, debtId), eq(financeDebts.userId, userId)),
  });

  if (!debt) return null;

  const existingTx = await db.query.financeTransactions.findFirst({
    where: and(
      eq(financeTransactions.id, transactionId),
      eq(financeTransactions.userId, userId),
      eq(financeTransactions.debtId, debtId),
    ),
  });

  if (!existingTx) return null;

  const nextTransactionDate = `${data.paidAt}T12:00:00.000Z`;

  await db
    .update(financeTransactions)
    .set({
      transactionDate: nextTransactionDate,
    })
    .where(eq(financeTransactions.id, transactionId));

  const updatedTx = await db.query.financeTransactions.findFirst({
    where: eq(financeTransactions.id, transactionId),
  });

  return {
    debtId,
    transaction: updatedTx!,
  };
}

// ==========================================
// PLANEJAMENTO ORÇAMENTÁRIO (BUDGETS)
// ==========================================

export async function getFinanceBudget(userId: string, monthYear: string) {
  const budget = await db.query.financeBudgets.findFirst({
    where: and(eq(financeBudgets.userId, userId), eq(financeBudgets.monthYear, monthYear)),
  });

  if (!budget) {
    // Se não tiver para o mês, retorna valor zerado / padrão com os IDs das categorias
    return {
      monthYear,
      totalIncomeTarget: 0,
      categoryCaps: {},
    };
  }

  return {
    id: budget.id,
    userId: budget.userId,
    familyId: budget.familyId,
    monthYear: budget.monthYear,
    totalIncomeTarget: budget.totalIncomeTarget,
    categoryCaps: JSON.parse(budget.categoryCaps) as Record<string, number>,
    createdAt: budget.createdAt,
  };
}

export async function saveFinanceBudget(
  userId: string,
  monthYear: string,
  data: UpdateFinanceBudgetInput,
) {
  const existing = await db.query.financeBudgets.findFirst({
    where: and(eq(financeBudgets.userId, userId), eq(financeBudgets.monthYear, monthYear)),
  });

  const categoryCapsSerialized = JSON.stringify(data.categoryCaps);

  if (existing) {
    await db
      .update(financeBudgets)
      .set({
        totalIncomeTarget: data.totalIncomeTarget,
        categoryCaps: categoryCapsSerialized,
      })
      .where(eq(financeBudgets.id, existing.id));
  } else {
    const familyId = await getUserFamilyId(userId);
    const now = new Date().toISOString();
    await db.insert(financeBudgets).values({
      id: crypto.randomUUID(),
      userId,
      familyId,
      monthYear,
      totalIncomeTarget: data.totalIncomeTarget,
      categoryCaps: categoryCapsSerialized,
      createdAt: now,
    });
  }

  return getFinanceBudget(userId, monthYear);
}

// ==========================================
// RESUMO CONSOLIDADO
// ==========================================

export async function getFinanceSummary(
  userId: string,
  monthYear: string,
  scope: FinanceScope = 'personal',
) {
  const transactions = await listFinanceTransactions(userId, { monthYear, scope });
  const isPersonal = scope === 'personal';
  const budget = isPersonal
    ? await getFinanceBudget(userId, monthYear)
    : { monthYear, totalIncomeTarget: 0, categoryCaps: {} };
  const recurringBills = isPersonal
    ? await listFinanceRecurringBills(userId, monthYear)
    : [];

  let totalIncome = 0;
  let totalExpenses = 0;
  const categoryExpenses: Record<string, number> = {};

  for (const tx of transactions) {
    if (tx.type === 'income') {
      totalIncome += tx.amount;
    } else {
      totalExpenses += tx.amount;
      if (tx.categoryId) {
        categoryExpenses[tx.categoryId] = (categoryExpenses[tx.categoryId] || 0) + tx.amount;
      }
    }
  }

  const pendingBillsCount = recurringBills.filter(
    (b) => b.status === 'pending' && !b.skippedThisMonth,
  ).length;

  return {
    monthYear,
    scope,
    totalIncome,
    totalExpenses,
    balance: totalIncome - totalExpenses,
    plannedIncome: budget.totalIncomeTarget,
    budgetCaps: budget.categoryCaps,
    categoryExpenses,
    pendingBillsCount,
  };
}

// ==========================================
// EXPORTAÇÃO E IMPORTAÇÃO DE PLANILHA (.XLSX)
// ==========================================

export async function exportFinanceSpreadsheet(
  userId: string,
  defaultMonthYear: string = '2026-10',
): Promise<ExportFinanceSpreadsheetResponse> {
  const [categories, transactions, allDebts] = await Promise.all([
    listFinanceCategories(userId),
    listFinanceTransactions(userId),
    db.query.financeDebts.findMany({
      where: and(eq(financeDebts.userId, userId), eq(financeDebts.isActive, true)),
      orderBy: [asc(financeDebts.dueDay), asc(financeDebts.createdAt)],
    }),
  ]);

  const categoryMap = new Map(categories.map((c) => [c.id, c]));
  const expenseCategories = categories.filter((c) => (c.type || 'expense') === 'expense');
  const sheetsMap = new Map<string, FinanceSpreadsheetRow[]>();
  const paidDebtTxByMonth = new Map<string, Set<string>>();

  if (/^\d{4}-\d{2}$/.test(defaultMonthYear)) {
    sheetsMap.set(defaultMonthYear, []);
  }

  for (const tx of transactions) {
    const monthYear = tx.transactionDate.slice(0, 7);
    if (!/^\d{4}-\d{2}$/.test(monthYear)) continue;

    if (!sheetsMap.has(monthYear)) {
      sheetsMap.set(monthYear, []);
    }

    if (tx.debtId && tx.type === 'expense') {
      if (!paidDebtTxByMonth.has(monthYear)) {
        paidDebtTxByMonth.set(monthYear, new Set());
      }
      paidDebtTxByMonth.get(monthYear)!.add(tx.debtId);
    }

    const catName = (tx.categoryId && categoryMap.get(tx.categoryId)?.name) || 'Outros';
    sheetsMap.get(monthYear)!.push({
      date: tx.transactionDate.slice(0, 10),
      type: tx.type === 'income' ? 'income' : 'expense',
      categoryName: catName,
      description: tx.description,
      amount: tx.amount,
      paymentMethod: tx.paymentMethod,
      authorName: tx.authorName || undefined,
    });
  }

  const sortedEntries = Array.from(sheetsMap.entries()).sort(([a], [b]) => a.localeCompare(b));
  const sheets: FinanceSpreadsheetSheet[] = [];

  for (const [monthYear, rows] of sortedEntries) {
    const budget = await getFinanceBudget(userId, monthYear);
    const actualByCatName = new Map<string, number>();

    for (const r of rows) {
      if (r.type === 'expense') {
        const key = r.categoryName.trim().toLowerCase();
        actualByCatName.set(key, (actualByCatName.get(key) || 0) + r.amount);
      }
    }

    const categoryBudgets = expenseCategories.map((cat) => ({
      categoryName: cat.name,
      plannedAmount: budget.categoryCaps[cat.id] || 0,
      actualAmount: actualByCatName.get(cat.name.trim().toLowerCase()) || 0,
    }));

    const paidDebtsInSheet = paidDebtTxByMonth.get(monthYear) || new Set<string>();
    const sheetDebts: FinanceSpreadsheetDebtRow[] = [];

    for (const debt of allDebts) {
      if (debt.type === 'free') continue;
      const idx = getInstallmentIndexForMonth(debt.startMonthYear, monthYear);
      if (idx >= 1 && idx <= debt.totalInstallments) {
        const catName = (debt.categoryId && categoryMap.get(debt.categoryId)?.name) || 'Outros';
        const isPaid = paidDebtsInSheet.has(debt.id) || idx <= (debt.paidInstallments || 0);
        sheetDebts.push({
          title: debt.title,
          creditor: debt.creditor,
          categoryName: catName,
          installmentAmount: debt.installmentAmount,
          currentInstallment: idx,
          totalInstallments: debt.totalInstallments,
          dueDay: debt.dueDay || 10,
          status: isPaid ? 'paid' : 'pending',
        });
      }
    }

    sheets.push({
      monthYear,
      budget: {
        totalIncomeTarget: budget.totalIncomeTarget || 0,
        categoryBudgets,
      },
      ...(sheetDebts.length > 0 ? { debts: sheetDebts } : {}),
      rows: rows.sort((a, b) => a.date.localeCompare(b.date)),
    });
  }

  return { sheets };
}

export async function importFinanceSpreadsheet(
  userId: string,
  input: ImportFinanceSpreadsheetInput,
): Promise<ImportFinanceSpreadsheetResult> {
  const existingCategories = await listFinanceCategories(userId);
  const familyId = await getUserFamilyId(userId);
  const now = new Date().toISOString();

  const categoriesPool = [...existingCategories];
  let createdCategories = 0;
  let totalTransactions = 0;
  let updatedBudgets = 0;
  let updatedDebts = 0;

  async function resolveOrCreateCategory(
    rawName: string,
    type: 'expense' | 'income',
  ) {
    const normalizedCatName = rawName.trim().toLowerCase();
    let matchedCategory =
      categoriesPool.find(
        (c) => c.name.trim().toLowerCase() === normalizedCatName && c.type === type,
      ) || categoriesPool.find((c) => c.name.trim().toLowerCase() === normalizedCatName);

    if (!matchedCategory) {
      const newCatId = crypto.randomUUID();
      const newCat = {
        id: newCatId,
        userId,
        familyId,
        name: rawName.trim(),
        color: type === 'income' ? 'emerald' : 'indigo',
        icon: type === 'income' ? 'TrendingUp' : 'Tag',
        type,
        isDefault: false,
        createdAt: now,
      };
      await db.insert(financeCategories).values(newCat);
      categoriesPool.push(newCat);
      matchedCategory = newCat;
      createdCategories++;
    }

    return matchedCategory;
  }

  // Consolida dívidas caso alguma aba possua a seção de Dívidas e Parcelamentos
  const hasAnyDebtsSection = input.sheets.some((s) => s.debts !== undefined);
  if (hasAnyDebtsSection) {
    await db.delete(financeDebts).where(eq(financeDebts.userId, userId));

    const consolidatedDebts = new Map<
      string,
      {
        title: string;
        creditor: string;
        categoryName: string;
        installmentAmount: number;
        totalInstallments: number;
        paidInstallments: number;
        startMonthYear: string;
        dueDay: number;
      }
    >();

    for (const sheet of input.sheets) {
      if (!sheet.debts) continue;
      for (const debtRow of sheet.debts) {
        const title = debtRow.title.trim();
        const creditor = debtRow.creditor.trim();
        if (!title || !creditor) continue;

        const key = `${title.toLowerCase()}::${creditor.toLowerCase()}`;
        const currentInstallment = Math.max(1, debtRow.currentInstallment || 1);
        const totalInstallments = Math.max(
          currentInstallment,
          debtRow.totalInstallments || 1,
        );
        const inferredStartMonthYear = shiftMonthYearString(
          sheet.monthYear,
          -(currentInstallment - 1),
        );
        const inferredPaid =
          debtRow.status === 'paid'
            ? currentInstallment
            : Math.max(0, currentInstallment - 1);

        const prev = consolidatedDebts.get(key);
        if (!prev) {
          consolidatedDebts.set(key, {
            title,
            creditor,
            categoryName: debtRow.categoryName || 'Outros',
            installmentAmount: debtRow.installmentAmount,
            totalInstallments,
            paidInstallments: inferredPaid,
            startMonthYear: inferredStartMonthYear,
            dueDay: debtRow.dueDay || 10,
          });
        } else {
          prev.installmentAmount = debtRow.installmentAmount;
          prev.totalInstallments = Math.max(prev.totalInstallments, totalInstallments);
          prev.paidInstallments = Math.min(
            prev.totalInstallments,
            Math.max(prev.paidInstallments, inferredPaid),
          );
          if (inferredStartMonthYear < prev.startMonthYear) {
            prev.startMonthYear = inferredStartMonthYear;
          }
          prev.dueDay = debtRow.dueDay || prev.dueDay;
          prev.categoryName = debtRow.categoryName || prev.categoryName;
        }
      }
    }

    for (const item of consolidatedDebts.values()) {
      const cat = await resolveOrCreateCategory(item.categoryName, 'expense');
      await db.insert(financeDebts).values({
        id: crypto.randomUUID(),
        userId,
        familyId,
        categoryId: cat.id,
        title: item.title,
        creditor: item.creditor,
        installmentAmount: item.installmentAmount,
        totalInstallments: item.totalInstallments,
        paidInstallments: item.paidInstallments,
        startMonthYear: item.startMonthYear,
        dueDay: item.dueDay,
        isActive: true,
        createdAt: now,
      });
      updatedDebts++;
    }
  }

  for (const sheet of input.sheets) {
    const [yearStr, monthStr] = sheet.monthYear.split('-');
    const startOfMonth = `${sheet.monthYear}-01T00:00:00.000Z`;
    const nextMonth =
      monthStr === '12'
        ? `${parseInt(yearStr, 10) + 1}-01`
        : `${yearStr}-${(parseInt(monthStr, 10) + 1).toString().padStart(2, '0')}`;
    const endOfMonth = `${nextMonth}-01T00:00:00.000Z`;

    if (sheet.budget) {
      const categoryCaps: Record<string, number> = {};
      for (const item of sheet.budget.categoryBudgets) {
        if (!item.categoryName.trim()) continue;
        const cat = await resolveOrCreateCategory(item.categoryName, 'expense');
        categoryCaps[cat.id] = Math.max(0, Math.round(item.plannedAmount));
      }

      await saveFinanceBudget(userId, sheet.monthYear, {
        totalIncomeTarget: Math.max(0, Math.round(sheet.budget.totalIncomeTarget || 0)),
        categoryCaps,
      });
      updatedBudgets++;
    }

    await db
      .delete(financeTransactions)
      .where(
        and(
          eq(financeTransactions.userId, userId),
          gte(financeTransactions.transactionDate, startOfMonth),
          sql`${financeTransactions.transactionDate} < ${endOfMonth}`,
        ),
      );

    for (const row of sheet.rows) {
      const matchedCategory = await resolveOrCreateCategory(row.categoryName, row.type);

      const safeDate = row.date.startsWith(sheet.monthYear)
        ? row.date
        : `${sheet.monthYear}-${row.date.slice(8, 10) || '01'}`;

      await db.insert(financeTransactions).values({
        id: crypto.randomUUID(),
        userId,
        familyId,
        createdByUserId: userId,
        subjectId: null,
        categoryId: matchedCategory.id,
        type: row.type,
        amount: row.amount,
        description: row.description.trim(),
        paymentMethod: row.paymentMethod || 'pix',
        authorName: row.authorName?.trim() || null,
        recurringBillId: null,
        debtId: null,
        transactionDate: `${safeDate}T12:00:00.000Z`,
        createdAt: now,
      });
      totalTransactions++;
    }
  }

  return {
    importedMonths: input.sheets.map((s) => s.monthYear),
    totalTransactions,
    createdCategories,
    updatedBudgets,
    ...(hasAnyDebtsSection ? { updatedDebts } : {}),
  };
}


