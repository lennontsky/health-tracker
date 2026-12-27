import { useState, useEffect } from 'react';
import { Modal } from '../../../components/ui/Modal';
import { Button } from '../../../components/ui/Button';
import type { FinanceCategory } from '../types';
import { formatCentsToBRL, parseBRLInputToCents } from '../utils/currency';

type BudgetPlanningModalProps = {
  open: boolean;
  onClose: () => void;
  categories: FinanceCategory[];
  currentPlannedIncome: number; // Em centavos
  currentBudgetCaps: Record<string, number>; // categoryId -> cap in cents
  onSavePlanning: (newPlannedIncome: number, newBudgetCaps: Record<string, number>) => void;
};

export function BudgetPlanningModal({
  open,
  onClose,
  categories,
  currentPlannedIncome,
  currentBudgetCaps,
  onSavePlanning,
}: BudgetPlanningModalProps) {
  const [incomeStr, setIncomeStr] = useState('');
  const [capsInput, setCapsInput] = useState<Record<string, string>>({});

  useEffect(() => {
    if (open) {
      setIncomeStr((currentPlannedIncome / 100).toFixed(2));
      const map: Record<string, string> = {};
      for (const cat of categories) {
        const val = currentBudgetCaps[cat.id] || 0;
        map[cat.id] = (val / 100).toString();
      }
      setCapsInput(map);
    }
  }, [open, currentPlannedIncome, currentBudgetCaps, categories]);

  const plannedIncomeInCents = parseBRLInputToCents(incomeStr);

  const totalCapsInCents = Object.values(capsInput).reduce((sum, str) => {
    return sum + parseBRLInputToCents(str);
  }, 0);

  const savingsInCents = plannedIncomeInCents - totalCapsInCents;
  const isOverBudget = savingsInCents < 0;
  const percentageAllocated =
    plannedIncomeInCents > 0
      ? Math.round((totalCapsInCents / plannedIncomeInCents) * 100)
      : 0;

  function handleCapChange(categoryId: string, val: string) {
    setCapsInput((prev) => ({
      ...prev,
      [categoryId]: val,
    }));
  }

  function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    const finalCaps: Record<string, number> = {};
    for (const cat of categories) {
      finalCaps[cat.id] = parseBRLInputToCents(capsInput[cat.id] || '0');
    }

    onSavePlanning(plannedIncomeInCents, finalCaps);
    onClose();
  }

  return (
    <Modal
      open={open}
      onClose={onClose}
      title="Planejamento Orçamentário da Família"
    >
      <form onSubmit={handleSubmit} className="space-y-4">
        <p className="text-xs text-slate-500 dark:text-slate-400">
          Defina a renda total esperada para o mês e distribua os tetos máximos por categoria para planejar as contas da família.
        </p>

        {/* Campo de Renda Total da Família */}
        <div className="rounded-xl border border-indigo-100 bg-indigo-50/50 p-3.5 dark:border-indigo-900/40 dark:bg-indigo-950/20">
          <label className="mb-1 block text-xs font-semibold uppercase tracking-wider text-indigo-900 dark:text-indigo-200">
            Renda Familiar Total Prevista (R$)*
          </label>
          <input
            type="text"
            required
            value={incomeStr}
            onChange={(e) => setIncomeStr(e.target.value)}
            placeholder="0,00"
            className="w-full rounded-lg border border-indigo-200 bg-white px-3 py-2 text-lg font-bold text-slate-900 focus:border-indigo-500 focus:outline-none dark:border-indigo-800 dark:bg-slate-950 dark:text-slate-100"
          />
          <span className="mt-1 block text-[11px] text-indigo-700 dark:text-indigo-300">
            Soma dos salários, vales e rendas fixas dos membros da família
          </span>
        </div>

        {/* Painel de Balanço em Tempo Real */}
        <div className="grid grid-cols-3 gap-2 rounded-lg border border-slate-200 bg-slate-50 p-2.5 text-center text-xs dark:border-slate-800 dark:bg-slate-900/60">
          <div>
            <span className="text-[11px] text-slate-500 dark:text-slate-400 block">Renda Total</span>
            <span className="font-semibold text-slate-900 dark:text-slate-100">
              {formatCentsToBRL(plannedIncomeInCents)}
            </span>
          </div>
          <div>
            <span className="text-[11px] text-slate-500 dark:text-slate-400 block">Tetos Alocados</span>
            <span className="font-semibold text-slate-900 dark:text-slate-100">
              {formatCentsToBRL(totalCapsInCents)} ({percentageAllocated}%)
            </span>
          </div>
          <div>
            <span className="text-[11px] text-slate-500 dark:text-slate-400 block">Reserva Prevista</span>
            <span
              className={`font-semibold ${
                isOverBudget
                  ? 'text-rose-600 dark:text-rose-400 font-bold'
                  : 'text-emerald-600 dark:text-emerald-400'
              }`}
            >
              {formatCentsToBRL(savingsInCents)}
            </span>
          </div>
        </div>

        {isOverBudget && (
          <div className="rounded-lg border border-rose-200 bg-rose-50 p-2.5 text-xs text-rose-700 dark:border-rose-900/40 dark:bg-rose-950/30 dark:text-rose-300">
            ⚠️ <strong>Atenção:</strong> A soma dos tetos ultrapassa a renda total prevista em {formatCentsToBRL(Math.abs(savingsInCents))}.
          </div>
        )}

        {/* Tetos por Categoria */}
        <div>
          <label className="mb-2 block text-xs font-semibold text-slate-800 dark:text-slate-200">
            Distribuição dos Tetos de Gastos por Categoria
          </label>
          <div className="max-h-64 space-y-2.5 overflow-y-auto pr-1">
            {categories.map((cat) => (
              <div
                key={cat.id}
                className="flex items-center justify-between rounded-lg border border-slate-200 bg-white p-2.5 dark:border-slate-800 dark:bg-slate-950"
              >
                <div>
                  <span className="text-xs font-semibold text-slate-800 dark:text-slate-200">
                    {cat.name}
                  </span>
                  <span className="block text-[11px] text-slate-400 dark:text-slate-500">
                    Limite máximo para o mês
                  </span>
                </div>
                <div className="w-32">
                  <div className="relative">
                    <span className="absolute left-2.5 top-2 text-xs font-medium text-slate-400">
                      R$
                    </span>
                    <input
                      type="text"
                      placeholder="0,00"
                      value={capsInput[cat.id] ?? ''}
                      onChange={(e) => handleCapChange(cat.id, e.target.value)}
                      className="w-full rounded-md border border-slate-200 bg-white py-1.5 pl-8 pr-2 text-right text-xs font-semibold text-slate-900 focus:outline-none dark:border-slate-800 dark:bg-slate-900 dark:text-slate-100"
                    />
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* Ações */}
        <div className="flex justify-end gap-2 pt-2">
          <Button type="button" variant="secondary" onClick={onClose}>
            Cancelar
          </Button>
          <Button type="submit">Salvar Planejamento</Button>
        </div>
      </form>
    </Modal>
  );
}
