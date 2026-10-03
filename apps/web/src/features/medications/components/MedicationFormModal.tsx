import { useState } from 'react';
import { useCreateMedication } from '../hooks/useMedications';
import { Modal } from '../../../components/ui/Modal';
import { Field } from '../../../components/ui/Field';
import { Button } from '../../../components/ui/Button';

type MedicationFormModalProps = {
  open: boolean;
  onClose: () => void;
};

export function MedicationFormModal({ open, onClose }: MedicationFormModalProps) {
  const [name, setName] = useState('');
  const [dosage, setDosage] = useState('');
  const [scheduledTime, setScheduledTime] = useState('08:00');
  const [dosesPerDay, setDosesPerDay] = useState(1);

  const createMedication = useCreateMedication();

  function resetAndClose() {
    setName('');
    setDosage('');
    setScheduledTime('08:00');
    setDosesPerDay(1);
    onClose();
  }

  function handleSubmit(event: React.FormEvent) {
    event.preventDefault();
    if (!name.trim() || !dosage.trim()) return;

    createMedication.mutate(
      { name: name.trim(), dosage: dosage.trim(), scheduledTime, dosesPerDay },
      { onSuccess: resetAndClose },
    );
  }

  return (
    <Modal open={open} onClose={resetAndClose} title="Novo medicamento">
      <form onSubmit={handleSubmit} className="space-y-4">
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

        {createMedication.isError && (
          <p className="text-sm text-red-600">
            Erro ao salvar: {createMedication.error.message}
          </p>
        )}

        <div className="flex justify-end gap-2">
          <Button type="button" variant="secondary" onClick={resetAndClose}>
            Cancelar
          </Button>
          <Button type="submit" disabled={createMedication.isPending}>
            {createMedication.isPending ? 'Salvando...' : 'Salvar'}
          </Button>
        </div>
      </form>
    </Modal>
  );
}
