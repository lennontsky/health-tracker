import { Modal } from '../ui/Modal';
import { RecurrenceActionDialog } from './RecurrenceActionDialog';
import { useDeleteEvent, useUpdateEvent } from '../../hooks/use-calendar';
import { useDeleteAppointment, useUpdateAppointment } from '../../features/appointments/hooks/useAppointments';
import type { CalendarFeedItem, CalendarEvent, RecurrenceScope } from '@health-tracker/shared';
import { EXERCISE_CATEGORIES } from '@health-tracker/shared';
import {
  formatDate,
  formatDurationBetween,
  isoToLocalInput,
  localInputToISO,
} from '../../lib/date';
import { formatAppointmentInterval } from '../../features/appointments/utils/duration';
import { formatSentenceCase } from '../../lib/string';
import {
  Clock,
  MapPin,
  FileText,
  Trash2,
  Edit2,
  ExternalLink,
  RotateCw,
  Copy,
  Dumbbell,
} from 'lucide-react';
import { useState } from 'react';
import { useNavigate } from 'react-router-dom';

type EventDetailPopoverProps = {
  item: CalendarFeedItem | null;
  open: boolean;
  onClose: () => void;
  onEditEvent: (item: CalendarFeedItem) => void;
  onDuplicate?: (item: CalendarFeedItem) => void;
};

