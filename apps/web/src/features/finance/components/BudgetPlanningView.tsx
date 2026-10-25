import { useState } from 'react';
import { Plus, Trash2, CalendarClock, PiggyBank, Target, Check } from 'lucide-react';
import { Card } from '../../../components/ui/Card';
import { Button } from '../../../components/ui/Button';
import { Modal } from '../../../components/ui/Modal';
import type { FinanceCategory, FinanceDebt, FinanceDebtType, FinanceRecurringBill, PaymentMethod } from '../types';
import { formatCentsToBRL, parseBRLInputToCents } from '../utils/currency';
import { BudgetDonutChart, BudgetVsActualBarChart } from './BudgetCharts';
import { DebtManagementSection } from './DebtManagementSection';

type BudgetPlanningViewProps = {
  categories: FinanceCategory[];
  budgetCaps: Record<string, number>;
  categoryExpenses: Record<string, number>;
  recurringBills: FinanceRecurringBill[];
  debts?: FinanceDebt[];
  amortizationSchedule?: Array<{
    monthYear: string;
    label: string;
    installmentsTotal: number;
    remainingBalance: number;
    activeDebtsCount: number;
  }>;
  selectedMonthYear?: string;
  familyMembers?: Array<{ id: string; name: string }>;
  plannedIncome: number;
  totalBudgetCaps: number;
  plannedSavings: number;
  onUpdateCap: (categoryId: string, capInCents: number) => void;
  onUpdateIncome: (incomeInCents: number) => void;
  onAddRecurringBill: (
    title: string,
    categoryId: string,
    amountInCents: number,
    dueDay: number,
  ) => void;
  onDeleteRecurringBill: (billId: string) => void;
  onToggleSkipRecurringBill?: (billId: string) => void;
  onAddDebt?: (data: {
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
  }) => void;
  onDeleteDebt?: (debtId: string) => void;
  onPayInstallment?: (
    debtId: string,
    actualAmountInCents?: number,
    author?: string,
    paymentMethod?: PaymentMethod,
    paidAt?: string,
  ) => void;
  onUpdateDebtPaymentDate?: (
    debtId: string,
    transactionId: string,
    paidAt: string,
  ) => void;
};

