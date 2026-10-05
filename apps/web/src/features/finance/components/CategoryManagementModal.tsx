import { useState } from 'react';
import { Modal } from '../../../components/ui/Modal';
import { Button } from '../../../components/ui/Button';
import type { FinanceCategory } from '../types';

type CategoryManagementModalProps = {
  open: boolean;
  onClose: () => void;
  categories: FinanceCategory[];
  onAddCategory: (name: string, color: string) => void;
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
  const [newCatName, setNewCatName] = useState('');
  const [selectedColor, setSelectedColor] = useState('indigo');

  function handleCreate(e: React.FormEvent) {
    e.preventDefault();
    if (!newCatName.trim()) return;

    onAddCategory(newCatName.trim(), selectedColor);
    setNewCatName('');
  }

  return (
    <Modal open={open} onClose={onClose} title="Gerenciar Categorias">
      <div className="space-y-4">
        {/* Lista de Categorias Atuais */}
        <div>
          <label className="mb-1.5 block text-xs font-medium text-slate-700 dark:text-slate-300">
            Categorias Ativas ({categories.length})
          </label>
          <div className="flex flex-wrap gap-1.5 max-h-40 overflow-y-auto pr-1">
            {categories.map((c) => (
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
        </div>

        {/* Formulário para Nova Categoria */}
        <form onSubmit={handleCreate} className="rounded-xl border border-slate-200 bg-slate-50 p-3 dark:border-slate-800 dark:bg-slate-950/60 space-y-3">
          <p className="text-xs font-semibold text-slate-900 dark:text-slate-100">
            + Cadastrar Nova Categoria
          </p>

          <div>
            <label className="mb-1 block text-xs font-medium text-slate-700 dark:text-slate-300">
              Nome da Categoria*
            </label>
            <input
              type="text"
              required
              placeholder="Ex: 🚗 Veículo, 🎓 Cursos, ☕ Cafés"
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
            <Button type="submit" className="h-8 px-3 text-xs">
              Adicionar Categoria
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
