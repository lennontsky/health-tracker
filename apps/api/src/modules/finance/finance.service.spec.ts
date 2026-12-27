import { beforeEach, describe, expect, it, vi } from 'vitest';
import {
  createBusinessWithdrawalSchema,
  payFinanceDebtInstallmentSchema,
} from '@health-tracker/shared';
import { db } from '../../db/client.js';
import {
  createBusinessWithdrawal,
  createFinanceCategory,
  createFinanceDebt,
  createFinanceRecurringBill,
  createFinanceTransaction,
  deleteFinanceCategory,
  deleteFinanceDebt,
  deleteFinanceRecurringBill,
  deleteFinanceTransaction,
  exportFinanceSpreadsheet,
  getFinanceBudget,
  getFinanceSummary,
  importFinanceSpreadsheet,
  listFinanceCategories,
  listFinanceDebts,
  listFinanceRecurringBills,
  listFinanceTransactions,
  payFinanceDebtInstallment,
  payFinanceRecurringBill,
  saveFinanceBudget,
  toggleSkipFinanceRecurringBill,
  updateFinanceCategory,
  updateFinanceDebt,
  updateFinanceDebtPaymentDate,
  updateFinanceRecurringBill,
  updateFinanceTransaction,
} from './finance.service.js';

vi.mock('../../db/client.js', () => {
  return {
    db: {
      query: {
        users: {
          findFirst: vi.fn(),
        },
        financeCategories: {
          findMany: vi.fn(),
          findFirst: vi.fn(),
        },
        financeTransactions: {
          findMany: vi.fn(),
          findFirst: vi.fn(),
        },
        financeRecurringBills: {
          findMany: vi.fn(),
          findFirst: vi.fn(),
        },
        financeRecurringBillSkips: {
          findMany: vi.fn().mockResolvedValue([]),
          findFirst: vi.fn(),
        },
        financeDebts: {
          findMany: vi.fn().mockResolvedValue([]),
          findFirst: vi.fn(),
        },
        financeBudgets: {
          findFirst: vi.fn(),
        },
      },
      insert: vi.fn().mockReturnThis(),
      update: vi.fn().mockReturnThis(),
      delete: vi.fn().mockReturnThis(),
      values: vi.fn().mockReturnThis(),
      set: vi.fn().mockReturnThis(),
      where: vi.fn().mockReturnThis(),
    },
  };
});

