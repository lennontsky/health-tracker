import { useEffect } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import type { Member } from '@health-tracker/shared';
import { memberInputSchema } from '@health-tracker/shared';
import { z } from 'zod';
import { Modal } from '../../../components/ui/Modal';
import { Field } from '../../../components/ui/Field';
import { Select } from '../../../components/ui/Select';
import { Button } from '../../../components/ui/Button';
import { useCreateMember, useUpdateMember } from '../hooks/useFamily';

type MemberFormData = z.infer<typeof memberInputSchema>;

type MemberFormModalProps = {
  open: boolean;
  onClose: () => void;
  member?: Member | null;
};

export function MemberFormModal({ open, onClose, member }: MemberFormModalProps) {
  const isEditing = Boolean(member);
  const createMember = useCreateMember();
  const updateMember = useUpdateMember();

  const {
    register,
    handleSubmit,
    reset,
    formState: { errors, isSubmitting },
  } = useForm<MemberFormData>({
    resolver: zodResolver(memberInputSchema),
    defaultValues: {
      name: '',
      role: 'member',
    },
  });

  useEffect(() => {
    if (open) {
      if (member) {
        reset({
          name: member.name,
          role: member.role,
        });
      } else {
        reset({
          name: '',
          role: 'member',
        });
      }
    }
  }, [open, member, reset]);

  const onSubmit = async (data: MemberFormData) => {
    try {
      if (isEditing && member) {
        await updateMember.mutateAsync({ id: member.id, data });
      } else {
        await createMember.mutateAsync(data);
      }
      onClose();
    } catch (error) {
      console.error('Failed to save member', error);
    }
  };

  const isPending = createMember.isPending || updateMember.isPending || isSubmitting;
  const submitError = createMember.error || updateMember.error;

  return (
    <Modal
      open={open}
      onClose={onClose}
      title={isEditing ? 'Editar Membro' : 'Novo Membro'}
    >
      <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
        <div>
          <Field
            id="member-name"
            label="Nome"
            placeholder="Nome do membro"
            {...register('name')}
          />
          {errors.name?.message && (
            <p className="mt-1 text-xs text-red-500">{errors.name.message}</p>
          )}
        </div>

        <div>
          <Select
            id="member-role"
            label="Papel"
            {...register('role')}
          >
            <option value="member">Membro (Comum)</option>
            <option value="admin">Administrador</option>
          </Select>
          {errors.role?.message && (
            <p className="mt-1 text-xs text-red-500">{errors.role.message}</p>
          )}
          <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
            Administradores podem gerenciar configurações e outros membros da família.
          </p>
        </div>

        {submitError && (
          <p className="text-sm text-red-600">Erro ao salvar membro.</p>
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
