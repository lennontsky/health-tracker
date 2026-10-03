import { useState } from 'react';
import { getMoodScaleEntry } from '@health-tracker/shared';
import { useCreateMoodLog } from '../hooks/useMood';
import { MoodScaleSelector } from './MoodScaleSelector';
import { TagInput } from '../../../components/ui/TagInput';
import { Button } from '../../../components/ui/Button';
import { Card } from '../../../components/ui/Card';

type MoodFormProps = {
  onSuccess?: () => void;
  unstyled?: boolean;
};

export function MoodForm({ onSuccess, unstyled = false }: MoodFormProps = {}) {
  const [score, setScore] = useState<number | null>(null);
  const [tags, setTags] = useState<string[]>([]);
  const [notes, setNotes] = useState('');

  const createMoodLog = useCreateMoodLog();

  function resetForm() {
    setScore(null);
    setTags([]);
    setNotes('');
  }

  function handleSubmit(event: React.FormEvent) {
    event.preventDefault();
    if (score === null) return;

    const scaleEntry = getMoodScaleEntry(score);

    createMoodLog.mutate(
      {
        score,
        label: scaleEntry?.label,
        tags,
        notes: notes.trim() || undefined,
      },
      {
        onSuccess: () => {
          resetForm();
          onSuccess?.();
        },
      },
    );
  }

  const content = (
    <form onSubmit={handleSubmit} className="space-y-4">
      <div>
        <label className="mb-2 block text-sm font-medium text-slate-700 dark:text-slate-300">
          Como você está se sentindo?
        </label>
        <MoodScaleSelector value={score} onChange={setScore} />
      </div>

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
        <label htmlFor="notes" className="mb-2 block text-sm font-medium text-slate-700 dark:text-slate-300">
          Diário (opcional)
        </label>
        <textarea
          id="notes"
          value={notes}
          onChange={(event) => setNotes(event.target.value)}
          rows={3}
          placeholder="Escreva livremente sobre como você está..."
          className="w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm text-slate-700 outline-none focus:border-indigo-400 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100 dark:placeholder:text-slate-500 dark:focus:border-indigo-500"
        />
      </div>

      {createMoodLog.isError && (
        <p className="text-sm text-red-600">
          Erro ao salvar: {createMoodLog.error.message}
        </p>
      )}

      <Button type="submit" disabled={score === null || createMoodLog.isPending}>
        {createMoodLog.isPending ? 'Salvando...' : 'Registrar Humor'}
      </Button>
    </form>
  );

  if (unstyled) {
    return content;
  }

  return <Card>{content}</Card>;
}