describe('Finance Service', () => {
  const userId = 'user-test-123';

  beforeEach(() => {
    vi.clearAllMocks();
    vi.mocked(db.query.financeDebts.findMany).mockResolvedValue([]);
    vi.mocked(db.query.financeRecurringBillSkips.findMany).mockResolvedValue([]);
  });

  describe('Categories', () => {
    it('should list existing categories', async () => {
      const mockCategories = [
        { id: 'cat-1', name: 'Moradia', color: 'indigo', icon: 'Home', type: 'expense', isDefault: 1 },
        { id: 'cat-2', name: 'Salário', color: 'emerald', icon: 'Briefcase', type: 'income', isDefault: 1 },
      ];
      vi.mocked(db.query.financeCategories.findMany).mockResolvedValueOnce(mockCategories as any);

      const result = await listFinanceCategories(userId);
      expect(result).toEqual([
        { id: 'cat-1', name: 'Moradia', color: 'indigo', icon: 'Home', type: 'expense', isDefault: true },
        { id: 'cat-2', name: 'Salário', color: 'emerald', icon: 'Briefcase', type: 'income', isDefault: true },
      ]);
    });

    it('should filter categories by type', async () => {
      const mockCategories = [
        { id: 'cat-1', name: 'Moradia', color: 'indigo', icon: 'Home', type: 'expense', isDefault: 1 },
        { id: 'cat-2', name: 'Salário', color: 'emerald', icon: 'Briefcase', type: 'income', isDefault: 1 },
      ];
      vi.mocked(db.query.financeCategories.findMany).mockResolvedValueOnce(mockCategories as any);

      const result = await listFinanceCategories(userId, 'income');
      expect(result).toEqual([
        { id: 'cat-2', name: 'Salário', color: 'emerald', icon: 'Briefcase', type: 'income', isDefault: true },
      ]);
    });

    it('should seed default categories if user has none', async () => {
      vi.mocked(db.query.financeCategories.findMany)
        .mockResolvedValueOnce([]) // Primeira chamada vazia
        .mockResolvedValueOnce([
          { id: 'seeded-1', name: 'Moradia', color: 'indigo', icon: 'Home', type: 'expense', isDefault: 1 },
        ] as any);
      vi.mocked(db.query.users.findFirst).mockResolvedValueOnce({ id: userId, familyId: 'fam-1' } as any);

      const result = await listFinanceCategories(userId);
      expect(db.insert).toHaveBeenCalled();
      expect(result[0].name).toBe('Moradia');
      expect(result[0].isDefault).toBe(true);
    });

    it('should create a new category', async () => {
      vi.mocked(db.query.users.findFirst).mockResolvedValueOnce({ id: userId, familyId: 'fam-1' } as any);
      vi.mocked(db.query.financeCategories.findFirst).mockResolvedValueOnce({
        id: 'new-cat',
        name: 'Investimentos',
        color: 'emerald',
        icon: 'TrendingUp',
        isDefault: 0,
      } as any);

      const result = await createFinanceCategory(userId, {
        name: 'Investimentos',
        color: 'emerald',
        icon: 'TrendingUp',
      });

      expect(db.insert).toHaveBeenCalled();
      expect(result.name).toBe('Investimentos');
      expect(result.isDefault).toBe(false);
    });

    it('should update an existing category', async () => {
      vi.mocked(db.query.financeCategories.findFirst)
        .mockResolvedValueOnce({ id: 'cat-1', name: 'Old', color: 'indigo', icon: 'Tag', isDefault: 0 } as any)
        .mockResolvedValueOnce({ id: 'cat-1', name: 'Updated', color: 'sky', icon: 'Tag', isDefault: 0 } as any);

      const result = await updateFinanceCategory(userId, 'cat-1', { name: 'Updated', color: 'sky' });
      expect(db.update).toHaveBeenCalled();
      expect(result?.name).toBe('Updated');
    });

    it('should return null when updating non-existent category', async () => {
      vi.mocked(db.query.financeCategories.findFirst).mockResolvedValueOnce(undefined);
      const result = await updateFinanceCategory(userId, 'cat-404', { name: 'None' });
      expect(result).toBeNull();
    });

    it('should delete a category', async () => {
      vi.mocked(db.query.financeCategories.findFirst).mockResolvedValueOnce({ id: 'cat-1' } as any);
      const result = await deleteFinanceCategory(userId, 'cat-1');
      expect(db.delete).toHaveBeenCalled();
      expect(result).toBe(true);
    });

    it('should return false when deleting non-existent category', async () => {
      vi.mocked(db.query.financeCategories.findFirst).mockResolvedValueOnce(undefined);
      const result = await deleteFinanceCategory(userId, 'cat-404');
      expect(result).toBe(false);
    });
  });

  describe('Transactions', () => {
    it('should list transactions with filters', async () => {
      const mockTx = [
        { id: 'tx-1', amount: 5000, type: 'expense', description: 'Supermercado' },
      ];
      vi.mocked(db.query.financeTransactions.findMany).mockResolvedValueOnce(mockTx as any);

      const result = await listFinanceTransactions(userId, {
        monthYear: '2026-10',
        type: 'expense',
      });

      expect(result).toEqual(mockTx);
      expect(db.query.financeTransactions.findMany).toHaveBeenCalled();
    });

    it('should create a transaction', async () => {
      vi.mocked(db.query.users.findFirst).mockResolvedValueOnce({ id: userId, familyId: 'fam-1' } as any);
      vi.mocked(db.query.financeTransactions.findFirst).mockResolvedValueOnce({
        id: 'tx-new',
        amount: 15000,
        type: 'income',
        description: 'Salário',
      } as any);

      const result = await createFinanceTransaction(userId, {
        amount: 15000,
        type: 'income',
        description: 'Salário',
        categoryId: 'cat-1',
      });

      expect(db.insert).toHaveBeenCalled();
      expect(result.id).toBe('tx-new');
    });

    it('should update a transaction', async () => {
      vi.mocked(db.query.financeTransactions.findFirst)
        .mockResolvedValueOnce({ id: 'tx-1', amount: 1000, description: 'Antigo' } as any)
        .mockResolvedValueOnce({ id: 'tx-1', amount: 2000, description: 'Novo' } as any);

      const result = await updateFinanceTransaction(userId, 'tx-1', { amount: 2000 });
      expect(db.update).toHaveBeenCalled();
      expect(result?.amount).toBe(2000);
    });

    it('should delete a transaction', async () => {
      vi.mocked(db.query.financeTransactions.findFirst).mockResolvedValueOnce({ id: 'tx-1' } as any);
      const result = await deleteFinanceTransaction(userId, 'tx-1');
      expect(db.delete).toHaveBeenCalled();
      expect(result).toBe(true);
    });
  });

  describe('Recurring Bills', () => {
    it('should list recurring bills with paid status check in month', async () => {
      const mockBills = [
        { id: 'bill-1', title: 'Aluguel', expectedAmount: 250000, dueDay: 10, isActive: 1 },
      ];
      vi.mocked(db.query.financeRecurringBills.findMany).mockResolvedValueOnce(mockBills as any);
      vi.mocked(db.query.financeTransactions.findMany).mockResolvedValueOnce([
        { id: 'tx-bill-1', recurringBillId: 'bill-1', amount: 250000, transactionDate: '2026-10-10' },
      ] as any);

      const result = await listFinanceRecurringBills(userId, '2026-10');
      expect(result).toHaveLength(1);
      expect(result[0].status).toBe('paid');
      expect(result[0].paidTransactionId).toBe('tx-bill-1');
    });

    it('should create recurring bill', async () => {
      vi.mocked(db.query.users.findFirst).mockResolvedValueOnce({ id: userId, familyId: 'fam-1' } as any);
      vi.mocked(db.query.financeRecurringBills.findFirst).mockResolvedValueOnce({
        id: 'bill-new',
        title: 'Internet',
        expectedAmount: 12000,
        dueDay: 15,
        isActive: 1,
      } as any);

      const result = await createFinanceRecurringBill(userId, {
        title: 'Internet',
        expectedAmount: 12000,
        dueDay: 15,
      });

      expect(db.insert).toHaveBeenCalled();
      expect(result.title).toBe('Internet');
    });

    it('should update recurring bill', async () => {
      vi.mocked(db.query.financeRecurringBills.findFirst)
        .mockResolvedValueOnce({ id: 'bill-1', title: 'Net', expectedAmount: 10000 } as any)
        .mockResolvedValueOnce({ id: 'bill-1', title: 'Net Fibra', expectedAmount: 12000 } as any);

      const result = await updateFinanceRecurringBill(userId, 'bill-1', { title: 'Net Fibra' });
      expect(result?.title).toBe('Net Fibra');
    });

    it('should delete recurring bill', async () => {
      vi.mocked(db.query.financeRecurringBills.findFirst).mockResolvedValueOnce({ id: 'bill-1' } as any);
      const result = await deleteFinanceRecurringBill(userId, 'bill-1');
      expect(result).toBe(true);
    });

    it('should pay recurring bill and generate an expense transaction', async () => {
      vi.mocked(db.query.financeRecurringBills.findFirst).mockResolvedValueOnce({
        id: 'bill-1',
        title: 'Condomínio',
        categoryId: 'cat-moradia',
      } as any);
      vi.mocked(db.query.users.findFirst).mockResolvedValueOnce({ id: userId, familyId: 'fam-1' } as any);
      vi.mocked(db.query.financeTransactions.findFirst).mockResolvedValueOnce({
        id: 'tx-condominio',
        amount: 85000,
        type: 'expense',
        recurringBillId: 'bill-1',
      } as any);

      const result = await payFinanceRecurringBill(userId, 'bill-1', {
        actualAmount: 85000,
        paymentMethod: 'pix',
        authorName: 'Member C',
      });

      expect(db.insert).toHaveBeenCalled();
      expect(result?.paidAmount).toBe(85000);
      expect(result?.transaction.id).toBe('tx-condominio');
    });

    it('should toggle skip recurring bill (create skip record when active)', async () => {
      vi.mocked(db.query.financeRecurringBills.findFirst).mockResolvedValueOnce({
        id: 'bill-1',
        userId,
        title: 'Condomínio',
      } as any);
      vi.mocked(db.query.financeRecurringBillSkips.findFirst).mockResolvedValueOnce(undefined);

      const result = await toggleSkipFinanceRecurringBill(userId, 'bill-1', '2026-10');

      expect(db.insert).toHaveBeenCalled();
      expect(result.skippedThisMonth).toBe(true);
      expect(result.recurringBillId).toBe('bill-1');
      expect(result.monthYear).toBe('2026-10');
    });

    it('should toggle skip recurring bill (delete skip record when already skipped)', async () => {
      vi.mocked(db.query.financeRecurringBills.findFirst).mockResolvedValueOnce({
        id: 'bill-1',
        userId,
        title: 'Condomínio',
      } as any);
      vi.mocked(db.query.financeRecurringBillSkips.findFirst).mockResolvedValueOnce({
        id: 'skip-1',
        userId,
        recurringBillId: 'bill-1',
        monthYear: '2026-10',
      } as any);

      const result = await toggleSkipFinanceRecurringBill(userId, 'bill-1', '2026-10');

      expect(db.delete).toHaveBeenCalled();
      expect(result.skippedThisMonth).toBe(false);
      expect(result.recurringBillId).toBe('bill-1');
    });

    it('should throw error when toggling skip on nonexistent recurring bill', async () => {
      vi.mocked(db.query.financeRecurringBills.findFirst).mockResolvedValueOnce(undefined);

      await expect(
        toggleSkipFinanceRecurringBill(userId, 'bill-none', '2026-10'),
      ).rejects.toThrow('Conta fixa não encontrada');
    });

    it('should list recurring bills with skippedThisMonth flag populated from skips table', async () => {
      const mockBills = [
        { id: 'bill-1', title: 'Aluguel', expectedAmount: 250000, dueDay: 10, isActive: 1 },
        { id: 'bill-2', title: 'Internet', expectedAmount: 12000, dueDay: 15, isActive: 1 },
      ];
      vi.mocked(db.query.financeRecurringBills.findMany).mockResolvedValueOnce(mockBills as any);
      vi.mocked(db.query.financeRecurringBillSkips.findMany).mockResolvedValueOnce([
        { id: 'skip-1', recurringBillId: 'bill-2', monthYear: '2026-10' },
      ] as any);
      vi.mocked(db.query.financeTransactions.findMany).mockResolvedValueOnce([] as any);

      const result = await listFinanceRecurringBills(userId, '2026-10');
      expect(result).toHaveLength(2);
      expect(result[0].skippedThisMonth).toBe(false);
      expect(result[1].skippedThisMonth).toBe(true);
    });
  });

  describe('Budgets and Summary', () => {
    it('should get finance budget with default zero if not found', async () => {
      vi.mocked(db.query.financeBudgets.findFirst).mockResolvedValueOnce(undefined);
      const result = await getFinanceBudget(userId, '2026-10');
      expect(result.monthYear).toBe('2026-10');
      expect(result.totalIncomeTarget).toBe(0);
      expect(result.categoryCaps).toEqual({});
    });

    it('should get saved finance budget parsing JSON categoryCaps', async () => {
      vi.mocked(db.query.financeBudgets.findFirst).mockResolvedValueOnce({
        id: 'b-1',
        userId,
        familyId: 'fam-1',
        monthYear: '2026-10',
        totalIncomeTarget: 1500000,
        categoryCaps: JSON.stringify({ 'cat-1': 500000 }),
        createdAt: '2026-10-01',
      } as any);

      const result = await getFinanceBudget(userId, '2026-10');
      expect(result.totalIncomeTarget).toBe(1500000);
      expect(result.categoryCaps).toEqual({ 'cat-1': 500000 });
    });

    it('should save budget (insert if new)', async () => {
      vi.mocked(db.query.financeBudgets.findFirst)
        .mockResolvedValueOnce(undefined) // existing check
        .mockResolvedValueOnce({
          id: 'b-new',
          userId,
          familyId: 'fam-1',
          monthYear: '2026-10',
          totalIncomeTarget: 1800000,
          categoryCaps: JSON.stringify({ 'cat-1': 600000 }),
          createdAt: '2026-10-01',
        } as any);
      vi.mocked(db.query.users.findFirst).mockResolvedValueOnce({ id: userId, familyId: 'fam-1' } as any);

      const result = await saveFinanceBudget(userId, '2026-10', {
        totalIncomeTarget: 1800000,
        categoryCaps: { 'cat-1': 600000 },
      });

      expect(db.insert).toHaveBeenCalled();
      expect(result.totalIncomeTarget).toBe(1800000);
    });

    it('should get consolidated finance summary', async () => {
      vi.mocked(db.query.financeTransactions.findMany).mockResolvedValueOnce([
        { id: 'tx-1', type: 'income', amount: 1000000 },
        { id: 'tx-2', type: 'expense', amount: 250000, categoryId: 'cat-1' },
        { id: 'tx-3', type: 'expense', amount: 50000, categoryId: 'cat-2' },
      ] as any);

      vi.mocked(db.query.financeBudgets.findFirst).mockResolvedValueOnce({
        id: 'b-1',
        userId,
        familyId: 'fam-1',
        monthYear: '2026-10',
        totalIncomeTarget: 1200000,
        categoryCaps: JSON.stringify({ 'cat-1': 300000, 'cat-2': 100000 }),
        createdAt: '2026-10-01',
      } as any);

      vi.mocked(db.query.financeRecurringBills.findMany).mockResolvedValueOnce([
        { id: 'bill-1', title: 'Internet', expectedAmount: 12000, dueDay: 15, isActive: 1 },
      ] as any);
      // second transactions call for bill status check:
      vi.mocked(db.query.financeTransactions.findMany).mockResolvedValueOnce([] as any);

      const summary = await getFinanceSummary(userId, '2026-10');

      expect(summary.totalIncome).toBe(1000000);
      expect(summary.totalExpenses).toBe(300000);
      expect(summary.balance).toBe(700000);
      expect(summary.plannedIncome).toBe(1200000);
      expect(summary.categoryExpenses).toEqual({
        'cat-1': 250000,
        'cat-2': 50000,
      });
      expect(summary.pendingBillsCount).toBe(1);
    });

    it('should exclude skipped recurring bills from pendingBillsCount in summary', async () => {
      vi.mocked(db.query.financeTransactions.findMany).mockResolvedValueOnce([] as any);
      vi.mocked(db.query.financeBudgets.findFirst).mockResolvedValueOnce({
        id: 'b-1',
        userId,
        familyId: 'fam-1',
        monthYear: '2026-10',
        totalIncomeTarget: 1000000,
        categoryCaps: '{}',
        createdAt: '2026-10-01',
      } as any);

      vi.mocked(db.query.financeRecurringBills.findMany).mockResolvedValueOnce([
        { id: 'bill-1', title: 'Internet', expectedAmount: 12000, dueDay: 15, isActive: 1 },
        { id: 'bill-2', title: 'Academia', expectedAmount: 10000, dueDay: 20, isActive: 1 },
      ] as any);
      vi.mocked(db.query.financeRecurringBillSkips.findMany).mockResolvedValueOnce([
        { id: 'skip-1', recurringBillId: 'bill-2', monthYear: '2026-10' },
      ] as any);
      vi.mocked(db.query.financeTransactions.findMany).mockResolvedValueOnce([] as any);

      const summary = await getFinanceSummary(userId, '2026-10');

      // Only bill-1 is pending because bill-2 was skipped this month
      expect(summary.pendingBillsCount).toBe(1);
    });
  });

  describe('Spreadsheet Export & Import', () => {
    it('should export transactions and monthly budget grouped by monthYear sheets', async () => {
      vi.mocked(db.query.financeCategories.findMany).mockResolvedValueOnce([
        { id: 'cat-1', name: 'Moradia', color: 'indigo', icon: 'Home', type: 'expense', isDefault: 1 },
        { id: 'cat-2', name: 'Salário', color: 'emerald', icon: 'Briefcase', type: 'income', isDefault: 1 },
      ] as any);

      vi.mocked(db.query.financeTransactions.findMany).mockResolvedValueOnce([
        {
          id: 'tx-1',
          type: 'income',
          amount: 850000,
          description: 'Salário Outubro',
          categoryId: 'cat-2',
          paymentMethod: 'pix',
          authorName: 'Member A',
          transactionDate: '2026-10-05T12:00:00.000Z',
        },
        {
          id: 'tx-2',
          type: 'expense',
          amount: 240000,
          description: 'Aluguel',
          categoryId: 'cat-1',
          paymentMethod: 'pix',
          authorName: 'Member A',
          transactionDate: '2026-10-10T12:00:00.000Z',
        },
      ] as any);

      vi.mocked(db.query.financeBudgets.findFirst)
        .mockResolvedValueOnce({
          id: 'b-2026-10',
          userId,
          familyId: 'fam-1',
          monthYear: '2026-10',
          totalIncomeTarget: 850000,
          categoryCaps: JSON.stringify({ 'cat-1': 250000 }),
          createdAt: '2026-10-01',
        } as any)
        .mockResolvedValueOnce(undefined);

      const exported = await exportFinanceSpreadsheet(userId, '2026-11');

      expect(exported.sheets).toHaveLength(2);
      expect(exported.sheets[0].monthYear).toBe('2026-10');
      expect(exported.sheets[0].budget).toEqual({
        totalIncomeTarget: 850000,
        categoryBudgets: [
          {
            categoryName: 'Moradia',
            plannedAmount: 250000,
            actualAmount: 240000,
          },
        ],
      });
      expect(exported.sheets[0].rows).toEqual([
        {
          date: '2026-10-05',
          type: 'income',
          categoryName: 'Salário',
          description: 'Salário Outubro',
          amount: 850000,
          paymentMethod: 'pix',
          authorName: 'Member A',
        },
        {
          date: '2026-10-10',
          type: 'expense',
          categoryName: 'Moradia',
          description: 'Aluguel',
          amount: 240000,
          paymentMethod: 'pix',
          authorName: 'Member A',
        },
      ]);
      expect(exported.sheets[1]).toEqual({
        monthYear: '2026-11',
        budget: {
          totalIncomeTarget: 0,
          categoryBudgets: [
            {
              categoryName: 'Moradia',
              plannedAmount: 0,
              actualAmount: 0,
            },
          ],
        },
        rows: [],
      });
    });

    it('should replace month transactions, save monthly budget, and auto-create missing categories on import', async () => {
      vi.mocked(db.query.financeCategories.findMany).mockResolvedValueOnce([
        { id: 'cat-1', name: 'Moradia', color: 'indigo', icon: 'Home', type: 'expense', isDefault: 1 },
        { id: 'cat-2', name: 'Salário', color: 'emerald', icon: 'Briefcase', type: 'income', isDefault: 1 },
      ] as any);
      vi.mocked(db.query.users.findFirst).mockResolvedValue({ id: userId, familyId: 'fam-1' } as any);
      vi.mocked(db.query.financeBudgets.findFirst)
        .mockResolvedValueOnce(undefined)
        .mockResolvedValueOnce({
          id: 'b-saved',
          userId,
          familyId: 'fam-1',
          monthYear: '2026-10',
          totalIncomeTarget: 900000,
          categoryCaps: JSON.stringify({ 'cat-1': 260000 }),
          createdAt: '2026-10-01',
        } as any);

      const result = await importFinanceSpreadsheet(userId, {
        sheets: [
          {
            monthYear: '2026-10',
            budget: {
              totalIncomeTarget: 900000,
              categoryBudgets: [
                { categoryName: 'Moradia', plannedAmount: 260000 },
                { categoryName: 'Viagem', plannedAmount: 120000 },
              ],
            },
            rows: [
              {
                date: '2026-10-10',
                type: 'expense',
                categoryName: 'moradia',
                description: 'Aluguel Atualizado',
                amount: 260000,
                paymentMethod: 'pix',
                authorName: 'Member A',
              },
              {
                date: '2026-10-15',
                type: 'expense',
                categoryName: 'Viagem',
                description: 'Hotel Feriado',
                amount: 95000,
                paymentMethod: 'credit_card',
                authorName: 'Member A',
              },
            ],
          },
        ],
      });

      expect(db.delete).toHaveBeenCalledTimes(1);
      expect(result).toEqual({
        importedMonths: ['2026-10'],
        totalTransactions: 2,
        createdCategories: 1,
        updatedBudgets: 1,
      });
    });

    it('should export projected debts per month and replace existing debts on spreadsheet import', async () => {
      vi.mocked(db.query.financeCategories.findMany).mockResolvedValue([
        { id: 'cat-transp', name: 'Transporte', color: 'blue', icon: 'Car', type: 'expense', isDefault: 1 },
      ] as any);
      vi.mocked(db.query.financeTransactions.findMany).mockResolvedValue([]);
      vi.mocked(db.query.financeDebts.findMany).mockResolvedValueOnce([
        {
          id: 'debt-1',
          userId,
          categoryId: 'cat-transp',
          title: 'Financiamento Carro',
          creditor: 'Santander',
          installmentAmount: 125000,
          totalInstallments: 12,
          paidInstallments: 2,
          startMonthYear: '2026-08',
          dueDay: 15,
          isActive: 1,
          createdAt: '2026-08-01',
        },
      ] as any);
      vi.mocked(db.query.financeBudgets.findFirst).mockResolvedValue(undefined);

      const exported = await exportFinanceSpreadsheet(userId, '2026-10');
      expect(exported.sheets[0].debts).toEqual([
        {
          title: 'Financiamento Carro',
          creditor: 'Santander',
          categoryName: 'Transporte',
          installmentAmount: 125000,
          currentInstallment: 3,
          totalInstallments: 12,
          dueDay: 15,
          status: 'pending',
        },
      ]);

      vi.mocked(db.query.users.findFirst).mockResolvedValue({ id: userId, familyId: 'fam-1' } as any);

      const importedResult = await importFinanceSpreadsheet(userId, {
        sheets: [
          {
            monthYear: '2026-10',
            debts: [
              {
                title: 'Financiamento Carro',
                creditor: 'Santander',
                categoryName: 'Transporte',
                installmentAmount: 125000,
                currentInstallment: 3,
                totalInstallments: 12,
                dueDay: 15,
                status: 'paid',
              },
            ],
            rows: [],
          },
        ],
      });

      expect(importedResult.updatedDebts).toBe(1);
    });
  });

  describe('Debts & Installments (Issue #129)', () => {
    it('should list debts and project installment status for a target monthYear', async () => {
      vi.mocked(db.query.financeDebts.findMany).mockResolvedValueOnce([
        {
          id: 'debt-1',
          userId,
          categoryId: 'cat-transp',
          title: 'Financiamento Carro',
          creditor: 'Santander',
          installmentAmount: 120000,
          totalInstallments: 10,
          paidInstallments: 2,
          startMonthYear: '2026-08',
          dueDay: 15,
          isActive: 1,
          createdAt: '2026-08-01',
        },
      ] as any);
      vi.mocked(db.query.financeTransactions.findMany).mockResolvedValueOnce([]);

      const debtsOct = await listFinanceDebts(userId, '2026-10');
      expect(debtsOct).toHaveLength(1);
      expect(debtsOct[0].currentInstallmentInMonth).toBe(3);
      expect(debtsOct[0].isProjectedInMonth).toBe(true);
      expect(debtsOct[0].statusInMonth).toBe('pending');
      expect(debtsOct[0].totalAmount).toBe(1200000);
      expect(debtsOct[0].amortizedAmount).toBe(240000);
      expect(debtsOct[0].remainingBalance).toBe(960000);
      expect(debtsOct[0].progressPercentage).toBe(20);
    });

    it('should create, update, pay installment, and delete a debt', async () => {
      vi.mocked(db.query.users.findFirst).mockResolvedValue({ id: userId, familyId: 'fam-1' } as any);
      vi.mocked(db.query.financeDebts.findFirst).mockResolvedValueOnce({
        id: 'debt-new',
        userId,
        categoryId: 'cat-1',
        title: 'Geladeira',
        creditor: 'Nubank',
        installmentAmount: 35000,
        totalInstallments: 10,
        paidInstallments: 0,
        startMonthYear: '2026-10',
        dueDay: 10,
        isActive: 1,
        createdAt: '2026-10-01',
      } as any);

      const created = await createFinanceDebt(userId, {
        title: 'Geladeira',
        creditor: 'Nubank',
        categoryId: 'cat-1',
        installmentAmount: 35000,
        totalInstallments: 10,
        paidInstallments: 0,
        startMonthYear: '2026-10',
        dueDay: 10,
      });
      expect(created.title).toBe('Geladeira');
      expect(created.currentInstallmentInMonth).toBe(1);

      vi.mocked(db.query.financeDebts.findFirst)
        .mockResolvedValueOnce({
          id: 'debt-new',
          userId,
          categoryId: 'cat-1',
          title: 'Geladeira',
          creditor: 'Nubank',
          installmentAmount: 35000,
          totalInstallments: 10,
          paidInstallments: 0,
          startMonthYear: '2026-10',
          dueDay: 10,
          isActive: 1,
        } as any)
        .mockResolvedValueOnce({
          id: 'debt-new',
          userId,
          categoryId: 'cat-1',
          title: 'Geladeira',
          creditor: 'Nubank',
          installmentAmount: 35000,
          totalInstallments: 10,
          paidInstallments: 1,
          startMonthYear: '2026-10',
          dueDay: 10,
          isActive: 1,
        } as any);

      vi.mocked(db.query.financeTransactions.findFirst).mockResolvedValueOnce({
        id: 'tx-debt-1',
        amount: 35000,
        type: 'expense',
        debtId: 'debt-new',
        transactionDate: '2026-10-10T12:00:00.000Z',
      } as any);

      const payResult = await payFinanceDebtInstallment(userId, 'debt-new', {
        monthYear: '2026-10',
        paymentMethod: 'pix',
        authorName: 'Member A',
      });
      expect(payResult?.installmentNumber).toBe(1);
      expect(payResult?.debt.paidInstallments).toBe(1);
      expect(payResult?.debt.statusInMonth).toBe('paid');

      vi.mocked(db.query.financeDebts.findFirst)
        .mockResolvedValueOnce({
          id: 'debt-new',
          userId,
          title: 'Geladeira',
          creditor: 'Nubank',
          installmentAmount: 35000,
          totalInstallments: 10,
          paidInstallments: 1,
          startMonthYear: '2026-10',
          dueDay: 10,
          isActive: 1,
        } as any)
        .mockResolvedValueOnce({
          id: 'debt-new',
          userId,
          title: 'Geladeira Inox',
          creditor: 'Nubank',
          installmentAmount: 35000,
          totalInstallments: 10,
          paidInstallments: 1,
          startMonthYear: '2026-10',
          dueDay: 10,
          isActive: 1,
        } as any);

      const updated = await updateFinanceDebt(userId, 'debt-new', { title: 'Geladeira Inox' });
      expect(updated?.title).toBe('Geladeira Inox');

      vi.mocked(db.query.financeDebts.findFirst).mockResolvedValueOnce({ id: 'debt-new' } as any);
      const deleted = await deleteFinanceDebt(userId, 'debt-new');
      expect(deleted).toBe(true);
    });

    it('should create, calculate amortization and pay free-mode debts (vaquinha/saldo alvo)', async () => {
      vi.mocked(db.query.financeDebts.findFirst).mockResolvedValueOnce({
        id: 'debt-free-1',
        userId,
        familyId: 'fam-1',
        categoryId: 'cat-1',
        title: 'Empréstimo Irmão',
        creditor: 'Chico',
        type: 'free',
        installmentAmount: 0,
        totalInstallments: 1,
        paidInstallments: 0,
        totalAmount: 200000, // R$ 2.000,00
        paidAmount: 50000, // R$ 500,00 já pago previamente
        startMonthYear: '2026-10',
        dueDay: 15,
        isActive: 1,
        createdAt: '2026-10-01',
      } as any);

      const created = await createFinanceDebt(userId, {
        title: 'Empréstimo Irmão',
        creditor: 'Chico',
        categoryId: 'cat-1',
        type: 'free',
        totalAmount: 200000,
        paidAmount: 50000,
        startMonthYear: '2026-10',
        dueDay: 15,
      });

      expect(created.type).toBe('free');
      expect(created.totalAmount).toBe(200000);
      expect(created.amortizedAmount).toBe(50000);
      expect(created.remainingBalance).toBe(150000);
      expect(created.progressPercentage).toBe(25);
      expect(created.isProjectedInMonth).toBe(false);

      vi.mocked(db.query.financeDebts.findFirst)
        .mockResolvedValueOnce({
          id: 'debt-free-1',
          userId,
          title: 'Empréstimo Irmão',
          creditor: 'Chico',
          type: 'free',
          categoryId: 'cat-1',
          totalAmount: 200000,
          paidAmount: 50000,
          startMonthYear: '2026-10',
          dueDay: 15,
          isActive: 1,
        } as any)
        .mockResolvedValueOnce({
          id: 'debt-free-1',
          userId,
          title: 'Empréstimo Irmão',
          creditor: 'Chico',
          type: 'free',
          categoryId: 'cat-1',
          totalAmount: 200000,
          paidAmount: 100000, // 50000 + 50000 amortizados
          startMonthYear: '2026-10',
          dueDay: 15,
          isActive: 1,
        } as any);

      vi.mocked(db.query.financeTransactions.findFirst).mockResolvedValueOnce({
        id: 'tx-debt-free',
        amount: 50000,
        type: 'expense',
        debtId: 'debt-free-1',
        description: 'Empréstimo Irmão - Amortização avulsa (Chico)',
        transactionDate: '2026-10-15T12:00:00.000Z',
      } as any);

      const payResult = await payFinanceDebtInstallment(userId, 'debt-free-1', {
        monthYear: '2026-10',
        actualAmount: 50000,
        paymentMethod: 'pix',
        authorName: 'Member A',
      });

      expect(payResult).not.toBeNull();
      expect(payResult?.paidAmount).toBe(50000);
      expect(payResult?.installmentNumber).toBeNull();
      expect(payResult?.debt.totalAmount).toBe(200000);
      expect(payResult?.debt.amortizedAmount).toBe(100000);
      expect(payResult?.debt.remainingBalance).toBe(100000);
      expect(payResult?.debt.progressPercentage).toBe(50);
      expect(payResult?.debt.statusInMonth).toBe('paid');
      expect(payResult?.transaction.description).toContain('Amortização avulsa');
    });

    it('should update the payment date of a paid debt installment (including moving across months)', async () => {
      vi.mocked(db.query.financeDebts.findFirst).mockResolvedValueOnce({
        id: 'debt-1',
        userId,
        title: 'Financiamento Carro',
        creditor: 'Santander',
        type: 'installments',
        installmentAmount: 120000,
        totalInstallments: 10,
        paidInstallments: 3,
        startMonthYear: '2026-08',
        dueDay: 15,
        isActive: true,
      } as any);

      vi.mocked(db.query.financeTransactions.findFirst)
        .mockResolvedValueOnce({
          id: 'tx-inst-3',
          userId,
          debtId: 'debt-1',
          type: 'expense',
          amount: 120000,
          description: 'Financiamento Carro - Parcela 3/10 (Santander)',
          paymentMethod: 'pix',
          transactionDate: '2026-10-15T12:00:00.000Z',
        } as any)
        .mockResolvedValueOnce({
          id: 'tx-inst-3',
          userId,
          debtId: 'debt-1',
          type: 'expense',
          amount: 120000,
          description: 'Financiamento Carro - Parcela 3/10 (Santander)',
          paymentMethod: 'pix',
          transactionDate: '2026-09-29T12:00:00.000Z',
        } as any);

      const result = await updateFinanceDebtPaymentDate(userId, 'debt-1', 'tx-inst-3', {
        paidAt: '2026-09-29',
      });

      expect(result).not.toBeNull();
      expect(result?.debtId).toBe('debt-1');
      expect(result?.transaction.transactionDate).toBe('2026-09-29T12:00:00.000Z');
      expect(db.update).toHaveBeenCalled();

      // Verifica que mesmo quando a transação mudou para 2026-09, listFinanceDebts em 2026-10
      // ainda vincula a Parcela 3/10 como quitada e lista o histórico de pagamentos
      vi.mocked(db.query.financeDebts.findMany).mockResolvedValueOnce([
        {
          id: 'debt-1',
          userId,
          categoryId: 'cat-transp',
          title: 'Financiamento Carro',
          creditor: 'Santander',
          type: 'installments',
          installmentAmount: 120000,
          totalInstallments: 10,
          paidInstallments: 3,
          startMonthYear: '2026-08',
          dueDay: 15,
          isActive: true,
          createdAt: '2026-08-01',
        },
      ] as any);

      vi.mocked(db.query.financeTransactions.findMany).mockResolvedValueOnce([
        {
          id: 'tx-inst-3',
          userId,
          debtId: 'debt-1',
          type: 'expense',
          amount: 120000,
          description: 'Financiamento Carro - Parcela 3/10 (Santander)',
          paymentMethod: 'pix',
          authorName: 'Member A',
          transactionDate: '2026-09-29T12:00:00.000Z',
        },
      ] as any);

      const debtsOct = await listFinanceDebts(userId, '2026-10');
      expect(debtsOct[0].statusInMonth).toBe('paid');
      expect(debtsOct[0].paidAtInMonth).toBe('2026-09-29T12:00:00.000Z');
      expect(debtsOct[0].paidTransactionIdInMonth).toBe('tx-inst-3');
      expect(debtsOct[0].payments).toHaveLength(1);
      expect(debtsOct[0].payments?.[0].paidAt).toBe('2026-09-29T12:00:00.000Z');
    });

    it('should pay debt installment using custom paidAt date and reject future paidAt in schema (Issue #237)', async () => {
      // 1. Validação do schema contra data futura
      expect(
        payFinanceDebtInstallmentSchema.safeParse({
          monthYear: '2026-10',
          paidAt: '2026-10-03',
        }).success,
      ).toBe(true);

      expect(
        payFinanceDebtInstallmentSchema.safeParse({
          monthYear: '2026-10',
          paidAt: '2099-12-31',
        }).success,
      ).toBe(false);

      // 2. Service utiliza paidAt informado ao criar transação da parcela
      vi.mocked(db.query.users.findFirst).mockResolvedValue({ id: userId, familyId: 'fam-1' } as any);
      vi.mocked(db.query.financeDebts.findFirst)
        .mockResolvedValueOnce({
          id: 'debt-237',
          userId,
          categoryId: 'cat-1',
          title: 'Empréstimo Pessoal',
          creditor: 'Itaú',
          type: 'installments',
          installmentAmount: 80000,
          totalInstallments: 12,
          paidInstallments: 1,
          startMonthYear: '2026-09',
          dueDay: 15,
          isActive: true,
        } as any)
        .mockResolvedValueOnce({
          id: 'debt-237',
          userId,
          categoryId: 'cat-1',
          title: 'Empréstimo Pessoal',
          creditor: 'Itaú',
          type: 'installments',
          installmentAmount: 80000,
          totalInstallments: 12,
          paidInstallments: 2,
          startMonthYear: '2026-09',
          dueDay: 15,
          isActive: true,
        } as any);

      vi.mocked(db.query.financeTransactions.findFirst).mockResolvedValueOnce({
        id: 'tx-237',
        userId,
        debtId: 'debt-237',
        type: 'expense',
        amount: 80000,
        description: 'Empréstimo Pessoal - Parcela 2/12 (Itaú)',
        paymentMethod: 'pix',
        authorName: 'Member A',
        transactionDate: '2026-10-03T12:00:00.000Z',
      } as any);

      vi.mocked(db.query.financeTransactions.findMany).mockResolvedValueOnce([
        {
          id: 'tx-237',
          userId,
          debtId: 'debt-237',
          type: 'expense',
          amount: 80000,
          description: 'Empréstimo Pessoal - Parcela 2/12 (Itaú)',
          paymentMethod: 'pix',
          authorName: 'Member A',
          transactionDate: '2026-10-03T12:00:00.000Z',
        },
      ] as any);

      const payResult = await payFinanceDebtInstallment(userId, 'debt-237', {
        monthYear: '2026-10',
        paymentMethod: 'pix',
        authorName: 'Member A',
        paidAt: '2026-10-03',
      });

      expect(payResult).not.toBeNull();
      expect(payResult?.installmentNumber).toBe(2);
      expect(payResult?.transaction.transactionDate).toBe('2026-10-03T12:00:00.000Z');
      expect(payResult?.debt.paidAtInMonth).toBe('2026-10-03T12:00:00.000Z');
      expect(payResult?.debt.payments?.[0].paidAt).toBe('2026-10-03T12:00:00.000Z');
    });
  });

  describe('Business Finance (PJ) & Linked Withdrawals (Issue #270)', () => {
    it('should seed and list business categories isolated from personal categories', async () => {
      vi.mocked(db.query.financeCategories.findMany)
        .mockResolvedValueOnce([])
        .mockResolvedValueOnce([
          {
            id: 'cat-pj-fat',
            name: 'Faturamento',
            color: 'emerald',
            icon: 'TrendingUp',
            type: 'income',
            scope: 'business',
            isDefault: true,
          },
          {
            id: 'cat-pj-imp',
            name: 'Impostos',
            color: 'rose',
            icon: 'Receipt',
            type: 'expense',
            scope: 'business',
            isDefault: true,
          },
          {
            id: 'cat-pj-ret',
            name: 'Retirada / Pró-labore',
            color: 'purple',
            icon: 'ArrowRightLeft',
            type: 'expense',
            scope: 'business',
            isDefault: true,
          },
        ] as any);
      vi.mocked(db.query.users.findFirst).mockResolvedValueOnce({ id: userId, familyId: 'fam-1' } as any);

      const businessCats = await listFinanceCategories(userId, undefined, 'business');
      expect(db.insert).toHaveBeenCalled();
      expect(businessCats).toHaveLength(3);
      expect(businessCats.every((c: any) => c.scope === 'business')).toBe(true);
    });

    it('should isolate business transactions from personal summary and calculate business summary accurately', async () => {
      vi.mocked(db.query.financeTransactions.findMany).mockResolvedValueOnce([
        {
          id: 'tx-pj-1',
          type: 'income',
          scope: 'business',
          amount: 2500000,
          categoryId: 'cat-pj-fat',
          description: 'Nota Fiscal Consultoria',
        },
        {
          id: 'tx-pj-2',
          type: 'expense',
          scope: 'business',
          amount: 150000,
          categoryId: 'cat-pj-imp',
          description: 'DAS Simples Nacional',
        },
        {
          id: 'tx-pj-3',
          type: 'expense',
          scope: 'business',
          amount: 1200000,
          categoryId: 'cat-pj-ret',
          linkedTransactionId: 'tx-pf-ret-1',
          description: 'Retirada / Pró-labore',
        },
      ] as any);

      const pjSummary = await getFinanceSummary(userId, '2026-10', 'business');
      expect(pjSummary.scope).toBe('business');
      expect(pjSummary.totalIncome).toBe(2500000);
      expect(pjSummary.totalExpenses).toBe(1350000);
      expect(pjSummary.balance).toBe(1150000);
      expect(pjSummary.plannedIncome).toBe(0);
      expect(pjSummary.pendingBillsCount).toBe(0);
      expect(pjSummary.categoryExpenses).toEqual({
        'cat-pj-imp': 150000,
        'cat-pj-ret': 1200000,
      });
    });

    it('should create atomic linked business withdrawal (PJ expense + PF income)', async () => {
      const parsedInput = createBusinessWithdrawalSchema.parse({
        amount: 1200000,
        description: 'Retirada Outubro',
        paymentMethod: 'pix',
        businessCategoryId: '00000000-0000-0000-0000-000000000010',
        personalCategoryId: '00000000-0000-0000-0000-000000000020',
      });

      vi.mocked(db.query.users.findFirst).mockResolvedValueOnce({ id: userId, familyId: 'fam-1' } as any);
      vi.mocked(db.query.financeTransactions.findFirst)
        .mockResolvedValueOnce(undefined)
        .mockResolvedValueOnce(undefined);

      const result = await createBusinessWithdrawal(userId, parsedInput);

      expect(db.insert).toHaveBeenCalledTimes(2);
      expect(result.businessTransaction.scope).toBe('business');
      expect(result.businessTransaction.type).toBe('expense');
      expect(result.businessTransaction.amount).toBe(1200000);
      expect(result.personalTransaction.scope).toBe('personal');
      expect(result.personalTransaction.type).toBe('income');
      expect(result.personalTransaction.amount).toBe(1200000);
      expect(result.businessTransaction.linkedTransactionId).toBe(result.personalTransaction.id);
      expect(result.personalTransaction.linkedTransactionId).toBe(result.businessTransaction.id);
    });

    it('should cascade update and delete across linked transactions (PJ <-> PF)', async () => {
      vi.mocked(db.query.financeTransactions.findFirst)
        .mockResolvedValueOnce({
          id: 'tx-pj-withdraw',
          userId,
          scope: 'business',
          type: 'expense',
          amount: 1000000,
          description: 'Retirada',
          paymentMethod: 'pix',
          linkedTransactionId: 'tx-pf-income',
          transactionDate: '2026-10-10T12:00:00.000Z',
        } as any)
        .mockResolvedValueOnce({
          id: 'tx-pj-withdraw',
          userId,
          scope: 'business',
          type: 'expense',
          amount: 1400000,
          description: 'Retirada Ajustada',
          paymentMethod: 'pix',
          linkedTransactionId: 'tx-pf-income',
          transactionDate: '2026-10-10T12:00:00.000Z',
        } as any);

      const updated = await updateFinanceTransaction(userId, 'tx-pj-withdraw', {
        amount: 1400000,
        description: 'Retirada Ajustada',
      });

      expect(updated?.amount).toBe(1400000);
      // Deve atualizar a transação principal e a transação vinculada
      expect(db.update).toHaveBeenCalledTimes(2);

      vi.mocked(db.query.financeTransactions.findFirst).mockResolvedValueOnce({
        id: 'tx-pj-withdraw',
        userId,
        linkedTransactionId: 'tx-pf-income',
      } as any);

      const deleted = await deleteFinanceTransaction(userId, 'tx-pj-withdraw');
      expect(deleted).toBe(true);
      // Deve excluir a transação principal e a transação vinculada
      expect(db.delete).toHaveBeenCalledTimes(2);
    });
  });
});


