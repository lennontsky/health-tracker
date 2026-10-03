import { useEffect, useState } from 'react';
import type { MedicationLog } from '@health-tracker/shared';
import { useUpdateMedicationLog } from '../hooks/useMedications';
import { isoToLocalInput, localInputToISO } from '../../../lib/date';
import { Modal } from '../../../components/ui/Modal';
import { Field } from '../../../components/ui/Field';
import { Button } from '../../../components/ui/Button';

type MedicationLogEditModalProps = {
  open: boolean;
  onClose: () => void;
  log: MedicationLog | null;
  medicationName?: string;
};

export function MedicationLogEditModal({
  open,
  onClose,
  log,
  medicationName,
}: MedicationLogEditModalProps) {
  const [takenAt, setTakenAt] = useState('');
  const [notes, setNotes] = useState('');

  const updateLog = useUpdateMedicationLog();

  useEffect(() => {
    if (!open || !log) return;
    setTakenAt(isoToLocalInput(log.takenAt));
    setNotes(log.notes ?? '');
  }, [open, log]);

  function handleSubmit(event: React.FormEvent) {
    event.preventDefault();
    if (!log) return;

    updateLog.mutate(
      {
        id: log.id,
        input: {
          takenAt: localInputToISO(takenAt),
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
      title={`Editar tomada: ${medicationName ?? 'Medicamento'}`}
    >
      <form onSubmit={handleSubmit} className="space-y-4">
        <Field
          id="medication-log-taken-at"
          label="Data e hora da tomada"
          type="datetime-local"
          value={takenAt}
          onChange={(event) => setTakenAt(event.target.value)}
          required
        />

        <div>
          <label
            htmlFor="medication-log-notes"
            className="mb-2 block text-sm font-medium text-slate-700 dark:text-slate-300"
          >
            Observações (opcional)
          </label>
          <textarea
            id="medication-log-notes"
            value={notes}
            onChange={(event) => setNotes(event.target.value)}
            rows={3}
            placeholder="ex: Tomado em jejum, com alimentos..."
            className="w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm text-slate-700 outline-none focus:border-indigo-400 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200 dark:placeholder-slate-500"
          />
        </div>

        {updateLog.isError && (
          <p className="text-sm text-red-600">
            Erro ao atualizar: {updateLog.error.message}
          </p>
        )}

        <div className="flex justify-end gap-2">
          <Button type="button" variant="secondary" onClick={onClose}>
            Cancelar
          </Button>
          <Button type="submit" disabled={updateLog.isPending}>
            {updateLog.isPending ? 'Salvando...' : 'Salvar alterações'}
          </Button>
        </div>
      </form>
    </Modal>
  );
}
