import { useRef, useState } from 'react';
import {
  ChevronLeft,
  ChevronRight,
  Download,
  LayoutDashboard,
  Plus,
  RotateCcw,
  Tag,
  Target,
  Upload,
} from 'lucide-react';
import { Button } from '../components/ui/Button';
import { useFinance } from '../features/finance/hooks/useFinance';
import {
  downloadFinanceSpreadsheet,
  formatMonthYearLabel,
  parseSpreadsheetWorkbookBuffer,
  shiftMonthYear,
} from '../features/finance/utils/spreadsheet';
import { FinanceSummaryCards } from '../features/finance/components/FinanceSummaryCards';
import { BudgetProgressList } from '../features/finance/components/BudgetProgressList';
import { RecurringBillsList } from '../features/finance/components/RecurringBillsList';
import { TransactionHistory } from '../features/finance/components/TransactionHistory';
import { QuickTransactionModal } from '../features/finance/components/QuickTransactionModal';
import { CategoryManagementModal } from '../features/finance/components/CategoryManagementModal';
import { BudgetPlanningView } from '../features/finance/components/BudgetPlanningView';
import { useFamily } from '../features/family/hooks/useFamily';

export function FinancePage() {
  const [selectedMonthYear, setSelectedMonthYear] = useState<string>('2026-10');
  const [spreadsheetFeedback, setSpreadsheetFeedback] = useState<{
    type: 'success' | 'error';
    message: string;
  } | null>(null);
  const [isSpreadsheetBusy, setIsSpreadsheetBusy] = useState(false);
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  const { data: familyData } = useFamily();
  const familyMembers = familyData?.members || [];
  const familyDependents = familyData?.dependents || [];
  const {
    categories,
    expenseCategories,
    transactions,
    recurringBills,
    debts,
    amortizationSchedule,
    budgetCaps,
    plannedIncome,
    totalBudgetCaps,
    plannedSavings,
    totalIncome,
    totalExpenses,
    balance,
    pendingBillsCount,
    pendingBillsAmount,
    categoryExpenses,
    addTransaction,
    deleteTransaction,
    addCategory,
    updateBudgetCap,
    setPlannedIncome,
    addRecurringBill,
    deleteRecurringBill,
    toggleSkipRecurringBill,
    payRecurringBill,
    addDebt,
    deleteDebt,
    payDebtInstallment,
    updateDebtPaymentDate,
    resetToDefaults,
    exportSpreadsheet,
    importSpreadsheet,
  } = useFinance(selectedMonthYear);

  const [activeTab, setActiveTab] = useState<'dashboard' | 'planejamento'>('dashboard');
  const [isQuickLogOpen, setIsQuickLogOpen] = useState(false);
  const [isCategoryModalOpen, setIsCategoryModalOpen] = useState(false);

  async function handleExportSpreadsheet() {
    try {
      setIsSpreadsheetBusy(true);
      setSpreadsheetFeedback(null);
      const data = await exportSpreadsheet();
      downloadFinanceSpreadsheet(data, 'financeiro-health-tracker.xlsx');
      setSpreadsheetFeedback({
        type: 'success',
        message: `Planilha exportada com ${data.sheets.length} aba(s) mensal(is).`,
      });
    } catch (err: any) {
      setSpreadsheetFeedback({
        type: 'error',
        message: err?.message || 'Erro ao exportar planilha financeira.',
      });
    } finally {
      setIsSpreadsheetBusy(false);
    }
  }

  async function handleImportSpreadsheetFile(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;

    try {
      setIsSpreadsheetBusy(true);
      setSpreadsheetFeedback(null);
      const buffer = await file.arrayBuffer();
      const parsed = parseSpreadsheetWorkbookBuffer(buffer, selectedMonthYear);
      const result = await importSpreadsheet(parsed);

      if (
        result.importedMonths.length > 0 &&
        !result.importedMonths.includes(selectedMonthYear)
      ) {
        setSelectedMonthYear(result.importedMonths[result.importedMonths.length - 1]);
      }

      const newCatText =
        result.createdCategories > 0
          ? `, ${result.createdCategories} nova(s) categoria(s) criada(s)`
          : '';
      const budgetText =
        (result.updatedBudgets ?? 0) > 0
          ? `, orçamento planejado sincronizado`
          : '';
      setSpreadsheetFeedback({
        type: 'success',
        message: `Importação concluída: ${result.importedMonths.length} mês(es) atualizado(s) (${result.totalTransactions} transações${budgetText}${newCatText}).`,
      });
    } catch (err: any) {
      setSpreadsheetFeedback({
        type: 'error',
        message: err?.message || 'Não foi possível ler ou importar a planilha (.xlsx).',
      });
    } finally {
      setIsSpreadsheetBusy(false);
    }
  }

  return (
    <div className="space-y-5 pb-12">
      {/* Top Header */}
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <div className="flex flex-wrap items-center gap-2">
            <div className="inline-flex items-center gap-1 rounded-full bg-indigo-50 px-1.5 py-0.5 text-xs font-semibold text-indigo-700 dark:bg-indigo-950/60 dark:text-indigo-300">
              <button
                type="button"
                onClick={() => setSelectedMonthYear((prev) => shiftMonthYear(prev, -1))}
                aria-label="Mês anterior"
                title="Mês anterior"
                className="rounded-full p-0.5 transition hover:bg-indigo-100 dark:hover:bg-indigo-900/60"
              >
                <ChevronLeft className="h-3.5 w-3.5" />
              </button>
              <span className="px-1.5" data-testid="finance-selected-month">
                {formatMonthYearLabel(selectedMonthYear)}
              </span>
              <button
                type="button"
                onClick={() => setSelectedMonthYear((prev) => shiftMonthYear(prev, 1))}
                aria-label="Próximo mês"
                title="Próximo mês"
                className="rounded-full p-0.5 transition hover:bg-indigo-100 dark:hover:bg-indigo-900/60"
              >
                <ChevronRight className="h-3.5 w-3.5" />
              </button>
            </div>
            <span className="text-xs font-medium text-slate-500 dark:text-slate-400">
              Visão Familiar Compartilhada
            </span>
          </div>
          <h1 className="mt-1 text-2xl font-bold tracking-tight text-slate-900 dark:text-slate-100">
            Gestão Financeira
          </h1>
          <p className="text-xs text-slate-500 dark:text-slate-400">
            Controle de despesas, receitas, contas fixas e metas por categoria
          </p>
        </div>

        {/* Ações no Header */}
        <div className="flex flex-wrap items-center gap-2">
          <input
            ref={fileInputRef}
            type="file"
            accept=".xlsx,.xls"
            onChange={handleImportSpreadsheetFile}
            className="hidden"
            data-testid="finance-spreadsheet-input"
          />

          <Button
            type="button"
            variant="secondary"
            onClick={resetToDefaults}
            className="h-9 px-2.5 text-xs text-slate-500"
            title="Restaurar dados de exemplo"
          >
            <RotateCcw className="h-3.5 w-3.5" />
            <span className="hidden sm:inline">Resetar</span>
          </Button>

          <Button
            type="button"
            variant="secondary"
            disabled={isSpreadsheetBusy}
            onClick={handleExportSpreadsheet}
            className="h-9 px-3 text-xs"
            title="Exportar transações para planilha .xlsx com uma aba por mês"
          >
            <Download className="h-3.5 w-3.5" />
            <span>Exportar (.xlsx)</span>
          </Button>

          <Button
            type="button"
            variant="secondary"
            disabled={isSpreadsheetBusy}
            onClick={() => fileInputRef.current?.click()}
            className="h-9 px-3 text-xs"
            title="Importar planilha .xlsx para atualizar os meses"
          >
            <Upload className="h-3.5 w-3.5" />
            <span>Importar (.xlsx)</span>
          </Button>

          <Button
            type="button"
            variant="secondary"
            onClick={() => setIsCategoryModalOpen(true)}
            className="h-9 px-3 text-xs"
          >
            <Tag className="h-3.5 w-3.5" />
            <span>Categorias</span>
          </Button>

          <Button
            type="button"
            onClick={() => setIsQuickLogOpen(true)}
            className="h-9 px-3.5 text-xs font-semibold shadow-sm"
          >
            <Plus className="h-4 w-4" />
            <span>Lançar</span>
          </Button>
        </div>
      </div>

      {spreadsheetFeedback && (
        <div
          role="status"
          className={`flex items-center justify-between rounded-xl border px-4 py-2.5 text-xs font-medium ${
            spreadsheetFeedback.type === 'success'
              ? 'border-emerald-200 bg-emerald-50 text-emerald-800 dark:border-emerald-900/50 dark:bg-emerald-950/40 dark:text-emerald-300'
              : 'border-rose-200 bg-rose-50 text-rose-800 dark:border-rose-900/50 dark:bg-rose-950/40 dark:text-rose-300'
          }`}
        >
          <span>{spreadsheetFeedback.message}</span>
          <button
            type="button"
            onClick={() => setSpreadsheetFeedback(null)}
            className="ml-3 text-xs opacity-70 hover:opacity-100"
            aria-label="Fechar aviso"
          >
            ✕
          </button>
        </div>
      )}

      {/* Abas Principais de Navegação */}
      <div className="flex border-b border-slate-200 dark:border-slate-800 gap-2">
        <button
          type="button"
          onClick={() => setActiveTab('dashboard')}
          className={`flex items-center gap-2 border-b-2 px-4 py-2.5 text-sm font-semibold transition ${
            activeTab === 'dashboard'
              ? 'border-indigo-600 text-indigo-600 dark:border-indigo-400 dark:text-indigo-400'
              : 'border-transparent text-slate-500 hover:text-slate-800 dark:text-slate-400 dark:hover:text-slate-200'
          }`}
        >
          <LayoutDashboard className="h-4 w-4" />
          <span>Dashboard & Extrato</span>
        </button>

        <button
          type="button"
          onClick={() => setActiveTab('planejamento')}
          className={`flex items-center gap-2 border-b-2 px-4 py-2.5 text-sm font-semibold transition ${
            activeTab === 'planejamento'
              ? 'border-indigo-600 text-indigo-600 dark:border-indigo-400 dark:text-indigo-400'
              : 'border-transparent text-slate-500 hover:text-slate-800 dark:text-slate-400 dark:hover:text-slate-200'
          }`}
        >
          <Target className="h-4 w-4" />
          <span>Planejamento Orçamentário</span>
        </button>
      </div>

      {/* Conteúdo da Aba Selecionada */}
      {activeTab === 'dashboard' ? (
        <div className="space-y-5">
          {/* Cards de Resumo */}
          <FinanceSummaryCards
            totalIncome={totalIncome}
            totalExpenses={totalExpenses}
            balance={balance}
            pendingBillsCount={pendingBillsCount}
            pendingBillsAmount={pendingBillsAmount}
            plannedIncome={plannedIncome}
          />

          {/* Grid Principal: Orçado x Realizado & Contas Fixas */}
          <div className="grid grid-cols-1 gap-5 lg:grid-cols-2">
            <BudgetProgressList
              categories={expenseCategories}
              categoryExpenses={categoryExpenses}
              budgetCaps={budgetCaps}
              plannedIncome={plannedIncome}
              totalBudgetCaps={totalBudgetCaps}
              plannedSavings={plannedSavings}
              onUpdateCap={updateBudgetCap}
              onOpenPlanningModal={() => setActiveTab('planejamento')}
            />

            <RecurringBillsList
              recurringBills={recurringBills}
              familyMembers={familyMembers}
              onPayBill={payRecurringBill}
            />
          </div>

          {/* Extrato de Transações */}
          <TransactionHistory
            transactions={transactions}
            categories={categories}
            familyMembers={familyMembers}
            familyDependents={familyDependents}
            onDeleteTransaction={deleteTransaction}
          />
        </div>
      ) : (
        <BudgetPlanningView
          categories={expenseCategories}
          budgetCaps={budgetCaps}
          categoryExpenses={categoryExpenses}
          recurringBills={recurringBills}
          debts={debts}
          amortizationSchedule={amortizationSchedule}
          selectedMonthYear={selectedMonthYear}
          familyMembers={familyMembers}
          plannedIncome={plannedIncome}
          totalBudgetCaps={totalBudgetCaps}
          plannedSavings={plannedSavings}
          onUpdateCap={updateBudgetCap}
          onUpdateIncome={setPlannedIncome}
          onAddRecurringBill={addRecurringBill}
          onDeleteRecurringBill={deleteRecurringBill}
          onToggleSkipRecurringBill={toggleSkipRecurringBill}
          onAddDebt={addDebt}
          onDeleteDebt={deleteDebt}
          onPayInstallment={payDebtInstallment}
          onUpdateDebtPaymentDate={updateDebtPaymentDate}
        />
      )}

      {/* Modais Globais */}
      <QuickTransactionModal
        open={isQuickLogOpen}
        onClose={() => setIsQuickLogOpen(false)}
        categories={categories}
        familyMembers={familyMembers}
        familyDependents={familyDependents}
        onSave={addTransaction}
      />

      <CategoryManagementModal
        open={isCategoryModalOpen}
        onClose={() => setIsCategoryModalOpen(false)}
        categories={categories}
        onAddCategory={(name, color, type) => addCategory(name, color, 'Tag', type)}
      />
    </div>
  );
}
