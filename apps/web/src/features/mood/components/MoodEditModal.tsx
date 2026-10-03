import { useEffect, useState } from 'react';
import type { MoodLog } from '@health-tracker/shared';
import { getMoodScaleEntry } from '@health-tracker/shared';
import { useUpdateMoodLog } from '../hooks/useMood';
import { isoToLocalInput, localInputToISO } from '../../../lib/date';
import { Modal } from '../../../components/ui/Modal';
import { MoodScaleSelector } from './MoodScaleSelector';
import { TagInput } from '../../../components/ui/TagInput';
import { Field } from '../../../components/ui/Field';
import { Button } from '../../../components/ui/Button';

type MoodEditModalProps = {
  open: boolean;
  onClose: () => void;
  log: MoodLog | null;
};

export function MoodEditModal({ open, onClose, log }: MoodEditModalProps) {
  const [score, setScore] = useState<number | null>(null);
  const [tags, setTags] = useState<string[]>([]);
  const [notes, setNotes] = useState('');
  const [loggedAt, setLoggedAt] = useState('');

  const updateMoodLog = useUpdateMoodLog();

  useEffect(() => {
    if (!open || !log) return;
    setScore(log.score);
    setTags(log.tags ?? []);
    setNotes(log.notes ?? '');
    setLoggedAt(isoToLocalInput(log.loggedAt));
  }, [open, log]);

  function handleSubmit(event: React.FormEvent) {
    event.preventDefault();
    if (!log || score === null) return;

    const scaleEntry = getMoodScaleEntry(score);

    updateMoodLog.mutate(
      {
        id: log.id,
        input: {
          score,
          label: scaleEntry?.label,
          tags,
          notes: notes.trim() || undefined,
          loggedAt: localInputToISO(loggedAt),
        },
      },
      {
        onSuccess: onClose,
      },
    );
  }

  return (
    <Modal open={open} onClose={onClose} title="Editar registro de humor">
      <form onSubmit={handleSubmit} className="space-y-4">
        <div>
          <label className="mb-2 block text-sm font-medium text-slate-700 dark:text-slate-300">
            Como você estava se sentindo?
          </label>
          <MoodScaleSelector value={score} onChange={setScore} />
        </div>

        <Field
          id="mood-edit-logged-at"
          label="Data e hora do registro"
          type="datetime-local"
          value={loggedAt}
          onChange={(event) => setLoggedAt(event.target.value)}
          required
        />

        <div>
          <label className="mb-2 block text-sm font-medium text-slate-700 dark:text-slate-300">
            Tags (sentimentos/gatilhos)
          </label>
          <TagInput
            value={tags}
            onChange={setTags}
            placeholder="ex: trabalho, insônia, família..."
          />
        </div>

        <div>
          <label
            htmlFor="mood-edit-notes"
            className="mb-2 block text-sm font-medium text-slate-700 dark:text-slate-300"
          >
            Diário (opcional)
          </label>
          <textarea
            id="mood-edit-notes"
            value={notes}
            onChange={(event) => setNotes(event.target.value)}
            rows={3}
            placeholder="Escreva livremente sobre como você estava..."
            className="w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm text-slate-700 outline-none focus:border-indigo-400 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100 dark:placeholder:text-slate-500 dark:focus:border-indigo-500"
          />
        </div>

        {updateMoodLog.isError && (
          <p className="text-sm text-red-600">
            Erro ao atualizar: {updateMoodLog.error.message}
          </p>
        )}

        <div className="flex justify-end gap-2">
          <Button type="button" variant="secondary" onClick={onClose}>
            Cancelar
          </Button>
          <Button
            type="submit"
            disabled={score === null || updateMoodLog.isPending}
          >
            {updateMoodLog.isPending ? 'Salvando...' : 'Salvar alterações'}
          </Button>
        </div>
      </form>
    </Modal>
  );
}
