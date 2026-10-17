import { useState, useEffect } from 'react';
import {
  DEFAULT_USER_ID,
  type Medication,
} from '@health-tracker/shared';
import { useCreateMedication, useUpdateMedication } from '../hooks/useMedications';
import { useFamily } from '../../family/hooks/useFamily';
import { useSubject } from '../../../contexts/SubjectContext';
import { Modal } from '../../../components/ui/Modal';
import { Field } from '../../../components/ui/Field';
import { Select } from '../../../components/ui/Select';
import { Button } from '../../../components/ui/Button';

type MedicationFormModalProps = {
  open: boolean;
  onClose: () => void;
  medication?: Medication | null;
};

export function MedicationFormModal({
  open,
  onClose,
  medication,
}: MedicationFormModalProps) {
  const isEditing = Boolean(medication);
  const { activeSubjectId } = useSubject();
  const { data: familyData } = useFamily();

  const createMedication = useCreateMedication();
  const updateMedication = useUpdateMedication();

  const [name, setName] = useState('');
  const [dosage, setDosage] = useState('');
  const [scheduledTime, setScheduledTime] = useState('08:00');
  const [dosesPerDay, setDosesPerDay] = useState(1);
  const [isAsNeeded, setIsAsNeeded] = useState(false);
  const [subjectId, setSubjectId] = useState('');

  useEffect(() => {
    if (open) {
      if (medication) {
        setName(medication.name);
        setDosage(medication.dosage);
        setScheduledTime(medication.scheduledTime || '08:00');
        setDosesPerDay(medication.dosesPerDay || 1);
        setIsAsNeeded(Boolean(medication.isAsNeeded));
        setSubjectId(medication.subjectId || DEFAULT_USER_ID);
      } else {
        setName('');
        setDosage('');
        setScheduledTime('08:00');
        setDosesPerDay(1);
        setIsAsNeeded(false);
        setSubjectId(activeSubjectId || DEFAULT_USER_ID);
      }
    }
  }, [open, medication, activeSubjectId]);

  function resetAndClose() {
    setName('');
    setDosage('');
    setScheduledTime('08:00');
    setDosesPerDay(1);
    setIsAsNeeded(false);
    setSubjectId('');
    onClose();
  }

  function handleSubmit(event: React.FormEvent) {
    event.preventDefault();
    if (!name.trim() || !dosage.trim()) return;

    const payload = {
      name: name.trim(),
      dosage: dosage.trim(),
      scheduledTime: isAsNeeded ? '' : scheduledTime,
      dosesPerDay: isAsNeeded ? 1 : dosesPerDay,
      isAsNeeded,
      subjectId: subjectId || activeSubjectId || DEFAULT_USER_ID,
    };

    if (isEditing && medication) {
      updateMedication.mutate(
        { id: medication.id, input: payload },
        { onSuccess: resetAndClose },
      );
    } else {
      createMedication.mutate(payload, { onSuccess: resetAndClose });
    }
  }

  const isPending = createMedication.isPending || updateMedication.isPending;
  const isError = createMedication.isError || updateMedication.isError;
  const errorMessage =
    createMedication.error?.message || updateMedication.error?.message;

  return (
    <Modal
      open={open}
      onClose={resetAndClose}
      title={isEditing ? 'Editar medicamento' : 'Novo medicamento'}
    >
      <form onSubmit={handleSubmit} className="space-y-4">
        {familyData && (familyData.members.length > 0 || familyData.dependents.length > 0) && (
          <Select
            id="medication-subject"
            label="Paciente / Quem toma"
            value={subjectId}
            onChange={(event) => setSubjectId(event.target.value)}
            required
          >
            {familyData.members.map((member) => (
              <option key={member.id} value={member.id}>
                👤 {member.name} {member.id === DEFAULT_USER_ID ? '(Padrão)' : ''}
              </option>
            ))}
            {familyData.dependents.map((dep) => (
              <option key={dep.id} value={dep.id}>
                {dep.type === 'pet' ? '🐾' : '👶'} {dep.name} ({dep.type === 'pet' ? 'Pet' : 'Criança'})
              </option>
            ))}
          </Select>
        )}

        <Field
          id="medication-name"
          label="Nome"
          value={name}
          onChange={(event) => setName(event.target.value)}
          placeholder="ex: Lítio"
          required
        />
        <Field
          id="medication-dosage"
          label="Dosagem"
          value={dosage}
          onChange={(event) => setDosage(event.target.value)}
          placeholder="ex: 300mg, 2x ao dia"
          required
        />
        <div className="flex items-start gap-2.5 rounded-lg border border-slate-200 bg-slate-50 p-3 dark:border-slate-800 dark:bg-slate-900/40">
          <input
            id="medication-as-needed"
            type="checkbox"
            checked={isAsNeeded}
            onChange={(e) => setIsAsNeeded(e.target.checked)}
            className="mt-0.5 h-4 w-4 rounded border-slate-300 text-indigo-600 focus:ring-indigo-500 dark:border-slate-700 dark:bg-slate-800"
          />
          <label htmlFor="medication-as-needed" className="cursor-pointer text-xs text-slate-700 dark:text-slate-300">
            <span className="block text-sm font-semibold text-slate-800 dark:text-slate-200">
              Medicamento de crise / SOS (uso sob demanda)
            </span>
            Não gera cobrança de pendência diária obrigatória na rotina.
          </label>
        </div>

        {!isAsNeeded ? (
          <>
            <Field
              id="medication-time"
              label="Horário recomendado"
              type="time"
              value={scheduledTime}
              onChange={(event) => setScheduledTime(event.target.value)}
              required
            />
            <Field
              id="medication-doses"
              label="Doses por dia"
              type="number"
              min="1"
              value={dosesPerDay}
              onChange={(event) => setDosesPerDay(Number(event.target.value))}
              required
            />
          </>
        ) : null}

        {isError && (
          <p className="text-sm text-red-600">
            Erro ao salvar: {errorMessage}
          </p>
        )}

        <div className="flex justify-end gap-2">
          <Button type="button" variant="secondary" onClick={resetAndClose}>
            Cancelar
          </Button>
          <Button type="submit" disabled={isPending}>
            {isPending ? 'Salvando...' : 'Salvar'}
          </Button>
        </div>
      </form>
    </Modal>
  );
}
