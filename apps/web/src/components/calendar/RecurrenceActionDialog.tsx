import { useState } from 'react';
import { Modal } from '../ui/Modal';
import type { RecurrenceScope } from '@health-tracker/shared';
import { Calendar, CalendarRange, Repeat } from 'lucide-react';

export type RecurrenceActionDialogProps = {
  open: boolean;
  onClose: () => void;
  onConfirm: (scope: RecurrenceScope) => void;
  action?: 'edit' | 'delete';
  title?: string;
  isLoading?: boolean;
};

export function RecurrenceActionDialog({
  open,
  onClose,
  onConfirm,
  action = 'edit',
  title,
  isLoading = false,
}: RecurrenceActionDialogProps) {
  const [selectedScope, setSelectedScope] = useState<RecurrenceScope>('this');

  if (!open) return null;

  const defaultTitle =
    action === 'delete' ? 'Excluir evento recorrente' : 'Editar evento recorrente';

  const confirmButtonText =
    action === 'delete'
      ? isLoading
        ? 'Excluindo...'
        : 'Excluir'
      : isLoading
      ? 'Salvando...'
      : 'Salvar';

  const confirmButtonClass =
    action === 'delete'
      ? 'bg-red-600 hover:bg-red-700 text-white'
      : 'bg-indigo-600 hover:bg-indigo-700 text-white';

  const options: {
    id: RecurrenceScope;
    label: string;
    description: string;
    icon: typeof Calendar;
  }[] = [
    {
      id: 'this',
      label: 'Apenas este evento',
      description: 'As demais ocorrências da série permanecerão inalteradas.',
      icon: Calendar,
    },
    {
      id: 'future',
      label: 'Este e todos os seguintes',
      description: 'Aplica a alteração a esta ocorrência e a todas as futuras.',
      icon: CalendarRange,
    },
    {
      id: 'all',
      label: 'Todos os eventos da série',
      description: 'Aplica a alteração a todas as repetições passadas e futuras.',
      icon: Repeat,
    },
  ];

  return (
    <Modal open={open} onClose={onClose} title={title || defaultTitle}>
      <div className="space-y-4">
        <p className="text-xs text-slate-600 dark:text-slate-400">
          {action === 'delete'
            ? 'Este evento faz parte de uma série recorrente. Quais eventos você deseja excluir?'
            : 'Este evento faz parte de uma série recorrente. Como deseja aplicar as alterações?'}
        </p>

        <div className="space-y-2">
          {options.map((option) => {
            const Icon = option.icon;
            const isSelected = selectedScope === option.id;

            return (
              <label
                key={option.id}
                onClick={() => setSelectedScope(option.id)}
                className={`flex items-start gap-3 rounded-lg border p-3 cursor-pointer transition-colors ${
                  isSelected
                    ? 'border-indigo-600 bg-indigo-50/40 dark:border-indigo-500 dark:bg-indigo-950/20'
                    : 'border-slate-200 bg-white hover:bg-slate-50 dark:border-slate-800 dark:bg-slate-900 dark:hover:bg-slate-800/40'
                }`}
              >
                <input
                  type="radio"
                  id={`recurrence-scope-${option.id}`}
                  name="recurrence-scope"
                  value={option.id}
                  checked={isSelected}
                  onChange={() => setSelectedScope(option.id)}
                  className="mt-0.5 text-indigo-600 focus:ring-indigo-500"
                />
                <div className="flex-1">
                  <div className="flex items-center gap-1.5 text-xs font-semibold text-slate-900 dark:text-slate-100">
                    <Icon className="h-3.5 w-3.5 text-slate-500 dark:text-slate-400" />
                    <span>{option.label}</span>
                  </div>
                  <p className="mt-0.5 text-[11px] text-slate-500 dark:text-slate-400">
                    {option.description}
                  </p>
                </div>
              </label>
            );
          })}
        </div>

        <div className="flex justify-end gap-2 pt-3 border-t border-slate-200 dark:border-slate-800">
          <button
            type="button"
            onClick={onClose}
            disabled={isLoading}
            className="rounded-lg border border-slate-300 px-3.5 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-50 disabled:opacity-50 dark:border-slate-700 dark:text-slate-300 dark:hover:bg-slate-800"
          >
            Cancelar
          </button>
          <button
            type="button"
            disabled={isLoading}
            onClick={() => onConfirm(selectedScope)}
            className={`rounded-lg px-4 py-1.5 text-xs font-semibold shadow-xs disabled:opacity-50 transition-colors ${confirmButtonClass}`}
          >
            {confirmButtonText}
          </button>
        </div>
      </div>
    </Modal>
  );
}
