import { useState, useEffect, useRef } from 'react';
import { Modal } from '../ui/Modal';
import { TagSelector } from './TagSelector';
import { RecurrenceSelector } from './RecurrenceSelector';
import { RecurrenceActionDialog } from './RecurrenceActionDialog';
import {
  useCreateEvent,
  useUpdateEvent,
  useDeleteEvent,
  useTags,
  useUploadEventPhoto,
} from '../../hooks/use-calendar';
import { CameraCapture } from '../../features/family/components/CameraCapture';
import { isoToLocalInput, localInputToISO } from '../../lib/date';
import {
  EXERCISE_CATEGORIES,
  DEFAULT_EXERCISE_CATEGORY_ID,
} from '@health-tracker/shared';
import type {
  CalendarFeedItem,
  CalendarEvent,
  RecurrenceRule,
  RecurrenceScope,
  UpdateEventInput,
  Tag,
} from '@health-tracker/shared';
import { Camera, Dumbbell, Trash2, Upload, CheckCircle2 } from 'lucide-react';
import { ListFormModal } from '../../features/lists/components/ListFormModal';
import { useCreateList } from '../../features/lists/hooks/useLists';

type EventFormModalProps = {
  open: boolean;
  onClose: () => void;
  initialDate?: Date;
  initialStartTime?: string;
  initialEndTime?: string;
  initialTagId?: string | null;
  initialActivityCategoryId?: string | null;
  itemToEdit?: CalendarFeedItem | null;
  duplicateItem?: CalendarFeedItem | null;
};