export function EventDetailPopover({
  item,
  open,
  onClose,
  onEditEvent,
  onDuplicate,
}: EventDetailPopoverProps) {
  const navigate = useNavigate();
  const deleteEventMutation = useDeleteEvent();
  const updateEventMutation = useUpdateEvent();
  const deleteAppointmentMutation = useDeleteAppointment();
  const updateAppointmentMutation = useUpdateAppointment();

  const [isEditingTime, setIsEditingTime] = useState(false);
  const [quickStartLocal, setQuickStartLocal] = useState('');
  const [quickEndLocal, setQuickEndLocal] = useState('');
  const [quickTimeError, setQuickTimeError] = useState<string | null>(null);

  const [isDeleteScopeOpen, setIsDeleteScopeOpen] = useState(false);
  const [isEditTimeScopeOpen, setIsEditTimeScopeOpen] = useState(false);
  const [pendingQuickTimes, setPendingQuickTimes] = useState<{ start: string; end: string } | null>(null);

  if (!item || !open) return null;

  const isAppointment = item.type === 'appointment';
  const tagColor = item.tag?.color || (isAppointment ? '#10b981' : '#6366f1');

  const isRecurring = Boolean(
    !isAppointment &&
      (item.isRecurring ||
        item.recurringEventId ||
        (item.originalItem as CalendarEvent)?.isRecurring ||
        (item.originalItem as CalendarEvent)?.recurringEventId ||
        (item.originalItem as CalendarEvent)?.recurrence)
  );

  const durationStr =
    !item.isAllDay && item.endTime
      ? formatDurationBetween(item.startTime, item.endTime)
      : '';

  const targetEventId = (
    item.recurringEventId ||
    (item.originalItem as any)?.recurringEventId ||
    item.id
  ).replace(/_occ_\d+$/, '');

  const handleDelete = async () => {
    if (isRecurring) {
      setIsDeleteScopeOpen(true);
      return;
    }

    if (!confirm('Deseja realmente excluir este item?')) return;

    try {
      if (isAppointment) {
        await deleteAppointmentMutation.mutateAsync(item.id);
      } else {
        await deleteEventMutation.mutateAsync(targetEventId);
      }
      onClose();
    } catch (err) {
      console.error('Falha ao excluir item', err);
    }
  };

  const handleConfirmDeleteScope = async (scope: RecurrenceScope) => {
    try {
      await deleteEventMutation.mutateAsync({
        id: targetEventId,
        scope,
        from: item.startTime,
      });
      setIsDeleteScopeOpen(false);
      onClose();
    } catch (err) {
      console.error('Falha ao excluir evento com escopo:', err);
    }
  };

  const handleStartEditTime = () => {
    setQuickStartLocal(isoToLocalInput(item.startTime));
    setQuickEndLocal(isoToLocalInput(item.endTime));
    setQuickTimeError(null);
    setIsEditingTime(true);
  };

  const handleSaveQuickTime = async () => {
    if (!quickStartLocal || !quickEndLocal) {
      setQuickTimeError('Preencha os horários de início e término.');
      return;
    }
    const newStartISO = localInputToISO(quickStartLocal);
    const newEndISO = localInputToISO(quickEndLocal);

    if (new Date(newEndISO) < new Date(newStartISO)) {
      setQuickTimeError('O término não pode ser anterior ao início.');
      return;
    }

    if (isRecurring) {
      setPendingQuickTimes({ start: newStartISO, end: newEndISO });
      setIsEditTimeScopeOpen(true);
      return;
    }

    try {
      if (isAppointment) {
        await updateAppointmentMutation.mutateAsync({
          id: item.id,
          input: {
            appointmentAt: newStartISO,
            endTime: newEndISO,
          },
        });
      } else {
        await updateEventMutation.mutateAsync({
          id: targetEventId,
          input: {
            startTime: newStartISO,
            endTime: newEndISO,
          },
        });
      }
      setIsEditingTime(false);
      onClose();
    } catch (err) {
      console.error('Erro ao atualizar horário', err);
      setQuickTimeError('Falha ao atualizar horário.');
    }
  };

  const handleConfirmEditTimeScope = async (scope: RecurrenceScope) => {
    if (!pendingQuickTimes) return;
    try {
      await updateEventMutation.mutateAsync({
        id: targetEventId,
        input: {
          startTime: pendingQuickTimes.start,
          endTime: pendingQuickTimes.end,
        },
        scope,
      });
      setIsEditTimeScopeOpen(false);
      setIsEditingTime(false);
      setPendingQuickTimes(null);
      onClose();
    } catch (err) {
      console.error('Erro ao atualizar horário com escopo:', err);
      setQuickTimeError('Falha ao atualizar horário.');
    }
  };

  const handleGoToAppointments = () => {
    onClose();
    navigate('/consultas');
  };

  return (
    <Modal
      open={open}
      onClose={onClose}
      title={isAppointment ? 'Consulta Médica' : 'Detalhes do Evento'}
    >
      <div className="space-y-4">
        {/* Cabeçalho do item com tag */}
        <div className="flex items-start justify-between gap-3">
          <div>
            <div className="flex items-center gap-2 flex-wrap">
              <span
                className="inline-flex items-center gap-1.5 rounded-full px-2.5 py-0.5 text-xs font-semibold"
                style={{
                  backgroundColor: `${tagColor}20`,
                  color: tagColor,
                }}
              >
                <span
                  className="h-2 w-2 rounded-full"
                  style={{ backgroundColor: tagColor }}
                />
                {formatSentenceCase(item.tag?.name || (isAppointment ? 'Saúde' : 'Geral'))}
              </span>

              {isRecurring && (
                <span className="inline-flex items-center gap-1 rounded-full bg-indigo-50 px-2 py-0.5 text-[11px] font-medium text-indigo-700 dark:bg-indigo-950/40 dark:text-indigo-300">
                  <RotateCw className="h-3 w-3" />
                  Recorrente
                </span>
              )}
            </div>

            <h3 className="mt-2 text-base font-bold text-slate-900 dark:text-slate-100">
              {item.title} {durationStr ? `(${durationStr})` : ''}
            </h3>
          </div>

          {isAppointment && item.status && (
            <span className="rounded-md bg-slate-100 px-2 py-0.5 text-[10px] font-semibold uppercase tracking-wider text-slate-700 dark:bg-slate-800 dark:text-slate-300">
              {item.status === 'draft' ? 'Rascunho' : item.status}
            </span>
          )}
        </div>

        {/* Horário */}
        <div className="rounded-lg border border-slate-100 bg-slate-50 p-3 dark:border-slate-800 dark:bg-slate-800/40">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2 text-xs text-slate-700 dark:text-slate-300">
              <Clock className="h-4 w-4 text-slate-400" />
              {item.isAllDay ? (
                <span>Dia Inteiro ({formatDate(item.startTime)})</span>
              ) : (
                <span>
                  {formatAppointmentInterval(item.startTime, item.endTime)}
                </span>
              )}
            </div>

            {!item.isAllDay && !isEditingTime && (
              <button
                type="button"
                onClick={handleStartEditTime}
                className="text-xs font-medium text-indigo-600 hover:text-indigo-700 dark:text-indigo-400"
              >
                Ajustar horário
              </button>
            )}
          </div>

          {isEditingTime && (
            <div className="mt-2.5 space-y-2 pt-2 border-t border-slate-200 dark:border-slate-700">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                <div>
                  <label className="block text-[10px] font-semibold text-slate-500 dark:text-slate-400 mb-0.5">
                    Início
                  </label>
                  <input
                    type="datetime-local"
                    value={quickStartLocal}
                    onChange={(e) => setQuickStartLocal(e.target.value)}
                    className="w-full rounded border border-slate-300 bg-white px-2 py-1 text-xs text-slate-900 focus:outline-none dark:border-slate-700 dark:bg-slate-900 dark:text-slate-100"
                  />
                </div>
                <div>
                  <label className="block text-[10px] font-semibold text-slate-500 dark:text-slate-400 mb-0.5">
                    Término
                  </label>
                  <input
                    type="datetime-local"
                    value={quickEndLocal}
                    onChange={(e) => setQuickEndLocal(e.target.value)}
                    className="w-full rounded border border-slate-300 bg-white px-2 py-1 text-xs text-slate-900 focus:outline-none dark:border-slate-700 dark:bg-slate-900 dark:text-slate-100"
                  />
                </div>
              </div>

              {quickTimeError && (
                <div className="text-[11px] text-red-600 dark:text-red-400">
                  {quickTimeError}
                </div>
              )}

              <div className="flex items-center justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setIsEditingTime(false)}
                  className="px-2.5 py-1 text-xs text-slate-500 hover:text-slate-700 dark:text-slate-400"
                >
                  Cancelar
                </button>
                <button
                  type="button"
                  onClick={handleSaveQuickTime}
                  disabled={updateAppointmentMutation.isPending || updateEventMutation.isPending}
                  className="rounded bg-indigo-600 px-3 py-1 text-xs font-semibold text-white hover:bg-indigo-700 disabled:opacity-50"
                >
                  {updateAppointmentMutation.isPending || updateEventMutation.isPending ? 'Salvando...' : 'Salvar'}
                </button>
              </div>
            </div>
          )}
        </div>

        {/* Detalhes de Exercício se houver */}
        {(() => {
          const rawItem = item.originalItem as CalendarEvent | undefined;
          const activityCategoryId = item.activityCategoryId || rawItem?.activityCategoryId;
          const exerciseDuration = item.durationMinutes ?? rawItem?.durationMinutes;
          const photoUrl = item.photoUrl || rawItem?.photoUrl;

          if (!activityCategoryId && !exerciseDuration && !photoUrl) return null;

          const exerciseCategoryLabel = activityCategoryId
            ? EXERCISE_CATEGORIES.find((c) => c.id === activityCategoryId)?.label || activityCategoryId
            : null;

          return (
            <div className="rounded-lg border border-indigo-100 bg-indigo-50/40 p-3 space-y-2.5 dark:border-indigo-900/40 dark:bg-indigo-950/20">
              <div className="flex items-center justify-between text-xs font-semibold text-indigo-950 dark:text-indigo-200">
                <span className="flex items-center gap-1.5">
                  <Dumbbell className="h-4 w-4 text-indigo-600 dark:text-indigo-400" />
                  Treino / Atividade Física
                </span>
                {exerciseCategoryLabel && (
                  <span className="rounded-full bg-indigo-100 px-2.5 py-0.5 text-[11px] font-medium text-indigo-800 dark:bg-indigo-900/60 dark:text-indigo-300">
                    {exerciseCategoryLabel}
                  </span>
                )}
              </div>

              {exerciseDuration && (
                <p className="text-xs text-slate-600 dark:text-slate-300">
                  Duração: <span className="font-semibold">{exerciseDuration} minutos</span>
                </p>
              )}

              {photoUrl && (
                <div className="pt-1">
                  <a
                    href={photoUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-block group"
                    title="Clique para ver foto completa"
                  >
                    <img
                      src={photoUrl}
                      alt="Foto do treino"
                      className="h-24 w-auto rounded-lg border border-slate-200 dark:border-slate-700 object-cover shadow-sm group-hover:opacity-90 transition-opacity"
                    />
                  </a>
                </div>
              )}
            </div>
          );
        })()}

        {/* Localização se houver */}
        {item.location && (
          <div className="flex items-center gap-2 text-xs text-slate-600 dark:text-slate-400">
            <MapPin className="h-4 w-4 text-slate-400 shrink-0" />
            <span>{item.location}</span>
          </div>
        )}

        {/* Descrição se houver */}
        {item.description && (
          <div className="flex items-start gap-2 rounded-lg border border-slate-200 bg-white p-3 text-xs text-slate-700 dark:border-slate-800 dark:bg-slate-900 dark:text-slate-300">
            <FileText className="h-4 w-4 text-slate-400 shrink-0 mt-0.5" />
            <p className="whitespace-pre-wrap">{item.description}</p>
          </div>
        )}

        {/* Ações de rodapé */}
        <div className="flex items-center justify-between pt-3 border-t border-slate-200 dark:border-slate-800">
          <button
            type="button"
            onClick={handleDelete}
            disabled={deleteEventMutation.isPending || deleteAppointmentMutation.isPending}
            className="flex items-center gap-1.5 rounded-lg px-2.5 py-1.5 text-xs font-semibold text-red-600 hover:bg-red-50 dark:text-red-400 dark:hover:bg-red-950/40 transition-colors"
          >
            <Trash2 className="h-4 w-4" />
            <span>Excluir</span>
          </button>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => {
                onClose();
                onDuplicate?.(item);
              }}
              className="flex items-center gap-1.5 rounded-lg border border-slate-300 px-3 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:text-slate-200 dark:hover:bg-slate-800 transition-colors"
            >
              <Copy className="h-3.5 w-3.5" />
              <span>Duplicar</span>
            </button>

            {isAppointment ? (
              <button
                type="button"
                onClick={handleGoToAppointments}
                className="flex items-center gap-1.5 rounded-lg border border-slate-300 px-3 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:text-slate-200 dark:hover:bg-slate-800"
              >
                <ExternalLink className="h-3.5 w-3.5" />
                <span>Ver em Consultas</span>
              </button>
            ) : (
              <button
                type="button"
                onClick={() => {
                  onClose();
                  onEditEvent(item);
                }}
                className="flex items-center gap-1.5 rounded-lg bg-indigo-600 px-3 py-1.5 text-xs font-semibold text-white shadow-sm hover:bg-indigo-700 transition-colors"
              >
                <Edit2 className="h-3.5 w-3.5" />
                <span>Editar</span>
              </button>
            )}
          </div>
        </div>
      </div>

      {isDeleteScopeOpen && (
        <RecurrenceActionDialog
          open={isDeleteScopeOpen}
          action="delete"
          isLoading={deleteEventMutation.isPending}
          onClose={() => setIsDeleteScopeOpen(false)}
          onConfirm={handleConfirmDeleteScope}
        />
      )}

      {isEditTimeScopeOpen && (
        <RecurrenceActionDialog
          open={isEditTimeScopeOpen}
          action="edit"
          title="Ajustar horário do evento recorrente"
          isLoading={updateEventMutation.isPending}
          onClose={() => setIsEditTimeScopeOpen(false)}
          onConfirm={handleConfirmEditTimeScope}
        />
      )}
    </Modal>
  );
}
