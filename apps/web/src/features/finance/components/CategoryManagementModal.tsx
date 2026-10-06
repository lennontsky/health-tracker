import { useState } from 'react';
import { Modal } from '../../../components/ui/Modal';
import { Button } from '../../../components/ui/Button';
import type { FinanceCategory, TransactionType } from '../types';

type CategoryManagementModalProps = {
  open: boolean;
  onClose: () => void;
  categories: FinanceCategory[];
  onAddCategory: (name: string, color: string, type?: TransactionType) => void;
};

const COLOR_OPTIONS = [
  { label: 'Índigo', value: 'indigo' },
  { label: 'Âmbar', value: 'amber' },
  { label: 'Esmeralda', value: 'emerald' },
  { label: 'Céu (Azul claro)', value: 'sky' },
  { label: 'Roxo', value: 'purple' },
  { label: 'Rosa / Vermelho', value: 'rose' },
  { label: 'Azul', value: 'blue' },
  { label: 'Laranja', value: 'orange' },
];

export function CategoryManagementModal({
  open,
  onClose,
  categories,
  onAddCategory,
}: CategoryManagementModalProps) {
  const [activeType, setActiveType] = useState<TransactionType>('expense');
  const [newCatName, setNewCatName] = useState('');
  const [selectedColor, setSelectedColor] = useState('indigo');

  const visibleCategories = categories.filter((c) => (c.type || 'expense') === activeType);
  const expenseCount = categories.filter((c) => (c.type || 'expense') === 'expense').length;
  const incomeCount = categories.filter((c) => c.type === 'income').length;

  function handleCreate(e: React.FormEvent) {
    e.preventDefault();
    if (!newCatName.trim()) return;

    onAddCategory(newCatName.trim(), selectedColor, activeType);
    setNewCatName('');
  }

  return (
    <Modal open={open} onClose={onClose} title="Gerenciar Categorias">
      <div className="space-y-4">
        {/* Toggle Despesas vs Receitas */}
        <div className="flex rounded-lg border border-slate-200 bg-slate-100 p-1 dark:border-slate-800 dark:bg-slate-800/60">
          <button
            type="button"
            onClick={() => setActiveType('expense')}
            className={`flex-1 rounded-md py-1.5 text-xs font-semibold transition ${
              activeType === 'expense'
                ? 'bg-rose-600 text-white shadow-sm'
                : 'text-slate-600 hover:text-slate-900 dark:text-slate-400 dark:hover:text-slate-100'
            }`}
          >
            Despesas ({expenseCount})
          </button>
          <button
            type="button"
            onClick={() => setActiveType('income')}
            className={`flex-1 rounded-md py-1.5 text-xs font-semibold transition ${
              activeType === 'income'
                ? 'bg-emerald-600 text-white shadow-sm'
                : 'text-slate-600 hover:text-slate-900 dark:text-slate-400 dark:hover:text-slate-100'
            }`}
          >
            Receitas ({incomeCount})
          </button>
        </div>

        {/* Lista de Categorias Filtradas */}
        <div>
          <label className="mb-1.5 block text-xs font-medium text-slate-700 dark:text-slate-300">
            Categorias de {activeType === 'expense' ? 'Despesa' : 'Receita'} Ativas ({visibleCategories.length})
          </label>
          {visibleCategories.length === 0 ? (
            <p className="text-xs text-slate-400 italic py-2">
              Nenhuma categoria de {activeType === 'expense' ? 'despesa' : 'receita'} cadastrada.
            </p>
          ) : (
            <div className="flex flex-wrap gap-1.5 max-h-40 overflow-y-auto pr-1">
              {visibleCategories.map((c) => (
                <span
                  key={c.id}
                  className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-slate-50 px-2.5 py-1 text-xs font-medium text-slate-700 dark:border-slate-800 dark:bg-slate-950 dark:text-slate-300"
                >
                  <span>{c.name}</span>
                  {c.isDefault && (
                    <span className="text-[10px] text-slate-400 dark:text-slate-500">(padrão)</span>
                  )}
                </span>
              ))}
            </div>
          )}
        </div>

        {/* Formulário para Nova Categoria */}
        <form onSubmit={handleCreate} className="rounded-xl border border-slate-200 bg-slate-50 p-3 dark:border-slate-800 dark:bg-slate-950/60 space-y-3">
          <p className="text-xs font-semibold text-slate-900 dark:text-slate-100">
            + Cadastrar Nova Categoria de {activeType === 'expense' ? 'Despesa' : 'Receita'}
          </p>

          <div>
            <label className="mb-1 block text-xs font-medium text-slate-700 dark:text-slate-300">
              Nome da Categoria*
            </label>
            <input
              type="text"
              required
              placeholder={
                activeType === 'expense'
                  ? 'Ex: 🚗 Veículo, 🎓 Cursos, ☕ Cafés'
                  : 'Ex: 💼 Consultoria, 📈 Dividendos, 🎁 Presente'
              }
              value={newCatName}
              onChange={(e) => setNewCatName(e.target.value)}
              className="w-full rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs text-slate-900 focus:outline-none dark:border-slate-800 dark:bg-slate-900 dark:text-slate-100"
            />
          </div>

          <div>
            <label className="mb-1 block text-xs font-medium text-slate-700 dark:text-slate-300">
              Cor de Destaque
            </label>
            <select
              value={selectedColor}
              onChange={(e) => setSelectedColor(e.target.value)}
              className="w-full rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs text-slate-900 focus:outline-none dark:border-slate-800 dark:bg-slate-900 dark:text-slate-100"
            >
              {COLOR_OPTIONS.map((c) => (
                <option key={c.value} value={c.value}>
                  {c.label}
                </option>
              ))}
            </select>
          </div>

          <div className="flex justify-end">
            <Button
              type="submit"
              className={`h-8 px-3 text-xs ${
                activeType === 'expense'
                  ? 'bg-rose-600 hover:bg-rose-700'
                  : 'bg-emerald-600 hover:bg-emerald-700'
              }`}
            >
              Adicionar Categoria de {activeType === 'expense' ? 'Despesa' : 'Receita'}
            </Button>
          </div>
        </form>

        <div className="flex justify-end pt-2">
          <Button type="button" variant="secondary" onClick={onClose}>
            Fechar
          </Button>
        </div>
      </div>
    </Modal>
  );
}
