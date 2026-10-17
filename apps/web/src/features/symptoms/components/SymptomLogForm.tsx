import { useEffect, useState } from 'react';
import { useSymptoms, useCreateSymptomLog } from '../hooks/useSymptoms';
import { useMedicationLogs, useMedications } from '../../medications/hooks/useMedications';
import { formatDateTime } from '../../../lib/date';
import { Card } from '../../../components/ui/Card';
import { Select } from '../../../components/ui/Select';
import { Button } from '../../../components/ui/Button';
import { RangeSlider } from '../../../components/ui/RangeSlider';

const INTENSITY_LABELS: Record<number, string> = {
  1: 'Leve',
  2: 'Moderado',
  3: 'Incômodo',
  4: 'Forte',
  5: 'Severo',
};

type SymptomLogFormProps = {
  onSuccess?: () => void;
  unstyled?: boolean;
  selectedSymptomName?: string;
  onSymptomNameChange?: (symptomName: string) => void;
};

export function SymptomLogForm({
  onSuccess,
  unstyled = false,
  selectedSymptomName,
  onSymptomNameChange,
}: SymptomLogFormProps = {}) {
  const { data: symptoms } = useSymptoms();
  const { data: medicationLogs } = useMedicationLogs();
  const { data: medications } = useMedications();

  const [symptomName, setSymptomName] = useState(selectedSymptomName ?? '');
  const [intensity, setIntensity] = useState(3);
  const [medicationLogId, setMedicationLogId] = useState('');
  const [notes, setNotes] = useState('');

  const createSymptomLog = useCreateSymptomLog();

  useEffect(() => {
    if (selectedSymptomName !== undefined && selectedSymptomName !== symptomName) {
      setSymptomName(selectedSymptomName);
    }
  }, [selectedSymptomName]);

  useEffect(() => {
    if (!symptoms) return;
    if (symptoms.length === 0) {
      if (symptomName !== '') {
        setSymptomName('');
        onSymptomNameChange?.('');
      }
      return;
    }

    const exists = symptoms.some((symptom) => symptom.name === symptomName);
    if (!exists) {
      const defaultName = symptoms[0].name;
      setSymptomName(defaultName);
      onSymptomNameChange?.(defaultName);
    }
  }, [symptoms]);

  const medicationNameById = new Map(
    medications?.map((medication) => [medication.id, medication.name]) ?? [],
  );

  function handleSymptomSelectChange(nextName: string) {
    setSymptomName(nextName);
    onSymptomNameChange?.(nextName);
  }

  function resetForm() {
    const defaultName = symptoms?.[0]?.name ?? '';
    setSymptomName(defaultName);
    onSymptomNameChange?.(defaultName);
    setIntensity(3);
    setMedicationLogId('');
    setNotes('');
  }

  function handleSubmit(event: React.FormEvent) {
    event.preventDefault();
    if (!symptomName) return;

    createSymptomLog.mutate(
      {
        symptomName,
        intensity,
        medicationLogId: medicationLogId || undefined,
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

  const hasSymptoms = (symptoms?.length ?? 0) > 0;

  const content = (
    <form onSubmit={handleSubmit} className="space-y-4">
      <Select
        id="symptom-select"
        label="Sintoma"
        value={symptomName}
        onChange={(event) => handleSymptomSelectChange(event.target.value)}
        required
        disabled={!hasSymptoms}
      >
        <option value="" disabled>
          {hasSymptoms ? 'Selecione um sintoma' : 'Cadastre um sintoma primeiro'}
        </option>
        {symptoms?.map((symptom) => (
          <option key={symptom.id} value={symptom.name}>
            {symptom.name}
          </option>
        ))}
      </Select>

      <div>
        <label className="mb-2 block text-sm font-medium text-slate-700 dark:text-slate-300">
          Intensidade: {intensity} ({INTENSITY_LABELS[intensity]})
        </label>
        <RangeSlider
          min={1}
          max={5}
          step={1}
          value={intensity}
          onChange={setIntensity}
        />
        <div className="mt-1 flex justify-between text-xs text-slate-400 dark:text-slate-500">
          <span>1 · Leve</span>
          <span>5 · Severo</span>
        </div>
      </div>

      <Select
        id="medication-log-select"
        label="Vincular a uma tomada de medicamento (opcional)"
        value={medicationLogId}
        onChange={(event) => setMedicationLogId(event.target.value)}
      >
        <option value="">Nenhuma</option>
        {medicationLogs?.map((log) => (
          <option key={log.id} value={log.id}>
            {medicationNameById.get(log.medicationId) ?? 'Medicamento'} ·{' '}
            {formatDateTime(log.takenAt)}
          </option>
        ))}
      </Select>

      <div>
        <label htmlFor="symptom-notes" className="mb-2 block text-sm font-medium text-slate-700 dark:text-slate-300">
          Observações (opcional)
        </label>
        <textarea
          id="symptom-notes"
          value={notes}
          onChange={(event) => setNotes(event.target.value)}
          rows={3}
          placeholder="Detalhes sobre a ocorrência..."
          className="w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm text-slate-700 outline-none focus:border-indigo-400 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100 dark:placeholder:text-slate-500 dark:focus:border-indigo-500"
        />
      </div>

      {createSymptomLog.isError && (
        <p className="text-sm text-red-600">
          Erro ao salvar: {createSymptomLog.error.message}
        </p>
      )}

      <Button type="submit" disabled={!symptomName || createSymptomLog.isPending}>
        {createSymptomLog.isPending ? 'Salvando...' : 'Registrar ocorrência'}
      </Button>
    </form>
  );

  if (unstyled) {
    return content;
  }

  return <Card>{content}</Card>;
}