export function EventFormModal({
  open,
  onClose,
  initialDate,
  initialStartTime,
  initialEndTime,
  initialTagId,
  initialActivityCategoryId,
  itemToEdit,
  duplicateItem,
}: EventFormModalProps) {
  const isEditing = Boolean(itemToEdit && itemToEdit.type === 'event');
  const createEventMutation = useCreateEvent();
  const updateEventMutation = useUpdateEvent();
  const deleteEventMutation = useDeleteEvent();
  const uploadPhotoMutation = useUploadEventPhoto();
  const createListMutation = useCreateList();
  const { data: tags = [] } = useTags();

  const [suggestedEvent, setSuggestedEvent] = useState<{ id: string; title: string } | null>(null);
  const [isListModalOpen, setIsListModalOpen] = useState(false);

  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [location, setLocation] = useState('');
  const [isAllDay, setIsAllDay] = useState(false);
  const [startTimeLocal, setStartTimeLocal] = useState('');
  const [endTimeLocal, setEndTimeLocal] = useState('');
  const [tagId, setTagId] = useState<string | null>(null);
  const [recurrence, setRecurrence] = useState<RecurrenceRule | null>(null);

  const [activityCategoryId, setActivityCategoryId] = useState<string>(DEFAULT_EXERCISE_CATEGORY_ID);
  const [photoUrl, setPhotoUrl] = useState<string | null>(null);
  const [isCameraOpen, setIsCameraOpen] = useState(false);
  const [uploadError, setUploadError] = useState<string | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const [formError, setFormError] = useState<string | null>(null);
  const [isScopeDialogOpen, setIsScopeDialogOpen] = useState(false);
  const [isDeleteScopeDialogOpen, setIsDeleteScopeDialogOpen] = useState(false);
  const [pendingPayload, setPendingPayload] = useState<UpdateEventInput | null>(null);

  const selectedTag =
    tags.find((t: Tag) => t.id === tagId) ||
    (itemToEdit?.tagId === tagId ? itemToEdit?.tag : null) ||
    (duplicateItem?.tagId === tagId ? duplicateItem?.tag : null);

  const isExerciseTag = Boolean(
    selectedTag &&
    selectedTag.name
      .trim()
      .toLowerCase()
      .normalize('NFD')
      .replace(/[\u0300-\u036f]/g, '') === 'exercicio'
  );

  // Inicializa o formulário ao abrir
  useEffect(() => {
    if (!open) return;
    setFormError(null);
    setIsScopeDialogOpen(false);
    setPendingPayload(null);
    setIsCameraOpen(false);
    setUploadError(null);
    setSuggestedEvent(null);
    setIsListModalOpen(false);

    if (itemToEdit && itemToEdit.type === 'event') {
      const original = itemToEdit.originalItem as CalendarEvent;
      setTitle(original.title);
      setDescription(original.description || '');
      setLocation(original.location || '');
      setIsAllDay(Boolean(original.isAllDay));
      setTagId(original.tagId || null);
      setActivityCategoryId(original.activityCategoryId || DEFAULT_EXERCISE_CATEGORY_ID);
      setPhotoUrl(original.photoUrl || null);
      setRecurrence(
        original?.recurrence || (itemToEdit.recurrence as RecurrenceRule | null) || null
      );

      if (original.isAllDay) {
        setStartTimeLocal(isoToLocalInput(original.startTime).slice(0, 10));
        setEndTimeLocal(isoToLocalInput(original.endTime).slice(0, 10));
      } else {
        setStartTimeLocal(isoToLocalInput(original.startTime));
        setEndTimeLocal(isoToLocalInput(original.endTime));
      }
    } else if (duplicateItem) {
      setTitle(`Cópia de ${duplicateItem.title}`);

      let desc = duplicateItem.description || '';
      if (duplicateItem.type === 'appointment' && duplicateItem.originalItem) {
        const apt = duplicateItem.originalItem as any;
        const notes = [apt.preNotes, apt.postNotes].filter(Boolean).join('\n\n');
        desc = notes || duplicateItem.description || '';
      }
      setDescription(desc);

      setLocation(duplicateItem.location || '');
      setIsAllDay(Boolean(duplicateItem.isAllDay));

      const validTagId =
        duplicateItem.tagId && !duplicateItem.tagId.startsWith('t-')
          ? duplicateItem.tagId
          : null;
      setTagId(validTagId);

      const origEvt = duplicateItem.originalItem as CalendarEvent;
      setActivityCategoryId(
        origEvt?.activityCategoryId ||
          (duplicateItem as any)?.activityCategoryId ||
          DEFAULT_EXERCISE_CATEGORY_ID
      );
      setPhotoUrl(
        origEvt?.photoUrl || (duplicateItem as any)?.photoUrl || null
      );

      setRecurrence(
        duplicateItem.recurrence ||
          (duplicateItem.originalItem as CalendarEvent)?.recurrence ||
          null
      );

      if (duplicateItem.isAllDay) {
        setStartTimeLocal(isoToLocalInput(duplicateItem.startTime).slice(0, 10));
        setEndTimeLocal(isoToLocalInput(duplicateItem.endTime).slice(0, 10));
      } else {
        setStartTimeLocal(isoToLocalInput(duplicateItem.startTime));
        setEndTimeLocal(isoToLocalInput(duplicateItem.endTime));
      }
    } else {
      const baseDate = initialDate || new Date();
      setTitle('');
      setDescription('');
      setLocation('');
      setIsAllDay(false);
      setTagId(initialTagId ?? null);
      setActivityCategoryId(initialActivityCategoryId || DEFAULT_EXERCISE_CATEGORY_ID);
      setPhotoUrl(null);
      setRecurrence(null);

      if (initialStartTime && initialEndTime) {
        setStartTimeLocal(isoToLocalInput(initialStartTime));
        setEndTimeLocal(isoToLocalInput(initialEndTime));
      } else {
        const start = new Date(baseDate);
        start.setMinutes(0, 0, 0);
        const end = new Date(start.getTime() + 60 * 60 * 1000);

        setStartTimeLocal(isoToLocalInput(start.toISOString()));
        setEndTimeLocal(isoToLocalInput(end.toISOString()));
      }
    }
  }, [open, itemToEdit, duplicateItem, initialDate, initialStartTime, initialEndTime, initialTagId, initialActivityCategoryId]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setFormError(null);

    const selectedCategoryLabel =
      EXERCISE_CATEGORIES.find((c) => c.id === activityCategoryId)?.label || 'Exercício';
    const effectiveTitle = isExerciseTag
      ? (title.trim() || selectedCategoryLabel)
      : title.trim();

    if (!effectiveTitle) {
      setFormError('O título do evento é obrigatório.');
      return;
    }

    let startISO: string;
    let endISO: string;

    if (isAllDay) {
      if (!startTimeLocal) {
        setFormError('Informe a data do evento.');
        return;
      }
      const dateStr = startTimeLocal.slice(0, 10);
      const localStart = new Date(`${dateStr}T00:00:00`);
      const localEnd = new Date(`${dateStr}T23:59:59.999`);
      startISO = localStart.toISOString();
      endISO = localEnd.toISOString();
    } else {
      if (!startTimeLocal || !endTimeLocal) {
        setFormError('Informe os horários de início e fim.');
        return;
      }
      startISO = localInputToISO(startTimeLocal);
      endISO = localInputToISO(endTimeLocal);

      if (new Date(endISO) < new Date(startISO)) {
        setFormError('O horário de término deve ser posterior ou igual ao de início.');
        return;
      }
    }

    // Validações de recorrência
    if (recurrence && recurrence.frequency === 'weekly' && (!recurrence.daysOfWeek || recurrence.daysOfWeek.length === 0)) {
      setFormError('Selecione pelo menos um dia da semana para repetição semanal.');
      return;
    }

    if (recurrence && recurrence.endType === 'until' && recurrence.until) {
      const startDateStr = isAllDay ? startTimeLocal.slice(0, 10) : startISO.slice(0, 10);
      if (recurrence.until < startDateStr) {
        setFormError('A data limite deve ser igual ou posterior à data de início do evento.');
        return;
      }
    }

    // Calcula duração automaticamente em minutos a partir de início e fim se for exercício
    let calculatedDuration: number | null = null;
    if (isExerciseTag && startISO && endISO) {
      const diffMs = new Date(endISO).getTime() - new Date(startISO).getTime();
      const diffMins = Math.round(diffMs / (1000 * 60));
      calculatedDuration = diffMins > 0 ? diffMins : null;
    }

    const payload: UpdateEventInput = {
      title: effectiveTitle,
      emoji: selectedTag?.emoji || null,
      description: description.trim() || null,
      location: location.trim() || null,
      startTime: startISO,
      endTime: endISO,
      isAllDay,
      tagId,
      recurrence,
      activityCategoryId: isExerciseTag ? (activityCategoryId || null) : null,
      durationMinutes: calculatedDuration,
      photoUrl: isExerciseTag ? (photoUrl || null) : null,
    };

    const isOriginalRecurring = Boolean(
      itemToEdit?.isRecurring ||
      itemToEdit?.recurringEventId ||
      (itemToEdit?.originalItem as CalendarEvent)?.isRecurring ||
      (itemToEdit?.originalItem as CalendarEvent)?.recurringEventId ||
      (itemToEdit?.originalItem as CalendarEvent)?.recurrence
    );

    if (isEditing && itemToEdit && isOriginalRecurring) {
      setPendingPayload(payload);
      setIsScopeDialogOpen(true);
      return;
    }

    try {
      if (isEditing && itemToEdit) {
        const targetId = (
          itemToEdit.recurringEventId ||
          (itemToEdit.originalItem as CalendarEvent)?.recurringEventId ||
          itemToEdit.id
        ).replace(/_occ_\d+$/, '');

        await updateEventMutation.mutateAsync({
          id: targetId,
          input: payload,
        });
        onClose();
      } else {
        const res = await createEventMutation.mutateAsync(payload as any);
        const createdEvent = (res as any)?.event ?? res;
        if (!duplicateItem && !isExerciseTag && createdEvent?.id) {
          setSuggestedEvent({
            id: createdEvent.id,
            title: createdEvent.title || title.trim(),
          });
        } else {
          onClose();
        }
      }
    } catch (err: any) {
      console.error('Falha ao salvar evento:', err);
      const msg = err?.details?.fieldErrors
        ? Object.values(err.details.fieldErrors).flat().join(', ')
        : err?.message || 'Falha ao salvar evento. Tente novamente.';
      setFormError(msg);
    }
  };

  const handleConfirmScope = async (scope: RecurrenceScope) => {
    if (!pendingPayload || !itemToEdit) return;
    try {
      const targetId = (
        itemToEdit.recurringEventId ||
        (itemToEdit.originalItem as CalendarEvent)?.recurringEventId ||
        itemToEdit.id
      ).replace(/_occ_\d+$/, '');

      await updateEventMutation.mutateAsync({
        id: targetId,
        input: pendingPayload,
        scope,
      });
      setIsScopeDialogOpen(false);
      setPendingPayload(null);
      onClose();
    } catch (err: any) {
      console.error('Falha ao salvar evento com escopo:', err);
      const msg = err?.details?.fieldErrors
        ? Object.values(err.details.fieldErrors).flat().join(', ')
        : err?.message || 'Falha ao salvar evento. Tente novamente.';
      setFormError(msg);
      setIsScopeDialogOpen(false);
    }
  };

  const handleDelete = async () => {
    if (!itemToEdit) return;

    const isOriginalRecurring = Boolean(
      itemToEdit.isRecurring ||
      itemToEdit.recurringEventId ||
      (itemToEdit.originalItem as CalendarEvent)?.isRecurring ||
      (itemToEdit.originalItem as CalendarEvent)?.recurringEventId ||
      (itemToEdit.originalItem as CalendarEvent)?.recurrence
    );

    if (isOriginalRecurring) {
      setIsDeleteScopeDialogOpen(true);
      return;
    }

    if (!confirm('Deseja realmente excluir este evento?')) return;

    try {
      const targetId = (
        itemToEdit.recurringEventId ||
        (itemToEdit.originalItem as CalendarEvent)?.recurringEventId ||
        itemToEdit.id
      ).replace(/_occ_\d+$/, '');

      await deleteEventMutation.mutateAsync(targetId);
      onClose();
    } catch (err: any) {
      console.error('Falha ao excluir evento:', err);
      setFormError(err?.message || 'Falha ao excluir evento. Tente novamente.');
    }
  };

  const handleConfirmDeleteScope = async (scope: RecurrenceScope) => {
    if (!itemToEdit) return;
    try {
      const targetId = (
        itemToEdit.recurringEventId ||
        (itemToEdit.originalItem as CalendarEvent)?.recurringEventId ||
        itemToEdit.id
      ).replace(/_occ_\d+$/, '');

      await deleteEventMutation.mutateAsync({
        id: targetId,
        scope,
        from: itemToEdit.startTime,
      });
      setIsDeleteScopeDialogOpen(false);
      onClose();
    } catch (err: any) {
      console.error('Falha ao excluir evento recorrente:', err);
      setFormError(err?.message || 'Falha ao excluir evento. Tente novamente.');
      setIsDeleteScopeDialogOpen(false);
    }
  };

  const handleFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setUploadError(null);
    try {
      const res = await uploadPhotoMutation.mutateAsync(file);
      setPhotoUrl(res.photoUrl);
    } catch (err: any) {
      setUploadError(err?.message || 'Falha ao fazer upload da foto.');
    } finally {
      e.target.value = '';
    }
  };

  const handleCameraCapture = async (file: File) => {
    setIsCameraOpen(false);
    setUploadError(null);
    try {
      const res = await uploadPhotoMutation.mutateAsync(file);
      setPhotoUrl(res.photoUrl);
    } catch (err: any) {
      setUploadError(err?.message || 'Falha ao fazer upload da foto da câmera.');
    }
  };

  const isSaving =
    createEventMutation.isPending ||
    updateEventMutation.isPending ||
    uploadPhotoMutation.isPending;

  if (suggestedEvent && !isListModalOpen) {
    return (
      <Modal
        open={open}
        onClose={() => {
          setSuggestedEvent(null);
          onClose();
        }}
        title="Evento Agendado!"
      >
        <div className="space-y-4 py-2">
          <div className="flex items-center gap-3 rounded-lg bg-emerald-50 p-3 text-emerald-800 dark:bg-emerald-950/40 dark:text-emerald-300 border border-emerald-200 dark:border-emerald-800">
            <CheckCircle2 className="h-6 w-6 shrink-0 text-emerald-600 dark:text-emerald-400" />
            <div className="text-sm">
              <span className="font-semibold">{suggestedEvent.title}</span> foi agendado com sucesso!
            </div>
          </div>

          <p className="text-sm text-slate-600 dark:text-slate-300">
            Deseja criar uma lista de tarefas ou preparativos para este evento?
          </p>

          <div className="flex justify-end gap-3 pt-3 border-t border-slate-200 dark:border-slate-700">
            <button
              type="button"
              onClick={() => {
                setSuggestedEvent(null);
                onClose();
              }}
              className="rounded-lg px-4 py-2 text-xs font-semibold text-slate-600 hover:bg-slate-100 dark:text-slate-300 dark:hover:bg-slate-700"
            >
              Agora não
            </button>
            <button
              type="button"
              onClick={() => setIsListModalOpen(true)}
              className="rounded-lg bg-emerald-600 px-4 py-2 text-xs font-semibold text-white hover:bg-emerald-700 shadow-sm"
            >
              Sim, criar lista
            </button>
          </div>
        </div>
      </Modal>
    );
  }

  if (suggestedEvent && isListModalOpen) {
    return (
      <ListFormModal
        isOpen={open}
        initialEventId={suggestedEvent.id}
        initialTitle={`Checklist: ${suggestedEvent.title}`}
        onClose={() => {
          setIsListModalOpen(false);
          setSuggestedEvent(null);
          onClose();
        }}
        onSubmit={async (data) => {
          await createListMutation.mutateAsync(data);
          setIsListModalOpen(false);
          setSuggestedEvent(null);
          onClose();
        }}
        isSubmitting={createListMutation.isPending}
      />
    );
  }

  return (
    <Modal
      open={open}
      onClose={onClose}
      title={
        isEditing
          ? 'Editar Evento'
          : duplicateItem
          ? 'Duplicar Evento'
          : 'Novo Evento no Calendário'
      }
    >
      <form onSubmit={handleSubmit} className="space-y-4">
        {formError && (
          <div className="rounded-lg bg-red-50 p-2.5 text-xs font-medium text-red-600 dark:bg-red-950/40 dark:text-red-400 border border-red-200 dark:border-red-900">
            {formError}
          </div>
        )}

        {!isExerciseTag && (
          <div>
            <label className="flex items-center gap-1.5 text-xs font-semibold text-slate-700 dark:text-slate-300">
              <span>Título *</span>
              {selectedTag?.emoji && (
                <span
                  className="inline-flex items-center gap-1 rounded bg-indigo-50 px-1.5 py-0.5 text-xs font-normal text-indigo-700 dark:bg-indigo-950/40 dark:text-indigo-300"
                  data-testid="selected-category-emoji-badge"
                >
                  <span>{selectedTag.emoji}</span>
                  <span className="text-[10px] opacity-75">({selectedTag.name})</span>
                </span>
              )}
            </label>
            <div className="relative mt-1 flex items-center">
              {selectedTag?.emoji && (
                <span
                  className="absolute left-3 text-base pointer-events-none select-none"
                  data-testid="input-category-emoji-icon"
                >
                  {selectedTag.emoji}
                </span>
              )}
              <input
                type="text"
                required={!isExerciseTag}
                placeholder="Ex: Treino, Reunião ou Consulta de Rotina"
                value={title}
                onChange={(e) => {
                  setTitle(e.target.value);
                  if (formError) setFormError(null);
                }}
                className={`w-full rounded-lg border border-slate-300 bg-white py-2 text-sm text-slate-900 focus:border-indigo-500 focus:outline-none dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100 ${
                  selectedTag?.emoji ? 'pl-9 pr-3' : 'px-3'
                }`}
              />
            </div>
          </div>
        )}

        {/* Seleção de Tag / Categoria */}
        <TagSelector selectedTagId={tagId} onSelectTag={setTagId} />

        {/* Campos Condicionais para a Tag 'Exercício' */}
        {isExerciseTag && (
          <div
            data-testid="exercise-fields-container"
            className="rounded-xl border border-indigo-100 bg-indigo-50/50 p-3.5 space-y-3 dark:border-indigo-900/40 dark:bg-indigo-950/20"
          >
            <div className="flex items-center gap-2 text-xs font-semibold text-indigo-900 dark:text-indigo-200">
              <Dumbbell className="h-4 w-4 text-indigo-600 dark:text-indigo-400" />
              <span>Detalhes do Treino / Atividade Física</span>
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300">
                Categoria da Atividade
              </label>
              <select
                value={activityCategoryId}
                onChange={(e) => {
                  const newCategoryId = e.target.value;
                  setActivityCategoryId(newCategoryId);
                  const newCategoryLabel =
                    EXERCISE_CATEGORIES.find((c) => c.id === newCategoryId)?.label || 'Exercício';
                  setTitle(newCategoryLabel);
                }}
                className="mt-1 w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-xs text-slate-900 focus:border-indigo-500 focus:outline-none dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100"
                data-testid="exercise-category-select"
              >
                {EXERCISE_CATEGORIES.map((cat) => (
                  <option key={cat.id} value={cat.id}>
                    {cat.label}
                  </option>
                ))}
              </select>
            </div>

            {/* Opção de Foto com Suporte Duplo */}
            <div className="space-y-2 pt-1 border-t border-indigo-100/80 dark:border-indigo-900/30">
              <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300">
                Foto do Treino
              </label>

              {isCameraOpen ? (
                <CameraCapture
                  onCapture={handleCameraCapture}
                  onClose={() => setIsCameraOpen(false)}
                />
              ) : (
                <div className="flex flex-col sm:flex-row items-center gap-3">
                  {photoUrl ? (
                    <div className="relative group rounded-lg overflow-hidden border border-slate-200 dark:border-slate-700 h-20 w-20 shrink-0 bg-slate-100 dark:bg-slate-800">
                      <img
                        src={photoUrl}
                        alt="Foto do treino"
                        className="h-full w-full object-cover"
                        data-testid="exercise-photo-preview"
                      />
                      <button
                        type="button"
                        onClick={() => setPhotoUrl(null)}
                        className="absolute inset-0 bg-black/60 opacity-0 group-hover:opacity-100 flex items-center justify-center text-white transition-opacity"
                        title="Remover foto"
                        data-testid="remove-photo-button"
                      >
                        <Trash2 className="h-4 w-4 text-red-400" />
                      </button>
                    </div>
                  ) : null}

                  <div className="flex flex-wrap items-center gap-2">
                    <input
                      ref={fileInputRef}
                      type="file"
                      accept="image/jpeg,image/png,image/webp,image/gif"
                      onChange={handleFileChange}
                      className="hidden"
                      data-testid="exercise-photo-input"
                    />

                    <button
                      type="button"
                      onClick={() => fileInputRef.current?.click()}
                      disabled={uploadPhotoMutation.isPending}
                      className="inline-flex items-center gap-1.5 rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-xs font-semibold text-slate-700 shadow-sm hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200 dark:hover:bg-slate-700 disabled:opacity-50"
                    >
                      <Upload className="h-3.5 w-3.5 text-slate-500" />
                      {uploadPhotoMutation.isPending ? 'Enviando...' : photoUrl ? 'Trocar foto' : 'Carregar foto'}
                    </button>

                    <button
                      type="button"
                      onClick={() => setIsCameraOpen(true)}
                      disabled={uploadPhotoMutation.isPending}
                      className="inline-flex items-center gap-1.5 rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-xs font-semibold text-slate-700 shadow-sm hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200 dark:hover:bg-slate-700 disabled:opacity-50"
                    >
                      <Camera className="h-3.5 w-3.5 text-slate-500" />
                      Tirar foto
                    </button>

                    {photoUrl && (
                      <button
                        type="button"
                        onClick={() => setPhotoUrl(null)}
                        className="inline-flex items-center gap-1 rounded-lg px-2 py-1.5 text-xs text-red-600 hover:bg-red-50 dark:text-red-400 dark:hover:bg-red-950/40"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                        Remover
                      </button>
                    )}
                  </div>
                </div>
              )}

              {uploadError && (
                <p className="text-xs text-red-500" data-testid="photo-upload-error">
                  {uploadError}
                </p>
              )}
            </div>
          </div>
        )}

        <div className="flex items-center gap-2">
          <input
            type="checkbox"
            id="all-day-check"
            checked={isAllDay}
            onChange={(e) => {
              setIsAllDay(e.target.checked);
              if (e.target.checked) {
                setStartTimeLocal(startTimeLocal.slice(0, 10));
                setEndTimeLocal(startTimeLocal.slice(0, 10));
              } else {
                const now = new Date();
                setStartTimeLocal(isoToLocalInput(now.toISOString()));
                setEndTimeLocal(isoToLocalInput(new Date(now.getTime() + 3600000).toISOString()));
              }
            }}
            className="h-4 w-4 rounded border-slate-300 text-indigo-600 focus:ring-indigo-500 dark:border-slate-700 dark:bg-slate-800"
          />
          <label
            htmlFor="all-day-check"
            className="text-xs font-medium text-slate-700 dark:text-slate-300 cursor-pointer"
          >
            Evento de dia inteiro
          </label>
        </div>

        {isAllDay ? (
          <div>
            <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300">
              Data
            </label>
            <input
              type="date"
              required
              value={startTimeLocal}
              onChange={(e) => setStartTimeLocal(e.target.value)}
              className="mt-1 w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 focus:border-indigo-500 focus:outline-none dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100"
            />
          </div>
        ) : (
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300">
                Início *
              </label>
              <input
                type="datetime-local"
                required
                value={startTimeLocal}
                onChange={(e) => setStartTimeLocal(e.target.value)}
                className="mt-1 w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-xs text-slate-900 focus:border-indigo-500 focus:outline-none dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300">
                Fim *
              </label>
              <input
                type="datetime-local"
                required
                value={endTimeLocal}
                onChange={(e) => setEndTimeLocal(e.target.value)}
                className="mt-1 w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-xs text-slate-900 focus:border-indigo-500 focus:outline-none dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100"
              />
            </div>
          </div>
        )}

        {/* Seletor de Recorrência */}
        <RecurrenceSelector
          value={recurrence}
          onChange={setRecurrence}
          startDate={isAllDay ? startTimeLocal : (startTimeLocal ? startTimeLocal.slice(0, 10) : undefined)}
        />

        <div>
          <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300">
            Localização
          </label>
          <input
            type="text"
            placeholder="Ex: Consultório, Academia ou Sala 3"
            value={location}
            onChange={(e) => setLocation(e.target.value)}
            className="mt-1 w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 focus:border-indigo-500 focus:outline-none dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100"
          />
        </div>

        <div>
          <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300">
            Descrição / Notas
          </label>
          <textarea
            rows={2}
            placeholder="Anotações opcionais..."
            value={description}
            onChange={(e) => setDescription(e.target.value)}
            className="mt-1 w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 focus:border-indigo-500 focus:outline-none dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100"
          />
        </div>

        <div className="flex items-center justify-between pt-2">
          {isEditing && itemToEdit ? (
            <button
              type="button"
              disabled={isSaving || deleteEventMutation.isPending}
              onClick={handleDelete}
              className="inline-flex items-center gap-1.5 rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-xs font-semibold text-red-600 hover:bg-red-100 hover:text-red-700 dark:border-red-900/40 dark:bg-red-950/20 dark:text-red-400 dark:hover:bg-red-950/40"
            >
              <Trash2 className="h-3.5 w-3.5" />
              Excluir
            </button>
          ) : <div />}

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={onClose}
              className="rounded-lg border border-slate-300 px-4 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:text-slate-300 dark:hover:bg-slate-800"
            >
              Cancelar
            </button>
            <button
              type="submit"
              disabled={isSaving || deleteEventMutation.isPending}
              className="rounded-lg bg-indigo-600 px-4 py-2 text-xs font-semibold text-white shadow-sm hover:bg-indigo-700 disabled:opacity-50"
            >
              {isSaving ? 'Salvando...' : isEditing ? 'Salvar Alterações' : 'Criar Evento'}
            </button>
          </div>
        </div>
      </form>

      {isDeleteScopeDialogOpen && (
        <RecurrenceActionDialog
          open={isDeleteScopeDialogOpen}
          action="delete"
          isLoading={deleteEventMutation.isPending}
          onClose={() => setIsDeleteScopeDialogOpen(false)}
          onConfirm={handleConfirmDeleteScope}
        />
      )}

      {isScopeDialogOpen && (
        <RecurrenceActionDialog
          open={isScopeDialogOpen}
          action="edit"
          isLoading={updateEventMutation.isPending}
          onClose={() => setIsScopeDialogOpen(false)}
          onConfirm={handleConfirmScope}
        />
      )}
    </Modal>
  );
}
