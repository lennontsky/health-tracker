import { useEffect, useState } from 'react';
import type { SleepLog } from '@health-tracker/shared';
import { useUpdateSleepLog } from '../hooks/useSleep';
import { isoToLocalInput, localInputToISO } from '../../../lib/date';
import { Modal } from '../../../components/ui/Modal';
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

type SleepEditModalProps = {
  open: boolean;
  onClose: () => void;
  log: SleepLog | null;
};

export function SleepEditModal({ open, onClose, log }: SleepEditModalProps) {
  const [startTime, setStartTime] = useState('');
  const [endTime, setEndTime] = useState('');
  const [quality, setQuality] = useState(3);
  const [notes, setNotes] = useState('');

  const updateSleepLog = useUpdateSleepLog();

  useEffect(() => {
    if (!open || !log) return;
    setStartTime(isoToLocalInput(log.startTime));
    setEndTime(isoToLocalInput(log.endTime));
    setQuality(log.quality);
    setNotes(log.notes ?? '');
  }, [open, log]);

  function handleSubmit(event: React.FormEvent) {
    event.preventDefault();
    if (!log) return;

    updateSleepLog.mutate(
      {
        id: log.id,
        startTime: localInputToISO(startTime),
        endTime: localInputToISO(endTime),
        quality,
        notes: notes.trim() || undefined,
      },
      {
        onSuccess: onClose,
      },
    );
  }

  return (
    <Modal open={open} onClose={onClose} title="Editar registro de sono">
      <form onSubmit={handleSubmit} className="space-y-4">
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <Field
            id="sleep-edit-start"
            label="Início"
            type="datetime-local"
            value={startTime}
            onChange={(event) => setStartTime(event.target.value)}
            required
          />
          <Field
            id="sleep-edit-end"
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
          <label htmlFor="sleep-edit-notes" className="mb-2 block text-sm font-medium text-slate-700 dark:text-slate-300">
            Observações (opcional)
          </label>
          <textarea
            id="sleep-edit-notes"
            value={notes}
            onChange={(event) => setNotes(event.target.value)}
            rows={3}
            placeholder="ex: cochilo, acordei várias vezes..."
            className="w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm text-slate-700 outline-none focus:border-indigo-400 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100 dark:placeholder:text-slate-500 dark:focus:border-indigo-500"
          />
        </div>

        {updateSleepLog.isError && (
          <p className="text-sm text-red-600">
            Erro ao atualizar: {updateSleepLog.error.message}
          </p>
        )}

        <div className="flex justify-end gap-2">
          <Button type="button" variant="secondary" onClick={onClose}>
            Cancelar
          </Button>
          <Button type="submit" disabled={updateSleepLog.isPending}>
            {updateSleepLog.isPending ? 'Salvando...' : 'Salvar alterações'}
          </Button>
        </div>
      </form>
    </Modal>
  );
}
