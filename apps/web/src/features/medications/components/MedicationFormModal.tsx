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
  const [subjectId, setSubjectId] = useState('');

  useEffect(() => {
    if (open) {
      if (medication) {
        setName(medication.name);
        setDosage(medication.dosage);
        setScheduledTime(medication.scheduledTime);
        setDosesPerDay(medication.dosesPerDay);
        setSubjectId(medication.subjectId || DEFAULT_USER_ID);
      } else {
        setName('');
        setDosage('');
        setScheduledTime('08:00');
        setDosesPerDay(1);
        setSubjectId(activeSubjectId || DEFAULT_USER_ID);
      }
    }
  }, [open, medication, activeSubjectId]);

  function resetAndClose() {
    setName('');
    setDosage('');
    setScheduledTime('08:00');
    setDosesPerDay(1);
    setSubjectId('');
    onClose();
  }

  function handleSubmit(event: React.FormEvent) {
    event.preventDefault();
    if (!name.trim() || !dosage.trim()) return;

    const payload = {
      name: name.trim(),
      dosage: dosage.trim(),
      scheduledTime,
      dosesPerDay,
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
