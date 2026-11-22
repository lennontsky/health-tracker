import { useEffect, useState } from 'react';
import type { SymptomLogWithSymptom } from '@health-tracker/shared';
import { useUpdateSymptomLog } from '../hooks/useSymptoms';
import { isoToLocalInput, localInputToISO } from '../../../lib/date';
import { Modal } from '../../../components/ui/Modal';
import { Field } from '../../../components/ui/Field';
import { Button } from '../../../components/ui/Button';
import { RangeSlider } from '../../../components/ui/RangeSlider';

type SymptomLogEditModalProps = {
  open: boolean;
  onClose: () => void;
  log: SymptomLogWithSymptom | null;
};

const INTENSITY_LABELS: Record<number, string> = {
  1: '1 - Muito leve',
  2: '2 - Leve',
  3: '3 - Moderado',
  4: '4 - Forte',
  5: '5 - Muito forte / Insuportável',
};

export function SymptomLogEditModal({
  open,
  onClose,
  log,
}: SymptomLogEditModalProps) {
  const [intensity, setIntensity] = useState<number>(3);
  const [loggedAt, setLoggedAt] = useState('');
  const [notes, setNotes] = useState('');

  const updateSymptomLog = useUpdateSymptomLog();

  useEffect(() => {
    if (!open || !log) return;
    setIntensity(log.intensity);
    setLoggedAt(isoToLocalInput(log.loggedAt));
    setNotes(log.notes ?? '');
  }, [open, log]);

  function handleSubmit(event: React.FormEvent) {
    event.preventDefault();
    if (!log) return;

    updateSymptomLog.mutate(
      {
        id: log.id,
        input: {
          subjectId: log.subjectId ?? undefined,
          symptomName: log.symptomName,
          intensity,
          loggedAt: localInputToISO(loggedAt),
          notes: notes.trim() || undefined,
        },
      },
      {
        onSuccess: onClose,
      },
    );
  }

  return (
    <Modal
      open={open}
      onClose={onClose}
      title={`Editar sintoma: ${log?.symptomName ?? ''}`}
    >
      <form onSubmit={handleSubmit} className="space-y-4">
        <div>
          <label className="mb-2 block text-sm font-medium text-slate-700 dark:text-slate-300">
            Intensidade (1 a 5)
          </label>
          <div className="space-y-2">
            <RangeSlider
              min={1}
              max={5}
              step={1}
              value={intensity}
              onChange={setIntensity}
            />
            <p className="text-center text-sm font-medium text-slate-700 dark:text-slate-300">
              {INTENSITY_LABELS[intensity]}
            </p>
          </div>
        </div>

        <Field
          id="symptom-edit-logged-at"
          label="Data e hora da ocorrência"
          type="datetime-local"
          value={loggedAt}
          onChange={(event) => setLoggedAt(event.target.value)}
          required
        />

        <div>
          <label
            htmlFor="symptom-edit-notes"
            className="mb-2 block text-sm font-medium text-slate-700 dark:text-slate-300"
          >
            Observações (opcional)
          </label>
          <textarea
            id="symptom-edit-notes"
            value={notes}
            onChange={(event) => setNotes(event.target.value)}
            rows={3}
            placeholder="ex: Piorou após o almoço..."
            className="w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm text-slate-700 outline-none focus:border-indigo-400 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200 dark:placeholder-slate-500"
          />
        </div>

        {updateSymptomLog.isError && (
          <p className="text-sm text-red-600">
            Erro ao atualizar: {updateSymptomLog.error.message}
          </p>
        )}

        <div className="flex justify-end gap-2">
          <Button type="button" variant="secondary" onClick={onClose}>
            Cancelar
          </Button>
          <Button type="submit" disabled={updateSymptomLog.isPending}>
            {updateSymptomLog.isPending ? 'Salvando...' : 'Salvar alterações'}
          </Button>
        </div>
      </form>
    </Modal>
  );
}
