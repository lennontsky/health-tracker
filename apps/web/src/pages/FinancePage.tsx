import { useState } from 'react';
import { LayoutDashboard, Plus, RotateCcw, Tag, Target } from 'lucide-react';
import { Button } from '../components/ui/Button';
import { useFinance } from '../features/finance/hooks/useFinance';
import { FinanceSummaryCards } from '../features/finance/components/FinanceSummaryCards';
import { BudgetProgressList } from '../features/finance/components/BudgetProgressList';
import { RecurringBillsList } from '../features/finance/components/RecurringBillsList';
import { TransactionHistory } from '../features/finance/components/TransactionHistory';
import { QuickTransactionModal } from '../features/finance/components/QuickTransactionModal';
import { CategoryManagementModal } from '../features/finance/components/CategoryManagementModal';
import { BudgetPlanningView } from '../features/finance/components/BudgetPlanningView';
import { useFamily } from '../features/family/hooks/useFamily';

export function FinancePage() {
  const { data: familyData } = useFamily();
  const familyMembers = familyData?.members || [];
  const familyDependents = familyData?.dependents || [];
  const {
    categories,
    expenseCategories,
    transactions,
    recurringBills,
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
    payRecurringBill,
    resetToDefaults,
  } = useFinance();

  const [activeTab, setActiveTab] = useState<'dashboard' | 'planejamento'>('dashboard');
  const [isQuickLogOpen, setIsQuickLogOpen] = useState(false);
  const [isCategoryModalOpen, setIsCategoryModalOpen] = useState(false);

  return (
    <div className="space-y-5 pb-12">
      {/* Top Header */}
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <div className="flex items-center gap-2">
            <span className="rounded-full bg-indigo-50 px-2.5 py-0.5 text-xs font-semibold text-indigo-700 dark:bg-indigo-950/60 dark:text-indigo-300">
              Outubro 2026
            </span>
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
          plannedIncome={plannedIncome}
          totalBudgetCaps={totalBudgetCaps}
          plannedSavings={plannedSavings}
          onUpdateCap={updateBudgetCap}
          onUpdateIncome={setPlannedIncome}
          onAddRecurringBill={addRecurringBill}
          onDeleteRecurringBill={deleteRecurringBill}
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
