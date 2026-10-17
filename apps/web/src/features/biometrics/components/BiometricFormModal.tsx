import { useEffect, useState, type FormEvent } from 'react';
import { biometricLogSchema } from '@health-tracker/shared';
import { Modal } from '../../../components/ui/Modal';
import { Button } from '../../../components/ui/Button';
import { localInputToISO, nowForLocalInput } from '../../../lib/date';
import { useCreateBiometricLog } from '../hooks/useBiometrics';

type BiometricFormModalProps = {
  open: boolean;
  onClose: () => void;
  subjectId: string;
};

export function BiometricFormModal({
  open,
  onClose,
  subjectId,
}: BiometricFormModalProps) {
  const createBiometricLog = useCreateBiometricLog();

  const [weight, setWeight] = useState('');
  const [height, setHeight] = useState('');
  const [loggedAt, setLoggedAt] = useState(() => nowForLocalInput());
  const [notes, setNotes] = useState('');
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  useEffect(() => {
    if (open) {
      setWeight('');
      setHeight('');
      setLoggedAt(nowForLocalInput());
      setNotes('');
      setErrorMessage(null);
    }
  }, [open]);

  function handleSubmit(e: FormEvent) {
    e.preventDefault();
    setErrorMessage(null);

    const parsedWeight = weight.trim() !== '' ? Number(weight) : undefined;
    const parsedHeight = height.trim() !== '' ? Number(height) : undefined;

    const payload = {
      subjectId,
      weight: parsedWeight,
      height: parsedHeight,
      loggedAt: loggedAt ? localInputToISO(loggedAt) : undefined,
      notes: notes.trim() || undefined,
    };

    const validation = biometricLogSchema.safeParse(payload);
    if (!validation.success) {
      const firstError =
        validation.error.errors[0]?.message ??
        'Informe ao menos o peso ou a altura com valores válidos.';
      setErrorMessage(firstError);
      return;
    }

    createBiometricLog.mutate(validation.data, {
      onSuccess: () => {
        onClose();
      },
      onError: (err) => {
        setErrorMessage(
          err instanceof Error ? err.message : 'Erro ao registrar biometria.',
        );
      },
    });
  }

  return (
    <Modal open={open} onClose={onClose} title="Novo Registro Biométrico">
      <form onSubmit={handleSubmit} className="space-y-4">
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <div>
            <label
              htmlFor="biometric-weight"
              className="mb-1.5 block text-xs font-medium text-slate-600 dark:text-slate-300"
            >
              Peso (kg)
            </label>
            <input
              id="biometric-weight"
              type="number"
              step="0.1"
              min="0.01"
              value={weight}
              onChange={(e) => setWeight(e.target.value)}
              placeholder="Ex: 68.5"
              className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm text-slate-800 focus:border-indigo-500 focus:outline-none dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100"
            />
          </div>

          <div>
            <label
              htmlFor="biometric-height"
              className="mb-1.5 block text-xs font-medium text-slate-600 dark:text-slate-300"
            >
              Altura (cm)
            </label>
            <input
              id="biometric-height"
              type="number"
              step="0.1"
              min="0.01"
              value={height}
              onChange={(e) => setHeight(e.target.value)}
              placeholder="Ex: 165"
              className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm text-slate-800 focus:border-indigo-500 focus:outline-none dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100"
            />
          </div>
        </div>

        <div>
          <label
            htmlFor="biometric-logged-at"
            className="mb-1.5 block text-xs font-medium text-slate-600 dark:text-slate-300"
          >
            Data e Hora da Medição
          </label>
          <input
            id="biometric-logged-at"
            type="datetime-local"
            value={loggedAt}
            onChange={(e) => setLoggedAt(e.target.value)}
            required
            className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm text-slate-800 focus:border-indigo-500 focus:outline-none dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100"
          />
        </div>

        <div>
          <label
            htmlFor="biometric-notes"
            className="mb-1.5 block text-xs font-medium text-slate-600 dark:text-slate-300"
          >
            Observações (opcional)
          </label>
          <textarea
            id="biometric-notes"
            rows={2}
            value={notes}
            onChange={(e) => setNotes(e.target.value)}
            placeholder="Ex: Em jejum, avaliação pediátrica/veterinária..."
            className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm text-slate-800 focus:border-indigo-500 focus:outline-none dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100"
          />
        </div>

        {errorMessage && (
          <p className="text-xs font-medium text-red-600 dark:text-red-400">
            {errorMessage}
          </p>
        )}

        <div className="flex justify-end gap-2 pt-1">
          <Button type="button" variant="ghost" onClick={onClose}>
            Cancelar
          </Button>
          <Button type="submit" disabled={createBiometricLog.isPending}>
            {createBiometricLog.isPending ? 'Salvando...' : 'Salvar Medição'}
          </Button>
        </div>
      </form>
    </Modal>
  );
}
