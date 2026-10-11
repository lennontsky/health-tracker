import { useEffect, useRef, useState } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import type { Member } from '@health-tracker/shared';
import { memberInputSchema } from '@health-tracker/shared';
import { z } from 'zod';
import { Camera, Upload, Trash2 } from 'lucide-react';
import { Modal } from '../../../components/ui/Modal';
import { Field } from '../../../components/ui/Field';
import { Select } from '../../../components/ui/Select';
import { Button } from '../../../components/ui/Button';
import { UserAvatar } from '../../../components/ui/UserAvatar';
import { CameraCapture } from './CameraCapture';
import {
  useCreateMember,
  useUpdateMember,
  useUploadMemberAvatar,
  useRemoveMemberAvatar,
} from '../hooks/useFamily';

type MemberFormData = z.infer<typeof memberInputSchema>;

type MemberFormModalProps = {
  open: boolean;
  onClose: () => void;
  member?: Member | null;
};

const ALLOWED_IMAGE_TYPES = new Set([
  'image/jpeg',
  'image/png',
  'image/webp',
  'image/gif',
]);

export function MemberFormModal({ open, onClose, member }: MemberFormModalProps) {
  const isEditing = Boolean(member);
  const createMember = useCreateMember();
  const updateMember = useUpdateMember();
  const uploadAvatar = useUploadMemberAvatar();
  const removeAvatar = useRemoveMemberAvatar();

  const fileInputRef = useRef<HTMLInputElement>(null);

  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [previewUrl, setPreviewUrl] = useState<string | null>(null);
  const [removeAvatarRequested, setRemoveAvatarRequested] = useState(false);
  const [fileError, setFileError] = useState<string | null>(null);
  const [isCameraOpen, setIsCameraOpen] = useState(false);

  const {
    register,
    handleSubmit,
    reset,
    watch,
    formState: { errors, isSubmitting },
  } = useForm<MemberFormData>({
    resolver: zodResolver(memberInputSchema),
    defaultValues: {
      name: '',
      role: 'member',
    },
  });

  const watchedName = watch('name');

  useEffect(() => {
    if (open) {
      setSelectedFile(null);
      setRemoveAvatarRequested(false);
      setFileError(null);
      setIsCameraOpen(false);
      if (previewUrl) {
        URL.revokeObjectURL(previewUrl);
        setPreviewUrl(null);
      }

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

  useEffect(() => {
    return () => {
      if (previewUrl) {
        URL.revokeObjectURL(previewUrl);
      }
    };
  }, [previewUrl]);

  const handleFileChange = (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (!file) return;

    if (!ALLOWED_IMAGE_TYPES.has(file.type)) {
      setFileError('Formato inválido. Use JPEG, PNG, WebP ou GIF.');
      event.target.value = '';
      return;
    }

    if (file.size > 10 * 1024 * 1024) {
      setFileError('Arquivo muito grande. O limite máximo é 10MB.');
      event.target.value = '';
      return;
    }

    if (previewUrl) {
      URL.revokeObjectURL(previewUrl);
    }

    const objectUrl = URL.createObjectURL(file);
    setPreviewUrl(objectUrl);
    setSelectedFile(file);
    setRemoveAvatarRequested(false);
    setFileError(null);
    event.target.value = '';
  };

  const handleCameraCapture = (file: File) => {
    if (previewUrl) {
      URL.revokeObjectURL(previewUrl);
    }
    const objectUrl = URL.createObjectURL(file);
    setPreviewUrl(objectUrl);
    setSelectedFile(file);
    setRemoveAvatarRequested(false);
    setFileError(null);
    setIsCameraOpen(false);
  };

  const handleRemoveAvatar = () => {
    if (previewUrl) {
      URL.revokeObjectURL(previewUrl);
      setPreviewUrl(null);
    }
    setSelectedFile(null);
    setRemoveAvatarRequested(true);
    setFileError(null);
  };

  const onSubmit = async (data: MemberFormData) => {
    try {
      if (isEditing && member) {
        await updateMember.mutateAsync({ id: member.id, data });

        if (selectedFile) {
          await uploadAvatar.mutateAsync({ id: member.id, file: selectedFile });
        } else if (removeAvatarRequested && member.avatarUrl) {
          await removeAvatar.mutateAsync(member.id);
        }
      } else {
        const created = await createMember.mutateAsync(data);
        if (selectedFile && created?.id) {
          await uploadAvatar.mutateAsync({ id: created.id, file: selectedFile });
        }
      }
      onClose();
    } catch (error) {
      console.error('Failed to save member', error);
    }
  };

  const isPending =
    createMember.isPending ||
    updateMember.isPending ||
    uploadAvatar.isPending ||
    removeAvatar.isPending ||
    isSubmitting;

  const submitError =
    createMember.error ||
    updateMember.error ||
    uploadAvatar.error ||
    removeAvatar.error;

  const currentAvatarToDisplay = previewUrl
    ? previewUrl
    : removeAvatarRequested
    ? null
    : member?.avatarUrl ?? null;

  return (
    <Modal
      open={open}
      onClose={onClose}
      title={isEditing ? 'Editar Membro' : 'Novo Membro'}
    >
      <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
        {/* Seção de Avatar */}
        {isCameraOpen ? (
          <CameraCapture
            onCapture={handleCameraCapture}
            onClose={() => setIsCameraOpen(false)}
          />
        ) : (
          <div className="flex flex-col sm:flex-row items-center gap-4 rounded-xl border border-slate-200/80 bg-slate-50/70 p-3.5 dark:border-slate-800 dark:bg-slate-900/50">
            <UserAvatar
              name={watchedName || (isEditing ? member?.name : 'Membro')}
              avatarUrl={currentAvatarToDisplay}
              size="xl"
            />

            <div className="flex flex-col gap-1.5 w-full text-center sm:text-left">
              <div>
                <p className="text-xs font-semibold text-slate-800 dark:text-slate-200">
                  Foto de Perfil
                </p>
                <p className="text-[11px] text-slate-500 dark:text-slate-400">
                  Personalize a foto do membro para o mural da família.
                </p>
              </div>

              <div className="flex flex-wrap items-center justify-center sm:justify-start gap-2 pt-1">
                <input
                  ref={fileInputRef}
                  type="file"
                  accept="image/jpeg,image/png,image/webp,image/gif"
                  onChange={handleFileChange}
                  className="hidden"
                  data-testid="avatar-file-input"
                />

                <Button
                  type="button"
                  variant="secondary"
                  onClick={() => fileInputRef.current?.click()}
                  className="px-2.5 py-1 text-xs"
                >
                  <Upload className="h-3.5 w-3.5 mr-1" />
                  Carregar foto
                </Button>

                <Button
                  type="button"
                  variant="secondary"
                  onClick={() => setIsCameraOpen(true)}
                  className="px-2.5 py-1 text-xs"
                >
                  <Camera className="h-3.5 w-3.5 mr-1" />
                  Tirar foto
                </Button>

                {(currentAvatarToDisplay || selectedFile) && (
                  <Button
                    type="button"
                    variant="danger"
                    onClick={handleRemoveAvatar}
                    className="px-2.5 py-1 text-xs"
                  >
                    <Trash2 className="h-3.5 w-3.5 mr-1" />
                    Remover
                  </Button>
                )}
              </div>

              {fileError && <p className="text-xs text-red-500 mt-1">{fileError}</p>}
            </div>
          </div>
        )}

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
