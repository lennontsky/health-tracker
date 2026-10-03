import { useState } from 'react';
import type { ActivityCategory, ActivityImpact } from '@health-tracker/shared';
import { useCreateActivity } from '../hooks/useActivities';
import { localInputToISO, nowForLocalInput } from '../../../lib/date';
import { Modal } from '../../../components/ui/Modal';
import { Button } from '../../../components/ui/Button';
import { Field } from '../../../components/ui/Field';
import { ACTIVITY_CATEGORIES, ACTIVITY_IMPACTS } from './activity-constants';

type ActivityFormModalProps = {
  open: boolean;
  onClose: () => void;
};

export function ActivityFormModal({ open, onClose }: ActivityFormModalProps) {
  const [title, setTitle] = useState('');
  const [category, setCategory] = useState<ActivityCategory>('social');
  const [impact, setImpact] = useState<ActivityImpact>('positive');
  const [loggedAt, setLoggedAt] = useState(nowForLocalInput());
  const [durationMinutes, setDurationMinutes] = useState<string>('');
  const [notes, setNotes] = useState('');

  const createActivity = useCreateActivity();

  function resetForm() {
    setTitle('');
    setCategory('social');
    setImpact('positive');
    setLoggedAt(nowForLocalInput());
    setDurationMinutes('');
    setNotes('');
  }

  function handleClose() {
    resetForm();
    onClose();
  }

  function handleSubmit(event: React.FormEvent) {
    event.preventDefault();
    if (!title.trim()) return;

    const duration = durationMinutes ? parseInt(durationMinutes, 10) : undefined;

    createActivity.mutate(
      {
        title: title.trim(),
        category,
        impact,
        loggedAt: localInputToISO(loggedAt),
        durationMinutes: duration && duration > 0 ? duration : undefined,
        notes: notes.trim() || undefined,
      },
      {
        onSuccess: () => {
          handleClose();
        },
      },
    );
  }

  return (
    <Modal open={open} onClose={handleClose} title="Registrar Atividade">
      <form onSubmit={handleSubmit} className="space-y-4">
        <Field
          id="activity-title"
          label="O que você fez ou aconteceu?"
          type="text"
          value={title}
          onChange={(e) => setTitle(e.target.value)}
          placeholder="Ex: Reunião difícil, Caminhada no parque..."
          required
        />

        <div>
          <label className="mb-2 block text-sm font-medium text-slate-700 dark:text-slate-300">
            Categoria
          </label>
          <div className="grid grid-cols-2 gap-2 sm:grid-cols-3">
            {ACTIVITY_CATEGORIES.map((cat) => {
              const Icon = cat.icon;
              const isSelected = category === cat.value;
              return (
                <button
                  key={cat.value}
                  type="button"
                  onClick={() => setCategory(cat.value)}
                  className={`flex items-center gap-2 rounded-lg border p-2 text-xs font-medium transition-colors ${
                    isSelected
                      ? 'border-indigo-600 bg-indigo-50 text-indigo-700 dark:bg-indigo-950/60 dark:text-indigo-300 dark:border-indigo-500'
                      : 'border-slate-200 bg-white text-slate-600 hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-300 dark:hover:bg-slate-700'
                  }`}
                >
                  <Icon className="h-4 w-4 shrink-0" />
                  <span className="truncate">{cat.label}</span>
                </button>
              );
            })}
          </div>
        </div>

        <div>
          <label className="mb-2 block text-sm font-medium text-slate-700 dark:text-slate-300">
            Impacto no seu dia
          </label>
          <div className="grid grid-cols-3 gap-2">
            {ACTIVITY_IMPACTS.map((imp) => {
              const Icon = imp.icon;
              const isSelected = impact === imp.value;
              return (
                <button
                  key={imp.value}
                  type="button"
                  onClick={() => setImpact(imp.value)}
                  className={`flex flex-col items-center gap-1 rounded-lg border p-2 text-center transition-colors ${
                    isSelected
                      ? 'border-slate-800 bg-slate-100 font-semibold text-slate-900 shadow-sm dark:border-slate-600 dark:bg-slate-700 dark:text-slate-100'
                      : 'border-slate-200 bg-white text-slate-500 hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-400 dark:hover:bg-slate-700'
                  }`}
                >
                  <Icon
                    className="h-5 w-5"
                    style={{ color: isSelected ? imp.color : undefined }}
                  />
                  <span className="text-xs">{imp.label}</span>
                </button>
              );
            })}
          </div>
        </div>

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <Field
            id="activity-logged-at"
            label="Data e horário"
            type="datetime-local"
            value={loggedAt}
            onChange={(e) => setLoggedAt(e.target.value)}
            required
          />
          <Field
            id="activity-duration"
            label="Duração (minutos, opcional)"
            type="number"
            min="1"
            value={durationMinutes}
            onChange={(e) => setDurationMinutes(e.target.value)}
            placeholder="Ex: 45"
          />
        </div>

        <div>
          <label
            htmlFor="activity-notes"
            className="mb-1 block text-sm font-medium text-slate-700 dark:text-slate-300"
          >
            Observações (opcional)
          </label>
          <textarea
            id="activity-notes"
            value={notes}
            onChange={(e) => setNotes(e.target.value)}
            rows={2}
            placeholder="Detalhes sobre o evento ou reflexões..."
            className="w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm text-slate-700 outline-none focus:border-indigo-400 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100 dark:placeholder:text-slate-500 dark:focus:border-indigo-500"
          />
        </div>

        {createActivity.isError && (
          <p className="text-sm text-red-600">
            Erro ao salvar: {createActivity.error.message}
          </p>
        )}

        <div className="flex justify-end gap-2 pt-2">
          <Button type="button" variant="ghost" onClick={handleClose}>
            Cancelar
          </Button>
          <Button
            type="submit"
            disabled={!title.trim() || createActivity.isPending}
          >
            {createActivity.isPending ? 'Salvando...' : 'Salvar Atividade'}
          </Button>
        </div>
      </form>
    </Modal>
  );
}

