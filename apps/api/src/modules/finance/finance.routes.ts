import {
  createBusinessWithdrawalSchema,
  createFinanceCategorySchema,
  createFinanceDebtSchema,
  createFinanceRecurringBillSchema,
  createFinanceTransactionSchema,
  financeScopeSchema,
  importFinanceSpreadsheetSchema,
  payFinanceDebtInstallmentSchema,
  payFinanceRecurringBillSchema,
  toggleSkipFinanceRecurringBillSchema,
  updateFinanceBudgetSchema,
  updateFinanceCategorySchema,
  updateFinanceDebtPaymentDateSchema,
  updateFinanceDebtSchema,
  updateFinanceRecurringBillSchema,
  updateFinanceTransactionSchema,
} from '@health-tracker/shared';
import type { FastifyPluginAsync } from 'fastify';
import { z } from 'zod';
import { toJsonSchema } from '../../lib/swagger-schema.js';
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

const idParamsSchema = z.object({
  id: z.string().uuid(),
});

const debtPaymentParamsSchema = z.object({
  id: z.string().uuid(),
  transactionId: z.string().uuid(),
});

const monthYearParamsSchema = z.object({
  monthYear: z.string().regex(/^\d{4}-\d{2}$/, 'Formato deve ser YYYY-MM'),
});

const transactionQuerySchema = z.object({
  monthYear: z.string().regex(/^\d{4}-\d{2}$/).optional(),
  type: z.enum(['expense', 'income']).optional(),
  authorName: z.string().optional(),
  categoryId: z.string().uuid().optional(),
  subjectId: z.string().uuid().optional(),
  scope: financeScopeSchema.optional(),
});

const recurringBillsQuerySchema = z.object({
  monthYear: z.string().regex(/^\d{4}-\d{2}$/).optional(),
});

const summaryQuerySchema = z.object({
  scope: financeScopeSchema.optional(),
});

