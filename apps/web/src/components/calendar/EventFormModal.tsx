import { useState, useEffect } from 'react';
import { Modal } from '../ui/Modal';
import { TagSelector } from './TagSelector';
import { RecurrenceSelector } from './RecurrenceSelector';
import { RecurrenceActionDialog } from './RecurrenceActionDialog';
import { useCreateEvent, useUpdateEvent } from '../../hooks/use-calendar';
import { isoToLocalInput, localInputToISO } from '../../lib/date';
import type {
  CalendarFeedItem,
  CalendarEvent,
  RecurrenceRule,
  RecurrenceScope,
  UpdateEventInput,
} from '@health-tracker/shared';

type EventFormModalProps = {
  open: boolean;
  onClose: () => void;
  initialDate?: Date;
  initialStartTime?: string;
  initialEndTime?: string;
  itemToEdit?: CalendarFeedItem | null;
  duplicateItem?: CalendarFeedItem | null;
};

export function EventFormModal({
  open,
  onClose,
  initialDate,
  initialStartTime,
  initialEndTime,
  itemToEdit,
  duplicateItem,
}: EventFormModalProps) {
  const isEditing = Boolean(itemToEdit && itemToEdit.type === 'event');
  const createEventMutation = useCreateEvent();
  const updateEventMutation = useUpdateEvent();

  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [location, setLocation] = useState('');
  const [isAllDay, setIsAllDay] = useState(false);
  const [startTimeLocal, setStartTimeLocal] = useState('');
  const [endTimeLocal, setEndTimeLocal] = useState('');
  const [tagId, setTagId] = useState<string | null>(null);
  const [recurrence, setRecurrence] = useState<RecurrenceRule | null>(null);

  const [formError, setFormError] = useState<string | null>(null);
  const [isScopeDialogOpen, setIsScopeDialogOpen] = useState(false);
  const [pendingPayload, setPendingPayload] = useState<UpdateEventInput | null>(null);

  // Inicializa o formulário ao abrir
  useEffect(() => {
    if (!open) return;
    setFormError(null);
    setIsScopeDialogOpen(false);
    setPendingPayload(null);

    if (itemToEdit && itemToEdit.type === 'event') {
      const original = itemToEdit.originalItem as CalendarEvent;
      setTitle(original.title);
      setDescription(original.description || '');
      setLocation(original.location || '');
      setIsAllDay(Boolean(original.isAllDay));
      setTagId(original.tagId || null);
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
      setTagId(null);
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
  }, [open, itemToEdit, duplicateItem, initialDate, initialStartTime, initialEndTime]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setFormError(null);

    if (!title.trim()) {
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

    const payload: UpdateEventInput = {
      title: title.trim(),
      description: description.trim() || null,
      location: location.trim() || null,
      startTime: startISO,
      endTime: endISO,
      isAllDay,
      tagId,
      recurrence,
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
      } else {
        await createEventMutation.mutateAsync(payload as any);
      }

      onClose();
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

  const isSaving = createEventMutation.isPending || updateEventMutation.isPending;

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

        <div>
          <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300">
            Título *
          </label>
          <input
            type="text"
            required
            placeholder="Ex: Treino, Reunião ou Consulta de Rotina"
            value={title}
            onChange={(e) => {
              setTitle(e.target.value);
              if (formError) setFormError(null);
            }}
            className="mt-1 w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 focus:border-indigo-500 focus:outline-none dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100"
          />
        </div>

        {/* Seleção de Tag */}
        <TagSelector selectedTagId={tagId} onSelectTag={setTagId} />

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

        <div className="flex justify-end gap-2 pt-2">
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg border border-slate-300 px-4 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:text-slate-300 dark:hover:bg-slate-800"
          >
            Cancelar
          </button>
          <button
            type="submit"
            disabled={isSaving}
            className="rounded-lg bg-indigo-600 px-4 py-2 text-xs font-semibold text-white shadow-sm hover:bg-indigo-700 disabled:opacity-50"
          >
            {isSaving ? 'Salvando...' : isEditing ? 'Salvar Alterações' : 'Criar Evento'}
          </button>
        </div>
      </form>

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
