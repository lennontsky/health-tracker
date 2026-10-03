import { useState, useEffect } from 'react';
import { Modal } from '../ui/Modal';
import { TagSelector } from './TagSelector';
import { useCreateEvent, useUpdateEvent } from '../../hooks/use-calendar';
import { isoToLocalInput, localInputToISO } from '../../lib/date';
import type { CalendarFeedItem, CalendarEvent } from '@health-tracker/shared';

type EventFormModalProps = {
  open: boolean;
  onClose: () => void;
  initialDate?: Date;
  initialStartTime?: string;
  initialEndTime?: string;
  itemToEdit?: CalendarFeedItem | null;
};

export function EventFormModal({
  open,
  onClose,
  initialDate,
  initialStartTime,
  initialEndTime,
  itemToEdit,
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

  const [formError, setFormError] = useState<string | null>(null);

  // Inicializa o formulário ao abrir
  useEffect(() => {
    if (!open) return;
    setFormError(null);

    if (itemToEdit && itemToEdit.type === 'event') {
      const original = itemToEdit.originalItem as CalendarEvent;
      setTitle(original.title);
      setDescription(original.description || '');
      setLocation(original.location || '');
      setIsAllDay(Boolean(original.isAllDay));
      setTagId(original.tagId || null);

      if (original.isAllDay) {
        setStartTimeLocal(original.startTime.slice(0, 10));
        setEndTimeLocal(original.endTime.slice(0, 10));
      } else {
        setStartTimeLocal(isoToLocalInput(original.startTime));
        setEndTimeLocal(isoToLocalInput(original.endTime));
      }
    } else {
      const baseDate = initialDate || new Date();
      setTitle('');
      setDescription('');
      setLocation('');
      setIsAllDay(false);
      setTagId(null);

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
  }, [open, itemToEdit, initialDate, initialStartTime, initialEndTime]);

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
      startISO = new Date(`${dateStr}T00:00:00.000Z`).toISOString();
      endISO = new Date(`${dateStr}T23:59:59.999Z`).toISOString();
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

    try {
      if (isEditing && itemToEdit) {
        await updateEventMutation.mutateAsync({
          id: itemToEdit.id,
          input: {
            title: title.trim(),
            description: description.trim() || null,
            location: location.trim() || null,
            startTime: startISO,
            endTime: endISO,
            isAllDay,
            tagId,
          },
        });
      } else {
        await createEventMutation.mutateAsync({
          title: title.trim(),
          description: description.trim() || null,
          location: location.trim() || null,
          startTime: startISO,
          endTime: endISO,
          isAllDay,
          tagId,
        });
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

  const isSaving = createEventMutation.isPending || updateEventMutation.isPending;

  return (
    <Modal
      open={open}
      onClose={onClose}
      title={isEditing ? 'Editar Evento' : 'Novo Evento no Calendário'}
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
    </Modal>
  );
}