export function BudgetPlanningView({
  categories,
  budgetCaps,
  categoryExpenses,
  recurringBills,
  debts = [],
  amortizationSchedule = [],
  selectedMonthYear = '2026-10',
  familyMembers = [],
  plannedIncome,
  totalBudgetCaps,
  plannedSavings,
  onUpdateCap,
  onUpdateIncome,
  onAddRecurringBill,
  onDeleteRecurringBill,
  onToggleSkipRecurringBill,
  onAddDebt,
  onDeleteDebt,
  onPayInstallment,
  onUpdateDebtPaymentDate,
}: BudgetPlanningViewProps) {
  const [isEditingIncome, setIsEditingIncome] = useState(false);
  const [incomeInput, setIncomeInput] = useState((plannedIncome / 100).toFixed(2));

  // Modal de adicionar conta fixa em categoria específica
  const [activeCategoryForBill, setActiveCategoryForBill] = useState<FinanceCategory | null>(null);
  const [billTitle, setBillTitle] = useState('');
  const [billAmount, setBillAmount] = useState('');
  const [billDueDay, setBillDueDay] = useState('10');

  // Total de contas fixas cadastradas no mês + parcelas projetadas de dívidas
  const projectedDebtsInMonth = debts.filter((d) => d.isProjectedInMonth);
  const totalProjectedDebtsInCents = projectedDebtsInMonth.reduce(
    (sum, d) => sum + d.installmentAmount,
    0,
  );
  const activeRecurringBills = recurringBills.filter((b) => !b.skippedThisMonth);
  const totalRecurringBillsInCents =
    activeRecurringBills.reduce((sum, b) => sum + b.expectedAmount, 0) + totalProjectedDebtsInCents;

  function handleSaveIncome(e: React.FormEvent) {
    e.preventDefault();
    const newIncome = parseBRLInputToCents(incomeInput);
    if (newIncome > 0) {
      onUpdateIncome(newIncome);
    }
    setIsEditingIncome(false);
  }

  function handleOpenAddBill(cat: FinanceCategory) {
    setActiveCategoryForBill(cat);
    setBillTitle('');
    setBillAmount('');
    setBillDueDay('10');
  }

  function handleSaveBill(e: React.FormEvent) {
    e.preventDefault();
    if (!activeCategoryForBill || !billTitle.trim()) return;

    const amountInCents = parseBRLInputToCents(billAmount);
    const day = parseInt(billDueDay, 10) || 1;

    onAddRecurringBill(billTitle.trim(), activeCategoryForBill.id, amountInCents, day);
    setActiveCategoryForBill(null);
  }

  return (
    <div className="space-y-6">
      {/* KPIs de Planejamento da Família */}
      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        {/* Renda Total Prevista */}
        <Card className="flex flex-col justify-between border-indigo-200 bg-indigo-50/40 p-4 dark:border-indigo-900/40 dark:bg-indigo-950/20">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold uppercase tracking-wider text-indigo-900 dark:text-indigo-200">
              Renda Familiar Prevista
            </span>
            <button
              type="button"
              onClick={() => {
                setIncomeInput((plannedIncome / 100).toFixed(2));
                setIsEditingIncome(true);
              }}
              className="text-[11px] font-semibold text-indigo-600 hover:underline dark:text-indigo-400"
            >
              Editar
            </button>
          </div>
          <div className="mt-2">
            <p className="text-xl font-bold tracking-tight text-indigo-950 dark:text-indigo-100 sm:text-2xl">
              {formatCentsToBRL(plannedIncome)}
            </p>
            <span className="text-[11px] text-indigo-700 dark:text-indigo-300">
              Salários e receitas fixas
            </span>
          </div>
        </Card>

        {/* Tetos Totais Alocados */}
        <Card className="flex flex-col justify-between border-slate-200 bg-white p-4 dark:border-slate-800 dark:bg-slate-900">
          <div className="flex items-center justify-between">
            <span className="text-xs font-medium uppercase tracking-wider text-slate-500 dark:text-slate-400">
              Orçamento Comprometido
            </span>
            <Target className="h-4 w-4 text-indigo-500" />
          </div>
          <div className="mt-2">
            <p className="text-xl font-bold tracking-tight text-slate-900 dark:text-slate-100 sm:text-2xl">
              {formatCentsToBRL(totalBudgetCaps)}
            </p>
            <span className="text-[11px] text-slate-500 dark:text-slate-400">
              {plannedIncome > 0
                ? `${Math.round((totalBudgetCaps / plannedIncome) * 100)}% da renda prevista`
                : 'Soma dos tetos'}
            </span>
          </div>
        </Card>

        {/* Contas Fixas Totais */}
        <Card className="flex flex-col justify-between border-slate-200 bg-white p-4 dark:border-slate-800 dark:bg-slate-900">
          <div className="flex items-center justify-between">
            <span className="text-xs font-medium uppercase tracking-wider text-slate-500 dark:text-slate-400">
              Contas Fixas Mês
            </span>
            <CalendarClock className="h-4 w-4 text-amber-500" />
          </div>
          <div className="mt-2">
            <p className="text-xl font-bold tracking-tight text-slate-900 dark:text-slate-100 sm:text-2xl">
              {formatCentsToBRL(totalRecurringBillsInCents)}
            </p>
            <span className="text-[11px] text-amber-600 dark:text-amber-400">
              {activeRecurringBills.length} de {recurringBills.length} ativas
            </span>
          </div>
        </Card>

        {/* Reserva / Poupança Planejada */}
        <Card className="flex flex-col justify-between border-slate-200 bg-white p-4 dark:border-slate-800 dark:bg-slate-900">
          <div className="flex items-center justify-between">
            <span className="text-xs font-medium uppercase tracking-wider text-slate-500 dark:text-slate-400">
              Reserva / Poupança
            </span>
            <PiggyBank className="h-4 w-4 text-emerald-500" />
          </div>
          <div className="mt-2">
            <p
              className={`text-xl font-bold tracking-tight sm:text-2xl ${
                plannedSavings >= 0
                  ? 'text-emerald-600 dark:text-emerald-400'
                  : 'text-rose-600 dark:text-rose-400'
              }`}
            >
              {formatCentsToBRL(plannedSavings)}
            </p>
            <span className="text-[11px] text-slate-400 dark:text-slate-500">
              {plannedSavings >= 0 ? 'Meta de sobra mensal' : 'Orçamento estourado na previsão!'}
            </span>
          </div>
        </Card>
      </div>

      {/* Gráficos Visuais de Planejamento */}
      <div className="grid grid-cols-1 gap-5 lg:grid-cols-2">
        {/* Gráfico 1: Tamanho de cada Categoria no Orçamento (Donut) */}
        <Card className="border-slate-200 bg-white p-4 dark:border-slate-800 dark:bg-slate-900">
          <div className="mb-2">
            <h3 className="text-sm font-semibold text-slate-900 dark:text-slate-100">
              Divisão do Orçamento (Fatia por Categoria)
            </h3>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              Entenda quanto cada categoria consome do teto familiar
            </p>
          </div>
          <BudgetDonutChart categories={categories} budgetCaps={budgetCaps} />
        </Card>

        {/* Gráfico 2: Comparativo Orçado vs Gasto Real (Bar Chart) */}
        <Card className="border-slate-200 bg-white p-4 dark:border-slate-800 dark:bg-slate-900">
          <div className="mb-2">
            <h3 className="text-sm font-semibold text-slate-900 dark:text-slate-100">
              Comparativo: Planejado vs. Gasto Real
            </h3>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              Acompanhe onde os gastos estão dentro ou fora da meta
            </p>
          </div>
          <BudgetVsActualBarChart
            categories={categories}
            budgetCaps={budgetCaps}
            categoryExpenses={categoryExpenses}
          />
        </Card>
      </div>

      {/* Categorias & Contas Fixas Planejadas */}
      <div>
        <div className="mb-3 flex items-center justify-between">
          <div>
            <h2 className="text-base font-bold text-slate-900 dark:text-slate-100">
              Categorias & Contas Fixas Planejadas
            </h2>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              Ajuste os tetos e cadastre as contas fixas recorrentes de cada categoria
            </p>
          </div>
        </div>

        <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
          {categories.map((cat) => {
            const cap = budgetCaps[cat.id] || 0;
            const spent = categoryExpenses[cat.id] || 0;
            const bills = recurringBills.filter((b) => b.categoryId === cat.id);
            const activeBills = bills.filter((b) => !b.skippedThisMonth);
            const catDebts = debts.filter((d) => d.categoryId === cat.id && d.isProjectedInMonth);
            const totalBillsInCents = activeBills.reduce((sum, b) => sum + b.expectedAmount, 0);
            const totalDebtsInCents = catDebts.reduce((sum, d) => sum + d.installmentAmount, 0);
            const totalFixedAndDebtsInCents = totalBillsInCents + totalDebtsInCents;
            const variableMargin = cap - totalFixedAndDebtsInCents;
            const percentage = cap > 0 ? Math.round((spent / cap) * 100) : 0;

            return (
              <Card
                key={cat.id}
                className="flex flex-col justify-between border-slate-200 bg-white p-4 dark:border-slate-800 dark:bg-slate-900"
              >
                <div>
                  {/* Cabeçalho da Categoria */}
                  <div className="flex items-center justify-between border-b border-slate-100 pb-3 dark:border-slate-800">
                    <div>
                      <h4 className="text-sm font-bold text-slate-900 dark:text-slate-100">
                        {cat.name}
                      </h4>
                      <span className="text-[11px] text-slate-400">
                        Gasto atual: {formatCentsToBRL(spent)} ({percentage}%)
                      </span>
                    </div>

                    {/* Input rápido de Teto */}
                    <div className="text-right">
                      <span className="block text-[10px] uppercase tracking-wider text-slate-400 font-medium">
                        Teto Orçado
                      </span>
                      <div className="flex items-center gap-1">
                        <span className="text-xs font-semibold text-slate-500">R$</span>
                        <input
                          key={`${cat.id}-${cap}`}
                          type="number"
                          step="50"
                          defaultValue={cap > 0 ? cap / 100 : ''}
                          placeholder="0"
                          onBlur={(e) => {
                            const val = parseFloat(e.target.value) || 0;
                            onUpdateCap(cat.id, Math.round(val * 100));
                          }}
                          className="w-20 rounded border border-slate-200 bg-slate-50 px-2 py-1 text-right text-xs font-bold text-slate-900 focus:outline-none dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100"
                        />
                      </div>
                    </div>
                  </div>

                  {/* Barra de Progresso da Categoria */}
                  <div className="mt-2.5 h-1.5 w-full overflow-hidden rounded-full bg-slate-100 dark:bg-slate-800">
                    <div
                      className={`h-full rounded-full transition-all duration-300 ${
                        percentage >= 100
                          ? 'bg-rose-500'
                          : percentage >= 70
                            ? 'bg-amber-500'
                            : 'bg-emerald-500'
                      }`}
                      style={{ width: `${Math.min(percentage, 100)}%` }}
                    />
                  </div>

                  {/* Lista de Contas Fixas associadas */}
                  <div className="mt-3.5 space-y-2">
                    <div className="flex items-center justify-between">
                      <span className="text-xs font-semibold text-slate-700 dark:text-slate-300">
                        Contas Fixas ({bills.length})
                      </span>
                      <button
                        type="button"
                        onClick={() => handleOpenAddBill(cat)}
                        className="inline-flex items-center gap-1 text-[11px] font-semibold text-indigo-600 hover:underline dark:text-indigo-400"
                      >
                        <Plus className="h-3 w-3" />
                        + Conta Fixa
                      </button>
                    </div>

                    {bills.length === 0 ? (
                      <p className="rounded-lg border border-dashed border-slate-200 p-2.5 text-center text-[11px] text-slate-400 dark:border-slate-800">
                        Nenhuma conta fixa planejada nesta categoria.
                      </p>
                    ) : (
                      <div className="space-y-1.5">
                        {bills.map((bill) => {
                          const isSkipped = !!bill.skippedThisMonth;
                          return (
                            <div
                              key={bill.id}
                              className={`flex items-center justify-between rounded-lg px-2.5 py-1.5 text-xs transition ${
                                isSkipped
                                  ? 'bg-slate-50 dark:bg-slate-800/60 opacity-75'
                                  : 'border border-indigo-200/70 bg-indigo-50/60 dark:border-indigo-900/50 dark:bg-indigo-950/30'
                              }`}
                            >
                              <div className="flex items-center gap-2 min-w-0">
                                <button
                                  type="button"
                                  onClick={() => onToggleSkipRecurringBill?.(bill.id)}
                                  className={`flex h-4 w-4 shrink-0 items-center justify-center rounded border transition ${
                                    !isSkipped
                                      ? 'border-indigo-600 bg-indigo-600 text-white dark:border-indigo-500 dark:bg-indigo-500'
                                      : 'border-slate-300 bg-white text-transparent hover:border-slate-400 dark:border-slate-600 dark:bg-slate-800'
                                  }`}
                                  title={isSkipped ? 'Marcar conta para este mês' : 'Desmarcar conta (Nada para este mês)'}
                                  aria-label={isSkipped ? `Incluir ${bill.title} neste mês` : `Pular ${bill.title} neste mês`}
                                >
                                  <Check className="h-3 w-3 stroke-[3]" />
                                </button>
                                <div className="truncate">
                                  <span
                                    className={`font-medium ${
                                      isSkipped
                                        ? 'text-slate-500 line-through dark:text-slate-400'
                                        : 'text-slate-800 dark:text-slate-200'
                                    }`}
                                  >
                                    {bill.title}
                                  </span>
                                  <span className="ml-2 text-[11px] text-slate-400">
                                    (vence dia {bill.dueDay})
                                  </span>
                                </div>
                              </div>
                              <div className="flex items-center gap-2 shrink-0">
                                <span
                                  className={`font-semibold ${
                                    isSkipped
                                      ? 'text-slate-400 dark:text-slate-500 line-through'
                                      : 'text-slate-900 dark:text-slate-100'
                                  }`}
                                >
                                  {formatCentsToBRL(bill.expectedAmount)}
                                </span>
                                <button
                                  type="button"
                                  onClick={() => onDeleteRecurringBill(bill.id)}
                                  className="text-slate-300 hover:text-rose-500 transition"
                                  title="Remover conta fixa"
                                >
                                  <Trash2 className="h-3 w-3" />
                                </button>
                              </div>
                            </div>
                          );
                        })}
                      </div>
                    )}
                  </div>

                  {/* Parcelas de Dívidas / Financiamentos vigentes no mês */}
                  {catDebts.length > 0 && (
                    <div className="mt-3.5 space-y-1.5 border-t border-slate-100 pt-2.5 dark:border-slate-800">
                      <span className="text-xs font-semibold text-slate-700 dark:text-slate-300">
                        Parcelas de Dívidas / Empréstimos ({catDebts.length})
                      </span>
                      <div className="space-y-1">
                        {catDebts.map((d) => (
                          <div
                            key={d.id}
                            className="flex items-center justify-between rounded-lg bg-indigo-50/50 px-2.5 py-1.5 text-xs dark:bg-indigo-950/20"
                          >
                            <div>
                              <span className="font-medium text-slate-800 dark:text-slate-200">
                                {d.title}
                              </span>
                              <span className="ml-1.5 text-[10px] text-indigo-600 dark:text-indigo-400">
                                (parc. {d.currentInstallmentInMonth}/{d.totalInstallments} • {d.creditor})
                              </span>
                            </div>
                            <span className="font-semibold text-slate-900 dark:text-slate-100">
                              {formatCentsToBRL(d.installmentAmount)}
                            </span>
                          </div>
                        ))}
                      </div>
                    </div>
                  )}
                </div>

                {/* Rodapé da Categoria com Divisão Fixos vs Margem Livre */}
                <div className="mt-4 border-t border-slate-100 pt-2.5 text-[11px] text-slate-500 dark:border-slate-800 dark:text-slate-400 flex flex-wrap justify-between gap-1">
                  <span>
                    Comprometido: <strong>{formatCentsToBRL(totalFixedAndDebtsInCents)}</strong>
                    {totalDebtsInCents > 0 && (
                      <span className="text-[10px] text-slate-400"> (Fixas: {formatCentsToBRL(totalBillsInCents)} + Dívidas: {formatCentsToBRL(totalDebtsInCents)})</span>
                    )}
                  </span>
                  <span className={variableMargin >= 0 ? 'text-slate-600 dark:text-slate-300' : 'text-rose-500 font-semibold'}>
                    Margem p/ variáveis: <strong>{formatCentsToBRL(variableMargin)}</strong>
                  </span>
                </div>
              </Card>
            );
          })}
        </div>
      </div>

      {/* Modal para Editar Renda Familiar Total */}
      {isEditingIncome && (
        <Modal
          open={isEditingIncome}
          onClose={() => setIsEditingIncome(false)}
          title="Editar Renda Familiar Prevista"
        >
          <form onSubmit={handleSaveIncome} className="space-y-4">
            <div>
              <label className="mb-1 block text-xs font-medium text-slate-700 dark:text-slate-300">
                Renda Mensal Total Prevista (R$)
              </label>
              <input
                type="text"
                required
                value={incomeInput}
                onChange={(e) => setIncomeInput(e.target.value)}
                className="w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-base font-bold text-slate-900 focus:outline-none dark:border-slate-800 dark:bg-slate-950 dark:text-slate-100"
                autoFocus
              />
            </div>
            <div className="flex justify-end gap-2 pt-2">
              <Button type="button" variant="secondary" onClick={() => setIsEditingIncome(false)}>
                Cancelar
              </Button>
              <Button type="submit">Salvar Renda</Button>
            </div>
          </form>
        </Modal>
      )}

      {/* Modal para Adicionar Conta Fixa dentro de Categoria Específica */}
      {activeCategoryForBill && (
        <Modal
          open={!!activeCategoryForBill}
          onClose={() => setActiveCategoryForBill(null)}
          title={`+ Conta Fixa em ${activeCategoryForBill.name}`}
        >
          <form onSubmit={handleSaveBill} className="space-y-4">
            <div>
              <label className="mb-1 block text-xs font-medium text-slate-700 dark:text-slate-300">
                Título da Conta Fixa*
              </label>
              <input
                type="text"
                required
                placeholder="Ex: Aluguel, Luz, Internet, Spotify, Ração"
                value={billTitle}
                onChange={(e) => setBillTitle(e.target.value)}
                className="w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs text-slate-900 focus:outline-none dark:border-slate-800 dark:bg-slate-950 dark:text-slate-100"
                autoFocus
              />
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="mb-1 block text-xs font-medium text-slate-700 dark:text-slate-300">
                  Valor Previsto (R$)*
                </label>
                <input
                  type="text"
                  required
                  placeholder="0,00"
                  value={billAmount}
                  onChange={(e) => setBillAmount(e.target.value)}
                  className="w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs font-bold text-slate-900 focus:outline-none dark:border-slate-800 dark:bg-slate-950 dark:text-slate-100"
                />
              </div>

              <div>
                <label className="mb-1 block text-xs font-medium text-slate-700 dark:text-slate-300">
                  Dia do Vencimento (1 a 31)*
                </label>
                <input
                  type="number"
                  min="1"
                  max="31"
                  required
                  value={billDueDay}
                  onChange={(e) => setBillDueDay(e.target.value)}
                  className="w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs text-slate-900 focus:outline-none dark:border-slate-800 dark:bg-slate-950 dark:text-slate-100"
                />
              </div>
            </div>

            <div className="flex justify-end gap-2 pt-2">
              <Button type="button" variant="secondary" onClick={() => setActiveCategoryForBill(null)}>
                Cancelar
              </Button>
              <Button type="submit">Cadastrar Conta Fixa</Button>
            </div>
          </form>
        </Modal>
      )}

      {/* Seção de Controle de Dívidas, Empréstimos e Parcelamentos Longos */}
      {onAddDebt && onDeleteDebt && onPayInstallment && (
        <div className="pt-6 border-t border-slate-200 dark:border-slate-800">
          <DebtManagementSection
            debts={debts}
            categories={categories}
            selectedMonthYear={selectedMonthYear}
            amortizationSchedule={amortizationSchedule}
            familyMembers={familyMembers.map((m) => ({ id: m.id, displayName: m.name }))}
            onAddDebt={onAddDebt}
            onDeleteDebt={onDeleteDebt}
            onPayInstallment={onPayInstallment}
            onUpdateDebtPaymentDate={onUpdateDebtPaymentDate}
          />
        </div>
      )}
    </div>
  );
}
