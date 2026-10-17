import { and, asc, desc, eq, gte, lte, sql } from 'drizzle-orm';
import crypto from 'node:crypto';
import { db } from '../../db/client.js';
import {
  financeBudgets,
  financeCategories,
  financeRecurringBills,
  financeTransactions,
  users,
} from '../../db/schema.js';
import type {
  CreateFinanceCategoryInput,
  CreateFinanceRecurringBillInput,
  CreateFinanceTransactionInput,
  ExportFinanceSpreadsheetResponse,
  FinanceSpreadsheetRow,
  FinanceSpreadsheetSheet,
  ImportFinanceSpreadsheetInput,
  ImportFinanceSpreadsheetResult,
  PayFinanceRecurringBillInput,
  UpdateFinanceBudgetInput,
  UpdateFinanceCategoryInput,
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

async function getUserFamilyId(userId: string) {
  const currentUser = await db.query.users.findFirst({
    where: eq(users.id, userId),
  });
  return currentUser?.familyId || null;
}

// ==========================================
// CATEGORIAS
// ==========================================

export async function listFinanceCategories(userId: string, filterType?: 'expense' | 'income') {
  let categories = await db.query.financeCategories.findMany({
    where: eq(financeCategories.userId, userId),
    orderBy: [asc(financeCategories.createdAt)],
  });

  // Se o usuário não possui categorias cadastradas ou faltam categorias de receita, semeia
  const hasIncome = categories.some((c) => c.type === 'income');
  if (categories.length === 0 || !hasIncome) {
    const familyId = await getUserFamilyId(userId);
    const now = new Date().toISOString();

    const toInsert =
      categories.length === 0
        ? DEFAULT_FINANCE_CATEGORIES
        : DEFAULT_FINANCE_CATEGORIES.filter((c) => c.type === 'income');

    for (const def of toInsert) {
      await db.insert(financeCategories).values({
        id: crypto.randomUUID(),
        userId,
        familyId,
        name: def.name,
        color: def.color,
        icon: def.icon,
        type: def.type,
        isDefault: def.isDefault,
        createdAt: now,
      });
    }

    categories = await db.query.financeCategories.findMany({
      where: eq(financeCategories.userId, userId),
      orderBy: [asc(financeCategories.createdAt)],
    });
  }

  let result = (categories || []).map((c) => ({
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

  await db.insert(financeCategories).values({
    id,
    userId,
    familyId,
    name: data.name,
    color: data.color || 'indigo',
    icon: data.icon || 'Tag',
    type: data.type || 'expense',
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
  },
) {
  const conditions = [eq(financeTransactions.userId, userId)];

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

  return transactions;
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
    amount: data.amount,
    description: data.description,
    paymentMethod: data.paymentMethod || 'pix',
    authorName: data.authorName || null,
    recurringBillId: data.recurringBillId || null,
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

  await db
    .update(financeTransactions)
    .set({
      type: data.type ?? existing.type,
      amount: data.amount ?? existing.amount,
      description: data.description ?? existing.description,
      categoryId: data.categoryId ?? existing.categoryId,
      paymentMethod: data.paymentMethod ?? existing.paymentMethod,
      authorName: data.authorName ?? existing.authorName,
      subjectId: data.subjectId !== undefined ? data.subjectId : existing.subjectId,
      transactionDate: data.transactionDate ?? existing.transactionDate,
    })
    .where(eq(financeTransactions.id, id));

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
  return true;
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
    }));
  }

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

export async function getFinanceSummary(userId: string, monthYear: string) {
  const transactions = await listFinanceTransactions(userId, { monthYear });
  const budget = await getFinanceBudget(userId, monthYear);
  const recurringBills = await listFinanceRecurringBills(userId, monthYear);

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

  const pendingBillsCount = recurringBills.filter((b) => b.status === 'pending').length;

  return {
    monthYear,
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
  const [categories, transactions] = await Promise.all([
    listFinanceCategories(userId),
    listFinanceTransactions(userId),
  ]);

  const categoryMap = new Map(categories.map((c) => [c.id, c]));
  const expenseCategories = categories.filter((c) => (c.type || 'expense') === 'expense');
  const sheetsMap = new Map<string, FinanceSpreadsheetRow[]>();

  if (/^\d{4}-\d{2}$/.test(defaultMonthYear)) {
    sheetsMap.set(defaultMonthYear, []);
  }

  for (const tx of transactions) {
    const monthYear = tx.transactionDate.slice(0, 7);
    if (!/^\d{4}-\d{2}$/.test(monthYear)) continue;

    if (!sheetsMap.has(monthYear)) {
      sheetsMap.set(monthYear, []);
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

    sheets.push({
      monthYear,
      budget: {
        totalIncomeTarget: budget.totalIncomeTarget || 0,
        categoryBudgets,
      },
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
  };
}


