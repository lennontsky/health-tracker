import { useEffect } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import type { Dependent } from '@health-tracker/shared';
import { dependentInputSchema } from '@health-tracker/shared';
import { z } from 'zod';
import { Modal } from '../../../components/ui/Modal';
import { Field } from '../../../components/ui/Field';
import { Select } from '../../../components/ui/Select';
import { Button } from '../../../components/ui/Button';
import { useCreateDependent, useUpdateDependent } from '../hooks/useFamily';

type DependentFormData = z.infer<typeof dependentInputSchema>;

type DependentFormModalProps = {
  open: boolean;
  onClose: () => void;
  dependent?: Dependent | null;
};

export function DependentFormModal({ open, onClose, dependent }: DependentFormModalProps) {
  const isEditing = Boolean(dependent);
  const createDependent = useCreateDependent();
  const updateDependent = useUpdateDependent();

  const {
    register,
    handleSubmit,
    reset,
    formState: { errors, isSubmitting },
  } = useForm<DependentFormData>({
    resolver: zodResolver(dependentInputSchema),
    defaultValues: {
      name: '',
      type: 'child',
    },
  });

  useEffect(() => {
    if (open) {
      if (dependent) {
        reset({
          name: dependent.name,
          type: dependent.type,
        });
      } else {
        reset({
          name: '',
          type: 'child',
        });
      }
    }
  }, [open, dependent, reset]);

  const onSubmit = async (data: DependentFormData) => {
    try {
      if (isEditing && dependent) {
        await updateDependent.mutateAsync({ id: dependent.id, data });
      } else {
        await createDependent.mutateAsync(data);
      }
      onClose();
    } catch (error) {
      console.error('Failed to save dependent', error);
    }
  };

  const isPending = createDependent.isPending || updateDependent.isPending || isSubmitting;
  const submitError = createDependent.error || updateDependent.error;

  return (
    <Modal
      open={open}
      onClose={onClose}
      title={isEditing ? 'Editar Dependente' : 'Novo Dependente'}
    >
      <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
        <div>
          <Field
            id="dependent-name"
            label="Nome"
            placeholder="Nome do dependente"
            {...register('name')}
          />
          {errors.name?.message && (
            <p className="mt-1 text-xs text-red-500">{errors.name.message}</p>
          )}
        </div>

        <div>
          <Select
            id="dependent-type"
            label="Tipo"
            {...register('type')}
          >
            <option value="child">Criança / Filho(a)</option>
            <option value="pet">Pet / Animal de Estimação</option>
          </Select>
          {errors.type?.message && (
            <p className="mt-1 text-xs text-red-500">{errors.type.message}</p>
          )}
        </div>

        {submitError && (
          <p className="text-sm text-red-600">Erro ao salvar dependente.</p>
        )}

        <div className="flex justify-end gap-2">
          <Button type="button" variant="secondary" onClick={onClose}>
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
