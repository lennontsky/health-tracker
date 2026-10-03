import { useState } from 'react';
import { useCreateSleepLog } from '../hooks/useSleep';
import { localInputToISO, nowForLocalInput } from '../../../lib/date';
import { Card } from '../../../components/ui/Card';
import { Field } from '../../../components/ui/Field';
import { Button } from '../../../components/ui/Button';
import { RangeSlider } from '../../../components/ui/RangeSlider';

const QUALITY_LABELS: Record<number, string> = {
  1: 'Muito ruim',
  2: 'Ruim',
  3: 'Razoável',
  4: 'Bom',
  5: 'Excelente',
};

function defaultStartTime() {
  // Padrão: 8h atrás, já convertido para o formato de <input type="datetime-local">
  const eightHoursAgo = new Date(Date.now() - 8 * 60 * 60 * 1000);
  const offsetMs = eightHoursAgo.getTimezoneOffset() * 60 * 1000;
  return new Date(eightHoursAgo.getTime() - offsetMs).toISOString().slice(0, 16);
}

type SleepFormProps = {
  onSuccess?: () => void;
  unstyled?: boolean;
};

export function SleepForm({ onSuccess, unstyled = false }: SleepFormProps = {}) {
  const [startTime, setStartTime] = useState(defaultStartTime());
  const [endTime, setEndTime] = useState(nowForLocalInput());
  const [quality, setQuality] = useState(3);
  const [notes, setNotes] = useState('');

  const createSleepLog = useCreateSleepLog();

  function resetForm() {
    setStartTime(defaultStartTime());
    setEndTime(nowForLocalInput());
    setQuality(3);
    setNotes('');
  }

  function handleSubmit(event: React.FormEvent) {
    event.preventDefault();

    createSleepLog.mutate(
      {
        startTime: localInputToISO(startTime),
        endTime: localInputToISO(endTime),
        quality,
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
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
        <Field
          id="sleep-start"
          label="Início"
          type="datetime-local"
          value={startTime}
          onChange={(event) => setStartTime(event.target.value)}
          required
        />
        <Field
          id="sleep-end"
          label="Fim"
          type="datetime-local"
          value={endTime}
          onChange={(event) => setEndTime(event.target.value)}
          required
        />
      </div>

      <div>
        <label className="mb-2 block text-sm font-medium text-slate-700 dark:text-slate-300">
          Qualidade: {quality} ({QUALITY_LABELS[quality]})
        </label>
        <RangeSlider
          min={1}
          max={5}
          step={1}
          value={quality}
          onChange={setQuality}
        />
        <div className="mt-1 flex justify-between text-xs text-slate-400 dark:text-slate-500">
          <span>1 · Muito ruim</span>
          <span>5 · Excelente</span>
        </div>
      </div>

      <div>
        <label htmlFor="sleep-notes" className="mb-2 block text-sm font-medium text-slate-700 dark:text-slate-300">
          Observações (opcional)
        </label>
        <textarea
          id="sleep-notes"
          value={notes}
          onChange={(event) => setNotes(event.target.value)}
          rows={3}
          placeholder="ex: cochilo, acordei várias vezes..."
          className="w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm text-slate-700 outline-none focus:border-indigo-400 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100 dark:placeholder:text-slate-500 dark:focus:border-indigo-500"
        />
      </div>

      {createSleepLog.isError && (
        <p className="text-sm text-red-600">
          Erro ao salvar: {createSleepLog.error.message}
        </p>
      )}

      <Button type="submit" disabled={createSleepLog.isPending}>
        {createSleepLog.isPending ? 'Salvando...' : 'Registrar sono'}
      </Button>
    </form>
  );

  if (unstyled) {
    return content;
  }

  return <Card>{content}</Card>;
}
