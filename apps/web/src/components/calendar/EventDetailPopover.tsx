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
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { payFinanceRecurringBill } from '../../features/finance/api/finance';
import { formatCentsToBRL, parseBRLInputToCents } from '../../features/finance/utils/currency';
import type { PaymentMethod } from '../../features/finance/types';
import { useFamily } from '../../features/family/hooks/useFamily';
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
  Receipt,
  CheckCircle2,
  CheckSquare,
  Plus,
} from 'lucide-react';
import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { useEventLists, useUpdateListItem, useCreateList } from '../../features/lists/hooks/useLists';
import { ListFormModal } from '../../features/lists/components/ListFormModal';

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
  const queryClient = useQueryClient();
  const deleteEventMutation = useDeleteEvent();
  const updateEventMutation = useUpdateEvent();
  const deleteAppointmentMutation = useDeleteAppointment();
  const updateAppointmentMutation = useUpdateAppointment();

  const { data: familyData } = useFamily();
  const familyMembers = familyData?.members || [];

  const baseEventId =
    item?.type === 'event'
      ? (
          item.recurringEventId ||
          (item.originalItem as CalendarEvent)?.recurringEventId ||
          item.id
        ).replace(/_occ_\d+$/, '')
      : null;

  const { data: linkedLists = [] } = useEventLists(baseEventId);
  const updateListItemMutation = useUpdateListItem();
  const createListMutation = useCreateList();
  const [isCreateListModalOpen, setIsCreateListModalOpen] = useState(false);

  const [isEditingTime, setIsEditingTime] = useState(false);
  const [quickStartLocal, setQuickStartLocal] = useState('');
  const [quickEndLocal, setQuickEndLocal] = useState('');
  const [quickTimeError, setQuickTimeError] = useState<string | null>(null);

  const [isDeleteScopeOpen, setIsDeleteScopeOpen] = useState(false);
  const [isEditTimeScopeOpen, setIsEditTimeScopeOpen] = useState(false);
  const [pendingQuickTimes, setPendingQuickTimes] = useState<{ start: string; end: string } | null>(null);

  // Estados para quitação de conta fixa
  const [actualAmountStr, setActualAmountStr] = useState('');
  const [paymentMethod, setPaymentMethod] = useState<PaymentMethod>('pix');
  const [authorName, setAuthorName] = useState('');
  const [isPaidLocally, setIsPaidLocally] = useState(false);
  const [payError, setPayError] = useState<string | null>(null);

  const payBillMutation = useMutation({
    mutationFn: (data: { id: string; actualAmount: number; authorName?: string; paymentMethod: PaymentMethod }) =>
      payFinanceRecurringBill(data.id, {
        actualAmount: data.actualAmount,
        authorName: data.authorName,
        paymentMethod: data.paymentMethod,
      }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['calendar'] });
      queryClient.invalidateQueries({ queryKey: ['finance'] });
      queryClient.invalidateQueries({ queryKey: ['daily-summary'] });
      setIsPaidLocally(true);
    },
  });

  useEffect(() => {
    if (item?.billDetails) {
      setActualAmountStr(((item.billDetails.expectedAmount || 0) / 100).toFixed(2));
      setIsPaidLocally(item.billDetails.status === 'paid');
      setPaymentMethod('pix');
      setAuthorName(familyMembers[0]?.name || '');
      setPayError(null);
    } else {
      setIsPaidLocally(false);
    }
  }, [item, familyMembers]);

  if (!item || !open) return null;

  const isAppointment = item.type === 'appointment';
  const isRecurringBill = item.type === 'recurring_bill';
  const isPaid = isPaidLocally || item.billDetails?.status === 'paid';

  const tagColor =
    item.tag?.color ||
    (isRecurringBill ? (isPaid ? '#10b981' : '#f59e0b') : isAppointment ? '#10b981' : '#6366f1');

  const isRecurring = Boolean(
    !isRecurringBill &&
      (item.isRecurring ||
        item.recurringEventId ||
        (item.originalItem as any)?.isRecurring ||
        (item.originalItem as any)?.recurringEventId ||
        (item.originalItem as any)?.recurringAppointmentId ||
        (item.originalItem as any)?.recurrence ||
        (item.originalItem as any)?.recurrenceRule)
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
      if (isAppointment) {
        await deleteAppointmentMutation.mutateAsync({
          id: targetEventId,
          scope,
          from: item.startTime,
        });
      } else {
        await deleteEventMutation.mutateAsync({
          id: targetEventId,
          scope,
          from: item.startTime,
        });
      }
      setIsDeleteScopeOpen(false);
      onClose();
    } catch (err) {
      console.error('Falha ao excluir item com escopo:', err);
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
      if (isAppointment) {
        await updateAppointmentMutation.mutateAsync({
          id: targetEventId,
          input: {
            appointmentAt: pendingQuickTimes.start,
            endTime: pendingQuickTimes.end,
          },
          scope,
        });
      } else {
        await updateEventMutation.mutateAsync({
          id: targetEventId,
          input: {
            startTime: pendingQuickTimes.start,
            endTime: pendingQuickTimes.end,
          },
          scope,
        });
      }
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
      title={isRecurringBill ? 'Conta Fixa Recorrente' : isAppointment ? 'Consulta Médica' : 'Detalhes do Evento'}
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
                {formatSentenceCase(item.tag?.name || (isRecurringBill ? 'Conta Fixa' : isAppointment ? 'Saúde' : 'Geral'))}
              </span>

              {isRecurring && (
                <span className="inline-flex items-center gap-1 rounded-full bg-indigo-50 px-2 py-0.5 text-[11px] font-medium text-indigo-700 dark:bg-indigo-950/40 dark:text-indigo-300">
                  <RotateCw className="h-3 w-3" />
                  Recorrente
                </span>
              )}
            </div>

            <h3 className="mt-2 text-base font-bold text-slate-900 dark:text-slate-100 flex items-center gap-2">
              {isRecurringBill && <Receipt className="h-4 w-4 text-slate-400 shrink-0" />}
              {(item.emoji || item.tag?.emoji) && (
                <span className="text-xl shrink-0" data-testid="event-detail-emoji">
                  {item.emoji || item.tag?.emoji}
                </span>
              )}
              <span>{item.title}</span>
              {durationStr ? `(${durationStr})` : ''}
            </h3>
          </div>

          {isRecurringBill ? (
            <span
              className={`inline-flex items-center gap-1 rounded-md px-2.5 py-1 text-xs font-semibold ${
                isPaid
                  ? 'border border-emerald-200 bg-emerald-50 text-emerald-700 dark:border-emerald-800/40 dark:bg-emerald-950/40 dark:text-emerald-300'
                  : 'border border-amber-200 bg-amber-50 text-amber-700 dark:border-amber-800/40 dark:bg-amber-950/40 dark:text-amber-300'
              }`}
            >
              {isPaid ? (
                <>
                  <CheckCircle2 className="h-3 w-3" />
                  Pago
                </>
              ) : (
                <>
                  <Clock className="h-3 w-3" />
                  Pendente
                </>
              )}
            </span>
          ) : isAppointment && item.status ? (
            <span className="rounded-md bg-slate-100 px-2 py-0.5 text-[10px] font-semibold uppercase tracking-wider text-slate-700 dark:bg-slate-800 dark:text-slate-300">
              {item.status === 'draft' ? 'Rascunho' : item.status}
            </span>
          ) : null}
        </div>

        {/* Horário ou Vencimento */}
        <div className="rounded-lg border border-slate-100 bg-slate-50 p-3 dark:border-slate-800 dark:bg-slate-800/40">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2 text-xs text-slate-700 dark:text-slate-300">
              <Clock className="h-4 w-4 text-slate-400" />
              {isRecurringBill ? (
                <span>Vencimento em {formatDate(item.startTime)} (Dia {item.billDetails?.dueDay || ''})</span>
              ) : item.isAllDay ? (
                <span>Dia Inteiro ({formatDate(item.startTime)})</span>
              ) : (
                <span>
                  {formatAppointmentInterval(item.startTime, item.endTime)}
                </span>
              )}
            </div>

            {!isRecurringBill && !item.isAllDay && !isEditingTime && (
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

        {/* Detalhes e Quitação da Conta Fixa */}
        {isRecurringBill && item.billDetails && (
          <div className="space-y-3">
            <div className="rounded-lg border border-slate-200 bg-white p-3 dark:border-slate-800 dark:bg-slate-900">
              <div className="grid grid-cols-2 gap-3 text-xs">
                <div>
                  <span className="text-slate-400 dark:text-slate-500 block text-[11px]">Valor Previsto</span>
                  <span className="text-sm font-bold text-slate-800 dark:text-slate-100">
                    {formatCentsToBRL(item.billDetails.expectedAmount)}
                  </span>
                </div>
                {isPaid && (
                  <div>
                    <span className="text-slate-400 dark:text-slate-500 block text-[11px]">Valor Efetivo Pago</span>
                    <span className="text-sm font-bold text-emerald-600 dark:text-emerald-400">
                      {formatCentsToBRL(item.billDetails.paidAmount || item.billDetails.expectedAmount)}
                    </span>
                  </div>
                )}
              </div>

              {isPaid && item.billDetails.paidAt && (
                <div className="mt-2 text-[11px] text-slate-500 dark:text-slate-400 border-t border-slate-100 pt-2 dark:border-slate-800">
                  Quitado em: {formatDate(item.billDetails.paidAt)}
                </div>
              )}
            </div>

            {/* Se Pendente, exibe o formulário de quitação rápida */}
            {!isPaid ? (
              <form
                onSubmit={async (e) => {
                  e.preventDefault();
                  if (!item.billDetails?.billId) return;
                  const amountInCents = parseBRLInputToCents(actualAmountStr);
                  if (amountInCents <= 0) {
                    setPayError('O valor deve ser maior que zero.');
                    return;
                  }
                  try {
                    setPayError(null);
                    await payBillMutation.mutateAsync({
                      id: item.billDetails.billId,
                      actualAmount: amountInCents,
                      authorName: authorName.trim() || undefined,
                      paymentMethod,
                    });
                  } catch (err: any) {
                    console.error('Falha ao quitar conta fixa', err);
                    setPayError(err?.message || 'Erro ao processar pagamento.');
                  }
                }}
                className="rounded-lg border border-amber-200 bg-amber-50/40 p-3 space-y-3 dark:border-amber-900/40 dark:bg-amber-950/20"
              >
                <div className="flex items-center gap-1.5 text-xs font-bold text-amber-900 dark:text-amber-200">
                  <Receipt className="h-4 w-4 text-amber-600 dark:text-amber-400" />
                  <span>Quitação Rápida</span>
                </div>

                <div>
                  <label className="block text-[11px] font-semibold text-slate-700 dark:text-slate-300 mb-1">
                    Valor Real Efetivo (R$)*
                  </label>
                  <input
                    type="text"
                    required
                    value={actualAmountStr}
                    onChange={(e) => setActualAmountStr(e.target.value)}
                    placeholder="0,00"
                    className="w-full rounded border border-slate-300 bg-white px-2.5 py-1.5 text-xs font-bold text-slate-900 focus:outline-none dark:border-slate-700 dark:bg-slate-900 dark:text-slate-100"
                  />
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                  <div>
                    <label className="block text-[11px] font-semibold text-slate-700 dark:text-slate-300 mb-1">
                      Forma de Pagamento
                    </label>
                    <select
                      value={paymentMethod}
                      onChange={(e) => setPaymentMethod(e.target.value as PaymentMethod)}
                      className="w-full rounded border border-slate-300 bg-white px-2 py-1 text-xs text-slate-900 focus:outline-none dark:border-slate-700 dark:bg-slate-900 dark:text-slate-100"
                    >
                      <option value="pix">Pix</option>
                      <option value="credit_card">Cartão de Crédito</option>
                      <option value="debit_card">Cartão de Débito</option>
                      <option value="cash">Dinheiro</option>
                      <option value="meal_voucher">Vale Refeição</option>
                    </select>
                  </div>

                  <div>
                    <label className="block text-[11px] font-semibold text-slate-700 dark:text-slate-300 mb-1">
                      Quem Pagou
                    </label>
                    <select
                      value={authorName}
                      onChange={(e) => setAuthorName(e.target.value)}
                      className="w-full rounded border border-slate-300 bg-white px-2 py-1 text-xs text-slate-900 focus:outline-none dark:border-slate-700 dark:bg-slate-900 dark:text-slate-100"
                      data-testid="bill-pay-author-select"
                    >
                      {familyMembers.length > 0 ? (
                        familyMembers.map((member) => (
                          <option key={member.id} value={member.name}>
                            👤 {member.name}
                          </option>
                        ))
                      ) : (
                        <option value="">Selecione um membro</option>
                      )}
                    </select>
                  </div>
                </div>

                {payError && (
                  <div className="text-[11px] text-red-600 dark:text-red-400">
                    {payError}
                  </div>
                )}

                <button
                  type="submit"
                  disabled={payBillMutation.isPending}
                  className="w-full rounded-lg bg-emerald-600 px-3 py-1.5 text-xs font-semibold text-white shadow-sm hover:bg-emerald-700 disabled:opacity-50 transition-colors flex items-center justify-center gap-1.5"
                >
                  <CheckCircle2 className="h-3.5 w-3.5" />
                  <span>{payBillMutation.isPending ? 'Confirmando...' : 'Confirmar Quitação'}</span>
                </button>
              </form>
            ) : (
              <div className="rounded-lg border border-emerald-200 bg-emerald-50/50 p-3 dark:border-emerald-900/40 dark:bg-emerald-950/20">
                <div className="flex items-center gap-1.5 text-emerald-700 dark:text-emerald-300 font-semibold text-xs">
                  <CheckCircle2 className="h-4 w-4" />
                  <span>Conta quitada com sucesso!</span>
                </div>
                <p className="mt-1 text-[11px] text-slate-600 dark:text-slate-400">
                  O valor efetivo foi lançado como despesa no extrato do Módulo Financeiro.
                </p>
              </div>
            )}
          </div>
        )}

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

        {/* Seção de Lista / Checklist Vinculada */}
        {baseEventId && (
          <div className="space-y-2">
            <div className="flex items-center justify-between text-xs font-semibold text-slate-700 dark:text-slate-300">
              <span className="flex items-center gap-1.5">
                <CheckSquare className="h-4 w-4 text-emerald-600 dark:text-emerald-400" />
                Lista / Checklist Vinculada
              </span>
              {linkedLists.length === 0 && (
                <button
                  type="button"
                  onClick={() => setIsCreateListModalOpen(true)}
                  className="inline-flex items-center gap-1 text-[11px] font-medium text-emerald-600 hover:text-emerald-700 dark:text-emerald-400"
                >
                  <Plus className="h-3 w-3" />
                  <span>Criar checklist</span>
                </button>
              )}
            </div>

            {linkedLists.length > 0 ? (
              <div className="space-y-2">
                {linkedLists.map((list) => {
                  const items = list.items ?? [];
                  return (
                    <div
                      key={list.id}
                      className="rounded-lg border border-slate-200 bg-slate-50/50 p-3 text-xs dark:border-slate-800 dark:bg-slate-800/40"
                    >
                      <div className="flex items-center justify-between pb-2 border-b border-slate-200/60 dark:border-slate-700/60">
                        <span className="font-semibold text-slate-800 dark:text-slate-200">
                          {list.title}
                        </span>
                        <button
                          type="button"
                          onClick={() => {
                            onClose();
                            navigate('/listas');
                          }}
                          className="inline-flex items-center gap-1 text-[11px] font-medium text-indigo-600 hover:text-indigo-700 dark:text-indigo-400"
                        >
                          <span>Abrir Lista</span>
                          <ExternalLink className="h-3 w-3" />
                        </button>
                      </div>

                      {items.length > 0 ? (
                        <div className="mt-2 space-y-1.5 max-h-40 overflow-y-auto">
                          {items.map((listItem) => (
                            <label
                              key={listItem.id}
                              className="flex items-center gap-2 cursor-pointer text-slate-700 dark:text-slate-300 hover:opacity-80"
                            >
                              <input
                                type="checkbox"
                                checked={listItem.checked}
                                onChange={() =>
                                  updateListItemMutation.mutate({
                                    listId: list.id,
                                    itemId: listItem.id,
                                    input: { checked: !listItem.checked },
                                  })
                                }
                                className="h-3.5 w-3.5 rounded border-slate-300 text-emerald-600 focus:ring-emerald-500"
                              />
                              <span
                                className={
                                  listItem.checked
                                    ? 'line-through text-slate-400 dark:text-slate-500'
                                    : ''
                                }
                              >
                                {listItem.body}
                              </span>
                            </label>
                          ))}
                        </div>
                      ) : (
                        <p className="mt-2 text-[11px] text-slate-400 dark:text-slate-500 italic">
                          Nenhum item adicionado ainda.
                        </p>
                      )}
                    </div>
                  );
                })}
              </div>
            ) : (
              <div className="rounded-lg border border-dashed border-slate-200 p-3 text-center text-xs text-slate-500 dark:border-slate-800 dark:text-slate-400">
                Nenhuma lista vinculada a este evento.
              </div>
            )}
          </div>
        )}

        {/* Ações de rodapé */}
        <div className="flex items-center justify-between pt-3 border-t border-slate-200 dark:border-slate-800">
          {isRecurringBill ? (
            <>
              <button
                type="button"
                onClick={() => {
                  onClose();
                  navigate('/financeiro');
                }}
                className="flex items-center gap-1.5 rounded-lg border border-slate-300 px-3 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:text-slate-200 dark:hover:bg-slate-800 transition-colors"
              >
                <ExternalLink className="h-3.5 w-3.5" />
                <span>Ver no Módulo Financeiro</span>
              </button>

              <button
                type="button"
                onClick={onClose}
                className="rounded-lg bg-slate-100 px-3 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-200 dark:bg-slate-800 dark:text-slate-200 dark:hover:bg-slate-700 transition-colors"
              >
                Fechar
              </button>
            </>
          ) : (
            <>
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
            </>
          )}
        </div>
      </div>

      {isDeleteScopeOpen && (
        <RecurrenceActionDialog
          open={isDeleteScopeOpen}
          action="delete"
          isLoading={isAppointment ? deleteAppointmentMutation.isPending : deleteEventMutation.isPending}
          onClose={() => setIsDeleteScopeOpen(false)}
          onConfirm={handleConfirmDeleteScope}
        />
      )}

      {isEditTimeScopeOpen && (
        <RecurrenceActionDialog
          open={isEditTimeScopeOpen}
          action="edit"
          title={
            isAppointment
              ? 'Ajustar horário da consulta recorrente'
              : 'Ajustar horário do evento recorrente'
          }
          isLoading={
            isAppointment
              ? updateAppointmentMutation.isPending
              : updateEventMutation.isPending
          }
          onClose={() => setIsEditTimeScopeOpen(false)}
          onConfirm={handleConfirmEditTimeScope}
        />
      )}

      {isCreateListModalOpen && baseEventId && (
        <ListFormModal
          isOpen={isCreateListModalOpen}
          initialEventId={baseEventId}
          initialTitle={`Checklist: ${item.title}`}
          onClose={() => setIsCreateListModalOpen(false)}
          onSubmit={async (data) => {
            await createListMutation.mutateAsync(data);
            setIsCreateListModalOpen(false);
          }}
          isSubmitting={createListMutation.isPending}
        />
      )}
    </Modal>
  );
}