export const financeRoutes: FastifyPluginAsync = async (app) => {
  // ==========================================
  // CATEGORIAS
  // ==========================================

  const categoryQuerySchema = z.object({
    type: z.enum(['expense', 'income']).optional(),
    scope: financeScopeSchema.optional(),
  });

  app.get<{ Querystring: z.infer<typeof categoryQuerySchema> }>(
    '/api/finance/categories',
    {
      schema: {
        tags: ['finance'],
        summary: 'Listar categorias financeiras',
      },
    },
    async (request) => {
      const queryParsed = categoryQuerySchema.safeParse(request.query);
      return listFinanceCategories(
        request.userId,
        queryParsed.success ? queryParsed.data.type : undefined,
        queryParsed.success && queryParsed.data.scope ? queryParsed.data.scope : 'personal',
      );
    },
  );

  app.post(
    '/api/finance/categories',
    {
      schema: {
        tags: ['finance'],
        summary: 'Criar uma nova categoria financeira',
        body: toJsonSchema(createFinanceCategorySchema),
      },
    },
    async (request, reply) => {
      const parsed = createFinanceCategorySchema.safeParse(request.body);
      if (!parsed.success) {
        return reply.code(400).send({
          error: 'Invalid category data',
          details: parsed.error.flatten(),
        });
      }

      const created = await createFinanceCategory(request.userId, parsed.data);
      return reply.code(201).send(created);
    },
  );

  app.patch<{ Params: { id: string } }>(
    '/api/finance/categories/:id',
    {
      schema: {
        tags: ['finance'],
        summary: 'Atualizar categoria financeira',
        params: toJsonSchema(idParamsSchema),
        body: toJsonSchema(updateFinanceCategorySchema),
      },
    },
    async (request, reply) => {
      const paramParsed = idParamsSchema.safeParse(request.params);
      if (!paramParsed.success) {
        return reply.code(400).send({ error: 'Invalid id parameter' });
      }

      const bodyParsed = updateFinanceCategorySchema.safeParse(request.body);
      if (!bodyParsed.success) {
        return reply.code(400).send({
          error: 'Invalid category data',
          details: bodyParsed.error.flatten(),
        });
      }

      const updated = await updateFinanceCategory(
        request.userId,
        paramParsed.data.id,
        bodyParsed.data,
      );

      if (!updated) {
        return reply.code(404).send({ error: 'Category not found' });
      }

      return updated;
    },
  );

  app.delete<{ Params: { id: string } }>(
    '/api/finance/categories/:id',
    {
      schema: {
        tags: ['finance'],
        summary: 'Excluir categoria financeira',
        params: toJsonSchema(idParamsSchema),
      },
    },
    async (request, reply) => {
      const paramParsed = idParamsSchema.safeParse(request.params);
      if (!paramParsed.success) {
        return reply.code(400).send({ error: 'Invalid id parameter' });
      }

      const deleted = await deleteFinanceCategory(request.userId, paramParsed.data.id);
      if (!deleted) {
        return reply.code(404).send({ error: 'Category not found' });
      }

      return reply.code(204).send();
    },
  );

  // ==========================================
  // TRANSAÇÕES
  // ==========================================

  app.get<{ Querystring: z.infer<typeof transactionQuerySchema> }>(
    '/api/finance/transactions',
    {
      schema: {
        tags: ['finance'],
        summary: 'Listar transações financeiras com filtros',
      },
    },
    async (request) => {
      const queryParsed = transactionQuerySchema.safeParse(request.query);
      return listFinanceTransactions(
        request.userId,
        queryParsed.success ? queryParsed.data : undefined,
      );
    },
  );

  app.post(
    '/api/finance/transactions',
    {
      schema: {
        tags: ['finance'],
        summary: 'Criar nova transação financeira (despesa ou receita)',
        body: toJsonSchema(createFinanceTransactionSchema),
      },
    },
    async (request, reply) => {
      const parsed = createFinanceTransactionSchema.safeParse(request.body);
      if (!parsed.success) {
        return reply.code(400).send({
          error: 'Invalid transaction data',
          details: parsed.error.flatten(),
        });
      }

      const created = await createFinanceTransaction(request.userId, parsed.data);
      return reply.code(201).send(created);
    },
  );

  app.patch<{ Params: { id: string } }>(
    '/api/finance/transactions/:id',
    {
      schema: {
        tags: ['finance'],
        summary: 'Atualizar transação financeira',
        params: toJsonSchema(idParamsSchema),
        body: toJsonSchema(updateFinanceTransactionSchema),
      },
    },
    async (request, reply) => {
      const paramParsed = idParamsSchema.safeParse(request.params);
      if (!paramParsed.success) {
        return reply.code(400).send({ error: 'Invalid id parameter' });
      }

      const bodyParsed = updateFinanceTransactionSchema.safeParse(request.body);
      if (!bodyParsed.success) {
        return reply.code(400).send({
          error: 'Invalid transaction data',
          details: bodyParsed.error.flatten(),
        });
      }

      const updated = await updateFinanceTransaction(
        request.userId,
        paramParsed.data.id,
        bodyParsed.data,
      );

      if (!updated) {
        return reply.code(404).send({ error: 'Transaction not found' });
      }

      return updated;
    },
  );

  app.delete<{ Params: { id: string } }>(
    '/api/finance/transactions/:id',
    {
      schema: {
        tags: ['finance'],
        summary: 'Excluir transação financeira',
        params: toJsonSchema(idParamsSchema),
      },
    },
    async (request, reply) => {
      const paramParsed = idParamsSchema.safeParse(request.params);
      if (!paramParsed.success) {
        return reply.code(400).send({ error: 'Invalid id parameter' });
      }

      const deleted = await deleteFinanceTransaction(request.userId, paramParsed.data.id);
      if (!deleted) {
        return reply.code(404).send({ error: 'Transaction not found' });
      }

      return reply.code(204).send();
    },
  );

  // ==========================================
  // CONTAS FIXAS
  // ==========================================

  app.get<{ Querystring: z.infer<typeof recurringBillsQuerySchema> }>(
    '/api/finance/recurring-bills',
    {
      schema: {
        tags: ['finance'],
        summary: 'Listar contas fixas recorrentes do mês',
      },
    },
    async (request) => {
      const queryParsed = recurringBillsQuerySchema.safeParse(request.query);
      return listFinanceRecurringBills(
        request.userId,
        queryParsed.success ? queryParsed.data?.monthYear : undefined,
      );
    },
  );

  app.post(
    '/api/finance/recurring-bills',
    {
      schema: {
        tags: ['finance'],
        summary: 'Criar conta fixa recorrente',
        body: toJsonSchema(createFinanceRecurringBillSchema),
      },
    },
    async (request, reply) => {
      const parsed = createFinanceRecurringBillSchema.safeParse(request.body);
      if (!parsed.success) {
        return reply.code(400).send({
          error: 'Invalid recurring bill data',
          details: parsed.error.flatten(),
        });
      }

      const created = await createFinanceRecurringBill(request.userId, parsed.data);
      return reply.code(201).send(created);
    },
  );

  app.patch<{ Params: { id: string } }>(
    '/api/finance/recurring-bills/:id',
    {
      schema: {
        tags: ['finance'],
        summary: 'Atualizar conta fixa recorrente',
        params: toJsonSchema(idParamsSchema),
        body: toJsonSchema(updateFinanceRecurringBillSchema),
      },
    },
    async (request, reply) => {
      const paramParsed = idParamsSchema.safeParse(request.params);
      if (!paramParsed.success) {
        return reply.code(400).send({ error: 'Invalid id parameter' });
      }

      const bodyParsed = updateFinanceRecurringBillSchema.safeParse(request.body);
      if (!bodyParsed.success) {
        return reply.code(400).send({
          error: 'Invalid bill data',
          details: bodyParsed.error.flatten(),
        });
      }

      const updated = await updateFinanceRecurringBill(
        request.userId,
        paramParsed.data.id,
        bodyParsed.data,
      );

      if (!updated) {
        return reply.code(404).send({ error: 'Recurring bill not found' });
      }

      return updated;
    },
  );

  app.delete<{ Params: { id: string } }>(
    '/api/finance/recurring-bills/:id',
    {
      schema: {
        tags: ['finance'],
        summary: 'Excluir conta fixa recorrente',
        params: toJsonSchema(idParamsSchema),
      },
    },
    async (request, reply) => {
      const paramParsed = idParamsSchema.safeParse(request.params);
      if (!paramParsed.success) {
        return reply.code(400).send({ error: 'Invalid id parameter' });
      }

      const deleted = await deleteFinanceRecurringBill(request.userId, paramParsed.data.id);
      if (!deleted) {
        return reply.code(404).send({ error: 'Recurring bill not found' });
      }

      return reply.code(204).send();
    },
  );

  app.post<{ Params: { id: string } }>(
    '/api/finance/recurring-bills/:id/pay',
    {
      schema: {
        tags: ['finance'],
        summary: 'Marcar conta fixa como paga e gerar despesa correspondente',
        params: toJsonSchema(idParamsSchema),
        body: toJsonSchema(payFinanceRecurringBillSchema),
      },
    },
    async (request, reply) => {
      const paramParsed = idParamsSchema.safeParse(request.params);
      if (!paramParsed.success) {
        return reply.code(400).send({ error: 'Invalid id parameter' });
      }

      const bodyParsed = payFinanceRecurringBillSchema.safeParse(request.body);
      if (!bodyParsed.success) {
        return reply.code(400).send({
          error: 'Invalid payment data',
          details: bodyParsed.error.flatten(),
        });
      }

      const result = await payFinanceRecurringBill(
        request.userId,
        paramParsed.data.id,
        bodyParsed.data,
      );

      if (!result) {
        return reply.code(404).send({ error: 'Recurring bill not found' });
      }

      return reply.code(200).send(result);
    },
  );

  app.post<{ Params: { id: string } }>(
    '/api/finance/recurring-bills/:id/toggle-skip',
    {
      schema: {
        tags: ['finance'],
        summary: 'Alternar status de pular conta fixa no mês (Nada para esse mês)',
        params: toJsonSchema(idParamsSchema),
        body: toJsonSchema(toggleSkipFinanceRecurringBillSchema),
      },
    },
    async (request, reply) => {
      const paramParsed = idParamsSchema.safeParse(request.params);
      if (!paramParsed.success) {
        return reply.code(400).send({ error: 'Invalid id parameter' });
      }

      const bodyParsed = toggleSkipFinanceRecurringBillSchema.safeParse(request.body);
      if (!bodyParsed.success) {
        return reply.code(400).send({
          error: 'Invalid skip data',
          details: bodyParsed.error.flatten(),
        });
      }

      try {
        const result = await toggleSkipFinanceRecurringBill(
          request.userId,
          paramParsed.data.id,
          bodyParsed.data.monthYear,
          bodyParsed.data.skipped,
        );
        return reply.code(200).send(result);
      } catch (err: any) {
        if (err.message === 'Conta fixa não encontrada') {
          return reply.code(404).send({ error: err.message });
        }
        throw err;
      }
    },
  );

  // ==========================================
  // DÍVIDAS, EMPRÉSTIMOS E PARCELAMENTOS (Issue #129)
  // ==========================================

  app.get<{ Querystring: z.infer<typeof recurringBillsQuerySchema> }>(
    '/api/finance/debts',
    {
      schema: {
        tags: ['finance'],
        summary: 'Listar dívidas, empréstimos e parcelamentos longos',
      },
    },
    async (request) => {
      const queryParsed = recurringBillsQuerySchema.safeParse(request.query);
      return listFinanceDebts(
        request.userId,
        queryParsed.success ? queryParsed.data?.monthYear : undefined,
      );
    },
  );

  app.post(
    '/api/finance/debts',
    {
      schema: {
        tags: ['finance'],
        summary: 'Cadastrar nova dívida, financiamento ou parcelamento',
        body: toJsonSchema(createFinanceDebtSchema),
      },
    },
    async (request, reply) => {
      const parsed = createFinanceDebtSchema.safeParse(request.body);
      if (!parsed.success) {
        return reply.code(400).send({
          error: 'Invalid debt data',
          details: parsed.error.flatten(),
        });
      }

      const created = await createFinanceDebt(request.userId, parsed.data);
      return reply.code(201).send(created);
    },
  );

  app.patch<{ Params: { id: string } }>(
    '/api/finance/debts/:id',
    {
      schema: {
        tags: ['finance'],
        summary: 'Atualizar dívida ou parcelamento',
        params: toJsonSchema(idParamsSchema),
        body: toJsonSchema(updateFinanceDebtSchema),
      },
    },
    async (request, reply) => {
      const paramParsed = idParamsSchema.safeParse(request.params);
      if (!paramParsed.success) {
        return reply.code(400).send({ error: 'Invalid id parameter' });
      }

      const bodyParsed = updateFinanceDebtSchema.safeParse(request.body);
      if (!bodyParsed.success) {
        return reply.code(400).send({
          error: 'Invalid debt data',
          details: bodyParsed.error.flatten(),
        });
      }

      const updated = await updateFinanceDebt(
        request.userId,
        paramParsed.data.id,
        bodyParsed.data,
      );

      if (!updated) {
        return reply.code(404).send({ error: 'Debt not found' });
      }

      return updated;
    },
  );

  app.delete<{ Params: { id: string } }>(
    '/api/finance/debts/:id',
    {
      schema: {
        tags: ['finance'],
        summary: 'Excluir dívida ou parcelamento',
        params: toJsonSchema(idParamsSchema),
      },
    },
    async (request, reply) => {
      const paramParsed = idParamsSchema.safeParse(request.params);
      if (!paramParsed.success) {
        return reply.code(400).send({ error: 'Invalid id parameter' });
      }

      const deleted = await deleteFinanceDebt(request.userId, paramParsed.data.id);
      if (!deleted) {
        return reply.code(404).send({ error: 'Debt not found' });
      }

      return reply.code(204).send();
    },
  );

  app.post<{ Params: { id: string } }>(
    '/api/finance/debts/:id/pay',
    {
      schema: {
        tags: ['finance'],
        summary: 'Quitar parcela da dívida no mês e gerar despesa correspondente',
        params: toJsonSchema(idParamsSchema),
        body: toJsonSchema(payFinanceDebtInstallmentSchema),
      },
    },
    async (request, reply) => {
      const paramParsed = idParamsSchema.safeParse(request.params);
      if (!paramParsed.success) {
        return reply.code(400).send({ error: 'Invalid id parameter' });
      }

      const bodyParsed = payFinanceDebtInstallmentSchema.safeParse(request.body);
      if (!bodyParsed.success) {
        return reply.code(400).send({
          error: 'Invalid payment data',
          details: bodyParsed.error.flatten(),
        });
      }

      const result = await payFinanceDebtInstallment(
        request.userId,
        paramParsed.data.id,
        bodyParsed.data,
      );

      if (!result) {
        return reply.code(404).send({ error: 'Debt not found' });
      }

      return reply.code(200).send(result);
    },
  );

  app.patch<{ Params: { id: string; transactionId: string } }>(
    '/api/finance/debts/:id/payments/:transactionId',
    {
      schema: {
        tags: ['finance'],
        summary: 'Editar data de pagamento de uma parcela ou amortização já quitada',
        params: toJsonSchema(debtPaymentParamsSchema),
        body: toJsonSchema(updateFinanceDebtPaymentDateSchema),
      },
    },
    async (request, reply) => {
      const paramParsed = debtPaymentParamsSchema.safeParse(request.params);
      if (!paramParsed.success) {
        return reply.code(400).send({ error: 'Invalid debt or transaction id parameter' });
      }

      const bodyParsed = updateFinanceDebtPaymentDateSchema.safeParse(request.body);
      if (!bodyParsed.success) {
        return reply.code(400).send({
          error: 'Invalid payment date data',
          details: bodyParsed.error.flatten(),
        });
      }

      const updated = await updateFinanceDebtPaymentDate(
        request.userId,
        paramParsed.data.id,
        paramParsed.data.transactionId,
        bodyParsed.data,
      );

      if (!updated) {
        return reply.code(404).send({ error: 'Debt payment not found' });
      }

      return reply.code(200).send(updated);
    },
  );

  // ==========================================
  // PLANEJAMENTO ORÇAMENTÁRIO (BUDGET)
  // ==========================================

  app.get<{ Params: { monthYear: string } }>(
    '/api/finance/budgets/:monthYear',
    {
      schema: {
        tags: ['finance'],
        summary: 'Obter orçamento do mês',
        params: toJsonSchema(monthYearParamsSchema),
      },
    },
    async (request, reply) => {
      const paramParsed = monthYearParamsSchema.safeParse(request.params);
      if (!paramParsed.success) {
        return reply.code(400).send({ error: 'Invalid monthYear parameter (expected YYYY-MM)' });
      }

      return getFinanceBudget(request.userId, paramParsed.data.monthYear);
    },
  );

  app.put<{ Params: { monthYear: string } }>(
    '/api/finance/budgets/:monthYear',
    {
      schema: {
        tags: ['finance'],
        summary: 'Salvar ou atualizar planejamento orçamentário do mês',
        params: toJsonSchema(monthYearParamsSchema),
        body: toJsonSchema(updateFinanceBudgetSchema),
      },
    },
    async (request, reply) => {
      const paramParsed = monthYearParamsSchema.safeParse(request.params);
      if (!paramParsed.success) {
        return reply.code(400).send({ error: 'Invalid monthYear parameter (expected YYYY-MM)' });
      }

      const bodyParsed = updateFinanceBudgetSchema.safeParse(request.body);
      if (!bodyParsed.success) {
        return reply.code(400).send({
          error: 'Invalid budget data',
          details: bodyParsed.error.flatten(),
        });
      }

      const saved = await saveFinanceBudget(
        request.userId,
        paramParsed.data.monthYear,
        bodyParsed.data,
      );

      return reply.code(200).send(saved);
    },
  );

  // ==========================================
  // RETIRADA PJ -> PF (TRANSAÇÃO VINCULADA)
  // ==========================================

  app.post(
    '/api/finance/business/withdrawals',
    {
      schema: {
        tags: ['finance'],
        summary: 'Registrar retirada da PJ para a PF (cria saída na PJ e receita na PF vinculadas)',
        body: toJsonSchema(createBusinessWithdrawalSchema),
      },
    },
    async (request, reply) => {
      const parsed = createBusinessWithdrawalSchema.safeParse(request.body);
      if (!parsed.success) {
        return reply.code(400).send({
          error: 'Invalid withdrawal data',
          details: parsed.error.flatten(),
        });
      }

      const result = await createBusinessWithdrawal(request.userId, parsed.data);
      return reply.code(201).send(result);
    },
  );

  // ==========================================
  // RESUMO CONSOLIDADO
  // ==========================================

  app.get<{
    Params: { monthYear: string };
    Querystring: z.infer<typeof summaryQuerySchema>;
  }>(
    '/api/finance/summary/:monthYear',
    {
      schema: {
        tags: ['finance'],
        summary: 'Obter resumo consolidado financeiro do mês',
        params: toJsonSchema(monthYearParamsSchema),
      },
    },
    async (request, reply) => {
      const paramParsed = monthYearParamsSchema.safeParse(request.params);
      if (!paramParsed.success) {
        return reply.code(400).send({ error: 'Invalid monthYear parameter (expected YYYY-MM)' });
      }

      const queryParsed = summaryQuerySchema.safeParse(request.query);
      const scope =
        queryParsed.success && queryParsed.data.scope ? queryParsed.data.scope : 'personal';

      return getFinanceSummary(request.userId, paramParsed.data.monthYear, scope);
    },
  );

  // ==========================================
  // PLANILHA MENSAL (EXPORTAÇÃO E IMPORTAÇÃO)
  // ==========================================

  app.get<{ Querystring: { monthYear?: string } }>(
    '/api/finance/spreadsheet/export',
    {
      schema: {
        tags: ['finance'],
        summary: 'Exportar transações agrupadas por aba mensal (YYYY-MM)',
      },
    },
    async (request) => {
      const monthYear =
        typeof request.query?.monthYear === 'string' && /^\d{4}-\d{2}$/.test(request.query.monthYear)
          ? request.query.monthYear
          : '2026-10';
      return exportFinanceSpreadsheet(request.userId, monthYear);
    },
  );

  app.post(
    '/api/finance/spreadsheet/import',
    {
      schema: {
        tags: ['finance'],
        summary: 'Importar planilha mensal substituindo transações por mês e auto-criando categorias',
        body: toJsonSchema(importFinanceSpreadsheetSchema),
      },
    },
    async (request, reply) => {
      const parsed = importFinanceSpreadsheetSchema.safeParse(request.body);
      if (!parsed.success) {
        return reply.code(400).send({
          error: 'Invalid spreadsheet payload',
          details: parsed.error.flatten(),
        });
      }

      const result = await importFinanceSpreadsheet(request.userId, parsed.data);
      return reply.code(200).send(result);
    },
  );
};

