import { useState } from 'react';
import { useCreateSymptom } from '../hooks/useSymptoms';
import { Modal } from '../../../components/ui/Modal';
import { Field } from '../../../components/ui/Field';
import { Button } from '../../../components/ui/Button';

type SymptomCatalogModalProps = {
  open: boolean;
  onClose: () => void;
  onCreated?: (symptomName: string) => void;
};

export function SymptomCatalogModal({
  open,
  onClose,
  onCreated,
}: SymptomCatalogModalProps) {
  const [name, setName] = useState('');
  const createSymptom = useCreateSymptom();

  function resetAndClose() {
    setName('');
    onClose();
  }

  function handleSubmit(event: React.FormEvent) {
    event.preventDefault();
    const trimmedName = name.trim();
    if (!trimmedName) return;

    createSymptom.mutate(
      { name: trimmedName },
      {
        onSuccess: (created) => {
          onCreated?.(created?.name ?? trimmedName);
          resetAndClose();
        },
      },
    );
  }

  return (
    <Modal open={open} onClose={resetAndClose} title="Novo sintoma no catálogo">
      <form onSubmit={handleSubmit} className="space-y-4">
        <Field
          id="symptom-name"
          label="Nome"
          value={name}
          onChange={(event) => setName(event.target.value)}
          placeholder="ex: Enxaqueca, Enjoo, Tontura"
          required
        />

        {createSymptom.isError && (
          <p className="text-sm text-red-600">
            Erro ao salvar: {createSymptom.error.message}
          </p>
        )}

        <div className="flex justify-end gap-2">
          <Button type="button" variant="secondary" onClick={resetAndClose}>
            Cancelar
          </Button>
          <Button type="submit" disabled={createSymptom.isPending}>
            {createSymptom.isPending ? 'Salvando...' : 'Salvar'}
          </Button>
        </div>
      </form>
    </Modal>
  );
}
