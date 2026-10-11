import { useState } from 'react';
import { Card } from '../../../components/ui/Card';
import { Button } from '../../../components/ui/Button';
import { Modal } from '../../../components/ui/Modal';
import type { FinanceCategory } from '../types';
import { formatCentsToBRL, parseBRLInputToCents } from '../utils/currency';

type BudgetProgressListProps = {
  categories: FinanceCategory[];
  categoryExpenses: Record<string, number>;
  budgetCaps: Record<string, number>;
  plannedIncome: number;
  totalBudgetCaps: number;
  plannedSavings: number;
  onUpdateCap: (categoryId: string, newCapInCents: number) => void;
  onOpenPlanningModal: () => void;
};

export function BudgetProgressList({
  categories,
  categoryExpenses,
  budgetCaps,
  plannedIncome,
  totalBudgetCaps,
  plannedSavings,
  onUpdateCap,
  onOpenPlanningModal,
}: BudgetProgressListProps) {
  const [editingCategory, setEditingCategory] = useState<FinanceCategory | null>(null);
  const [capInput, setCapInput] = useState('');

  function handleOpenEdit(cat: FinanceCategory) {
    const currentCap = budgetCaps[cat.id] || 0;
    setEditingCategory(cat);
    setCapInput((currentCap / 100).toString());
  }

  function handleSaveCap(e: React.FormEvent) {
    e.preventDefault();
    if (!editingCategory) return;
    const newCap = parseBRLInputToCents(capInput);
    onUpdateCap(editingCategory.id, newCap);
    setEditingCategory(null);
  }

  return (
    <Card className="border-slate-200 bg-white p-4 dark:border-slate-800 dark:bg-slate-900">
      <div className="mb-4 flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h2 className="text-base font-semibold text-slate-800 dark:text-slate-100">
            Planejamento & Tetos por Categoria
          </h2>
          <p className="text-xs text-slate-500 dark:text-slate-400">
            Acompanhe o consumo do teto orçamentário mensal
          </p>
        </div>

        <Button
          type="button"
          variant="secondary"
          onClick={onOpenPlanningModal}
          className="h-8 px-3 text-xs font-semibold text-indigo-600 hover:text-indigo-700 dark:text-indigo-400"
        >
          🎯 Planejar Mês
        </Button>
      </div>

      {/* Banner de Renda Familiar vs Tetos Alocados */}
      <div className="mb-4 rounded-lg border border-indigo-100 bg-indigo-50/40 p-2.5 text-xs dark:border-indigo-900/30 dark:bg-indigo-950/20">
        <div className="flex flex-wrap items-center justify-between gap-1 text-[11px]">
          <span className="text-slate-600 dark:text-slate-300">
            Renda Prevista: <strong className="text-slate-900 dark:text-slate-100">{formatCentsToBRL(plannedIncome)}</strong>
          </span>
          <span className="text-slate-600 dark:text-slate-300">
            Tetos Alocados: <strong className="text-slate-900 dark:text-slate-100">{formatCentsToBRL(totalBudgetCaps)}</strong>
          </span>
          <span className={plannedSavings >= 0 ? 'text-emerald-600 dark:text-emerald-400 font-semibold' : 'text-rose-600 dark:text-rose-400 font-semibold'}>
            Reserva Planejada: {formatCentsToBRL(plannedSavings)}
          </span>
        </div>
      </div>

      <div className="space-y-3.5">
        {categories.map((cat) => {
          const spent = categoryExpenses[cat.id] || 0;
          const cap = budgetCaps[cat.id] || 0;
          const percentage = cap > 0 ? Math.round((spent / cap) * 100) : 0;
          const remaining = cap - spent;

          let barColor = 'bg-emerald-500';
          let textColor = 'text-emerald-600 dark:text-emerald-400';
          let statusText = 'Dentro do teto';

          if (percentage >= 100) {
            barColor = 'bg-rose-500';
            textColor = 'text-rose-600 dark:text-rose-400';
            statusText = 'Teto estourado';
          } else if (percentage >= 70) {
            barColor = 'bg-amber-500';
            textColor = 'text-amber-600 dark:text-amber-400';
            statusText = 'Atenção (próximo do limite)';
          }

          return (
            <div
              key={cat.id}
              className="rounded-lg border border-slate-100 bg-slate-50/50 p-3 transition hover:border-slate-200 dark:border-slate-800/60 dark:bg-slate-950/40 dark:hover:border-slate-800"
            >
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <span className="text-sm font-semibold text-slate-800 dark:text-slate-200">
                    {cat.name}
                  </span>
                  <button
                    type="button"
                    onClick={() => handleOpenEdit(cat)}
                    className="text-[11px] text-slate-400 hover:text-indigo-600 hover:underline dark:hover:text-indigo-400"
                    title="Ajustar teto"
                  >
                    (editar teto)
                  </button>
                </div>

                <div className="text-right">
                  <span className="text-xs font-semibold text-slate-900 dark:text-slate-100">
                    {formatCentsToBRL(spent)}
                  </span>
                  <span className="text-xs text-slate-500 dark:text-slate-400">
                    {' '}/ {formatCentsToBRL(cap)}
                  </span>
                  <span className={`ml-2 text-xs font-bold ${textColor}`}>
                    ({percentage}%)
                  </span>
                </div>
              </div>

              {/* Progress Bar */}
              <div className="mt-2 h-2 w-full overflow-hidden rounded-full bg-slate-200 dark:bg-slate-800">
                <div
                  className={`h-full rounded-full transition-all duration-300 ${barColor}`}
                  style={{ width: `${Math.min(percentage, 100)}%` }}
                />
              </div>

              <div className="mt-1.5 flex items-center justify-between text-[11px]">
                <span className={textColor}>{statusText}</span>
                <span className="text-slate-500 dark:text-slate-400">
                  {remaining >= 0 ? `Resta ${formatCentsToBRL(remaining)}` : `Ultrapassou ${formatCentsToBRL(Math.abs(remaining))}`}
                </span>
              </div>
            </div>
          );
        })}
      </div>

      {/* Modal de Edição de Teto */}
      {editingCategory && (
        <Modal
          open={!!editingCategory}
          onClose={() => setEditingCategory(null)}
          title={`Ajustar Teto: ${editingCategory.name}`}
        >
          <form onSubmit={handleSaveCap} className="space-y-4">
            <div>
              <label className="mb-1 block text-xs font-medium text-slate-700 dark:text-slate-300">
                Novo Teto Mensal (R$)
              </label>
              <input
                type="text"
                required
                value={capInput}
                onChange={(e) => setCapInput(e.target.value)}
                className="w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-base font-bold text-slate-900 focus:outline-none dark:border-slate-800 dark:bg-slate-950 dark:text-slate-100"
                autoFocus
              />
            </div>
            <div className="flex justify-end gap-2 pt-2">
              <Button type="button" variant="secondary" onClick={() => setEditingCategory(null)}>
                Cancelar
              </Button>
              <Button type="submit">Salvar Teto</Button>
            </div>
          </form>
        </Modal>
      )}
    </Card>
  );
}
