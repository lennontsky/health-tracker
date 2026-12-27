import { useEffect, useRef, useState } from 'react';
import type {
  Appointment,
  AppointmentStatus,
  AppointmentVisibility,
  AttachmentCategory,
  RecurrenceRule,
  RecurrenceScope,
} from '@health-tracker/shared';
import {
  ATTACHMENT_CATEGORY_LABELS,
  COMMON_SPECIALTIES,
} from '@health-tracker/shared';
import {
  FileText,
  Globe,
  Lock,
  Paperclip,
  Trash2,
  Upload,
  X,
} from 'lucide-react';
import {
  useAppointmentSpecialties,
  useCreateAppointment,
  useDeleteAppointmentAttachment,
  useUpdateAppointment,
  useUploadAppointmentAttachment,
} from '../hooks/useAppointments';
import {
  formatDate,
  formatDateTime,
  isoToLocalInput,
  localInputToISO,
  nowForLocalInput,
} from '../../../lib/date';
import {
  APPOINTMENT_DURATION_PRESETS,
  DEFAULT_APPOINTMENT_DURATION,
  calculateLocalEndTime,
  type DurationPresetOption,
} from '../utils/duration';
import { Modal } from '../../../components/ui/Modal';
import { Field } from '../../../components/ui/Field';
import { Select } from '../../../components/ui/Select';
import { Button } from '../../../components/ui/Button';
import { CollapsibleSection } from '../../../components/ui/CollapsibleSection';
import { RecurrenceSelector } from '../../../components/calendar/RecurrenceSelector';
import { RecurrenceActionDialog } from '../../../components/calendar/RecurrenceActionDialog';
import {
  resolveEffectOrigin,
  useCinematicEffects,
} from '../../../contexts/CinematicEffectsContext';

const STATUS_LABELS: Record<AppointmentStatus, string> = {
  scheduled: 'Agendada',
  completed: 'Realizada',
  cancelled: 'Cancelada',
  draft: 'Rascunho',
};

type DraftAttachment = {
  id: string;
  file: File;
  category: AttachmentCategory;
  has30DaysExpiry: boolean;
  expiresAt: string; // YYYY-MM-DD
};

type AppointmentFormModalProps = {
  open: boolean;
  onClose: () => void;
  appointment?: Appointment | null;
};

function calculate30DaysAhead(baseDateStr?: string): string {
  const baseDate = baseDateStr ? new Date(baseDateStr) : new Date();
  const validBase = isNaN(baseDate.getTime()) ? new Date() : baseDate;
  const future = new Date(validBase);
  future.setDate(future.getDate() + 30);
  return future.toISOString().split('T')[0];
}

function formatBytes(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}

export function AppointmentFormModal({
  open,
  onClose,
  appointment,
}: AppointmentFormModalProps) {
  const isEditing = Boolean(appointment);

  const [specialty, setSpecialty] = useState('');
  const [professionalName, setProfessionalName] = useState('');
  const [appointmentAt, setAppointmentAt] = useState(nowForLocalInput());
  const [durationPreset, setDurationPreset] =
    useState<DurationPresetOption>(DEFAULT_APPOINTMENT_DURATION);
  const [customEndTime, setCustomEndTime] = useState('');
  const [timeValidationError, setTimeValidationError] = useState<string | null>(null);
  const [status, setStatus] = useState<AppointmentStatus>('scheduled');
  const [visibility, setVisibility] = useState<AppointmentVisibility>('personal');
  const [preNotes, setPreNotes] = useState('');
  const [postNotes, setPostNotes] = useState('');
  const [returnDate, setReturnDate] = useState('');
  const [recurrence, setRecurrence] = useState<RecurrenceRule | null>(null);
  const [isScopeDialogOpen, setIsScopeDialogOpen] = useState(false);
  const [pendingPayload, setPendingPayload] = useState<any | null>(null);
  const pendingOriginRef = useRef<{ x: number; y: number } | undefined>(undefined);
  const { triggerEffect } = useCinematicEffects();

  // Draft de novos arquivos a serem anexados
  const [draftAttachments, setDraftAttachments] = useState<DraftAttachment[]>([]);
  const [attachmentError, setAttachmentError] = useState<string | null>(null);

  const { data: availableSpecialties = COMMON_SPECIALTIES } =
    useAppointmentSpecialties();
  const createAppointment = useCreateAppointment();
  const updateAppointment = useUpdateAppointment();
  const uploadAttachment = useUploadAppointmentAttachment();
  const deleteAttachment = useDeleteAppointmentAttachment();

  const isPending =
    createAppointment.isPending ||
    updateAppointment.isPending ||
    uploadAttachment.isPending;
  const error =
    createAppointment.error ?? updateAppointment.error ?? uploadAttachment.error;

  useEffect(() => {
    if (!open) return;

    if (appointment) {
      setSpecialty(appointment.specialty);
      setProfessionalName(appointment.professionalName);
      const localStart = isoToLocalInput(appointment.appointmentAt);
      setAppointmentAt(localStart);
      setStatus(appointment.status);
      setVisibility(appointment.visibility ?? 'personal');
      setPreNotes(appointment.preNotes ?? '');
      setPostNotes(appointment.postNotes ?? '');
      setReturnDate('');

      if (appointment.endTime) {
        const localEnd = isoToLocalInput(appointment.endTime);
        setCustomEndTime(localEnd);

        const startMs = new Date(appointment.appointmentAt).getTime();
        const endMs = new Date(appointment.endTime).getTime();
        const diffMinutes = Math.round((endMs - startMs) / 60000);

        const matchedPreset = APPOINTMENT_DURATION_PRESETS.find(
          (p) => p.value === diffMinutes,
        );
        if (matchedPreset) {
          setDurationPreset(matchedPreset.value);
        } else {
          setDurationPreset('custom');
        }
      } else {
        setDurationPreset(DEFAULT_APPOINTMENT_DURATION);
        setCustomEndTime(
          calculateLocalEndTime(localStart, DEFAULT_APPOINTMENT_DURATION),
        );
      }
    } else {
      const defaultStart = nowForLocalInput();
      setSpecialty('');
      setProfessionalName('');
      setAppointmentAt(defaultStart);
      setDurationPreset(DEFAULT_APPOINTMENT_DURATION);
      setCustomEndTime(
        calculateLocalEndTime(defaultStart, DEFAULT_APPOINTMENT_DURATION),
      );
      setStatus('scheduled');
      setVisibility('personal');
      setPreNotes('');
      setPostNotes('');
      setReturnDate('');
      setRecurrence(null);
    }
    setTimeValidationError(null);
    setDraftAttachments([]);
    setAttachmentError(null);
  }, [open, appointment]);

  function resetAndClose() {
    setDraftAttachments([]);
    setAttachmentError(null);
    setTimeValidationError(null);
    onClose();
  }

  function handleAppointmentAtChange(newStart: string) {
    setAppointmentAt(newStart);
    setTimeValidationError(null);
    if (durationPreset !== 'custom') {
      setCustomEndTime(calculateLocalEndTime(newStart, durationPreset));
    }
  }

  function handlePresetSelect(preset: DurationPresetOption) {
    setDurationPreset(preset);
    setTimeValidationError(null);
    if (preset !== 'custom') {
      setCustomEndTime(calculateLocalEndTime(appointmentAt, preset));
    }
  }

  function handleCustomEndTimeChange(newEnd: string) {
    setCustomEndTime(newEnd);
    setTimeValidationError(null);
  }

  function handleFileSelect(event: React.ChangeEvent<HTMLInputElement>) {
    const files = event.target.files;
    if (!files || files.length === 0) return;

    setAttachmentError(null);
    const newDrafts: DraftAttachment[] = [];
    const maxSizeBytes = 25 * 1024 * 1024; // 25MB

    for (let i = 0; i < files.length; i++) {
      const file = files[i];
      if (file.size > maxSizeBytes) {
        setAttachmentError(`O arquivo "${file.name}" excede o limite máximo de 25MB.`);
        continue;
      }

      newDrafts.push({
        id: crypto.randomUUID(),
        file,
        category: 'prescription',
        has30DaysExpiry: false,
        expiresAt: '',
      });
    }

    setDraftAttachments((prev) => [...prev, ...newDrafts]);
    event.target.value = '';
  }

  function updateDraft(
    id: string,
    updates: Partial<DraftAttachment>,
  ) {
    setDraftAttachments((prev) =>
      prev.map((item) => (item.id === id ? { ...item, ...updates } : item)),
    );
  }

  function toggle30DaysExpiry(id: string, checked: boolean) {
    const defaultExpiry = checked ? calculate30DaysAhead(appointmentAt) : '';
    updateDraft(id, {
      has30DaysExpiry: checked,
      expiresAt: defaultExpiry,
    });
  }

  function removeDraft(id: string) {
    setDraftAttachments((prev) => prev.filter((item) => item.id !== id));
  }

  async function uploadDraftFiles(appointmentId: string) {
    for (const draft of draftAttachments) {
      const formData = new FormData();
      formData.append('file', draft.file);
      formData.append('category', draft.category);
      if (draft.expiresAt) {
        formData.append('expiresAt', new Date(draft.expiresAt).toISOString());
      }
      await uploadAttachment.mutateAsync({ appointmentId, formData });
    }
  }

  const computedEndLocal =
    durationPreset === 'custom'
      ? customEndTime
      : calculateLocalEndTime(appointmentAt, durationPreset);

  const previewEndFormatted =
    computedEndLocal && !isNaN(new Date(localInputToISO(computedEndLocal)).getTime())
      ? formatDateTime(localInputToISO(computedEndLocal))
      : '';

  async function handleSubmit(event: React.FormEvent) {
    event.preventDefault();
    if (!specialty.trim() || !professionalName.trim()) return;

    if (!computedEndLocal) {
      setTimeValidationError('Informe a data e horário de término.');
      return;
    }

    const startTimestamp = new Date(localInputToISO(appointmentAt)).getTime();
    const endTimestamp = new Date(localInputToISO(computedEndLocal)).getTime();

    if (isNaN(startTimestamp) || isNaN(endTimestamp)) {
      setTimeValidationError('Data ou horário inválido.');
      return;
    }

    if (endTimestamp <= startTimestamp) {
      setTimeValidationError(
        'O horário de término deve ser posterior ao início da consulta.',
      );
      return;
    }

    if (recurrence && recurrence.frequency === 'weekly' && (!recurrence.daysOfWeek || recurrence.daysOfWeek.length === 0)) {
      setTimeValidationError('Selecione pelo menos um dia da semana para repetição semanal.');
      return;
    }

    if (recurrence && recurrence.endType === 'until' && recurrence.until) {
      const startDateStr = appointmentAt.slice(0, 10);
      if (recurrence.until < startDateStr) {
        setTimeValidationError('A data limite deve ser igual ou posterior à data de início da consulta.');
        return;
      }
    }

    const input = {
      specialty: specialty.trim(),
      professionalName: professionalName.trim(),
      appointmentAt: localInputToISO(appointmentAt),
      endTime: localInputToISO(computedEndLocal),
      status,
      visibility,
      preNotes: preNotes.trim() || undefined,
      postNotes: postNotes.trim() || undefined,
      returnDate: returnDate ? localInputToISO(returnDate) : undefined,
      recurrence,
    };

    const submitOrigin = resolveEffectOrigin(
      event.currentTarget instanceof HTMLElement ? event.currentTarget : undefined,
    );

    const isRecurringAppointment = Boolean(
      appointment?.isRecurring ||
      appointment?.recurringAppointmentId ||
      appointment?.recurrenceRule ||
      appointment?.recurrence
    );

    if (isEditing && appointment && isRecurringAppointment) {
      pendingOriginRef.current = submitOrigin;
      setPendingPayload(input);
      setIsScopeDialogOpen(true);
      return;
    }

    const shouldCelebrate =
      (!isEditing && (status === 'scheduled' || status === 'completed')) ||
      (isEditing && appointment?.status !== 'completed' && status === 'completed');

    try {
      if (isEditing && appointment) {
        const result = await updateAppointment.mutateAsync({
          id: appointment.id,
          input,
        });
        if (draftAttachments.length > 0) {
          await uploadDraftFiles(result.appointment.id);
        }
        if (shouldCelebrate) {
          triggerEffect('confetti', submitOrigin);
        }
        resetAndClose();
      } else {
        const result = await createAppointment.mutateAsync(input);
        if (draftAttachments.length > 0) {
          await uploadDraftFiles(result.appointment.id);
        }
        if (shouldCelebrate) {
          triggerEffect('confetti', submitOrigin);
        }
        resetAndClose();
      }
    } catch {
      // Erros são tratados pelo React Query state
    }
  }

  async function handleConfirmScope(scope: RecurrenceScope) {
    if (!pendingPayload || !appointment) return;
    const shouldCelebrate =
      appointment.status !== 'completed' && pendingPayload.status === 'completed';
    const origin = pendingOriginRef.current;

    try {
      const result = await updateAppointment.mutateAsync({
        id: appointment.id,
        input: pendingPayload,
        scope,
      });
      if (draftAttachments.length > 0) {
        await uploadDraftFiles(result.appointment.id);
      }
      if (shouldCelebrate) {
        triggerEffect('confetti', origin);
      }
      setIsScopeDialogOpen(false);
      setPendingPayload(null);
      pendingOriginRef.current = undefined;
      resetAndClose();
    } catch {
      // Erros tratados pelo react-query
    }
  }

  return (
    <Modal
      open={open}
      onClose={resetAndClose}
      title={isEditing ? 'Editar consulta' : 'Nova consulta'}
    >
      <form onSubmit={handleSubmit} className="space-y-4">
        {/* Campo Especialidade com Autocomplete e Tags Sugeridas */}
        <div>
          <Field
            id="appointment-specialty"
            label="Especialidade"
            value={specialty}
            onChange={(event) => setSpecialty(event.target.value)}
            placeholder="Selecione ou digite (ex: Psiquiatria)"
            list="specialty-list"
            required
          />
          <datalist id="specialty-list">
            {availableSpecialties.map((spec) => (
              <option key={spec} value={spec} />
            ))}
          </datalist>

          {/* Sugestões rápidas em chips/tags */}
          <div className="mt-1.5 flex flex-wrap items-center gap-1.5">
            <span className="text-xs text-slate-400 dark:text-slate-500">Sugestões:</span>
            {availableSpecialties.slice(0, 6).map((spec) => (
              <button
                key={spec}
                type="button"
                onClick={() => setSpecialty(spec)}
                className={`rounded-md px-2 py-0.5 text-xs transition-colors ${
                  specialty.toLowerCase() === spec.toLowerCase()
                    ? 'bg-indigo-600 text-white font-medium dark:bg-indigo-600'
                    : 'bg-slate-100 text-slate-600 hover:bg-slate-200 dark:bg-slate-800 dark:text-slate-300 dark:hover:bg-slate-700'
                }`}
              >
                {spec}
              </button>
            ))}
          </div>
        </div>

        <Field
          id="appointment-professional"
          label="Profissional"
          value={professionalName}
          onChange={(event) => setProfessionalName(event.target.value)}
          placeholder="ex: Dra. Ana Souza"
          required
        />
        <Field
          id="appointment-at"
          label="Data e hora da consulta"
          type="datetime-local"
          value={appointmentAt}
          onChange={(event) => handleAppointmentAtChange(event.target.value)}
          required
        />

        {/* Campo de Duração com Presets Rápidos e Personalizado */}
        <div className="space-y-2">
          <label className="block text-xs font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400">
            Duração <span className="text-red-500">*</span>
          </label>
          <div
            className="flex flex-wrap items-center gap-1.5"
            role="group"
            aria-label="Presets de duração da consulta"
          >
            {APPOINTMENT_DURATION_PRESETS.map((preset) => (
              <button
                key={preset.value}
                type="button"
                onClick={() => handlePresetSelect(preset.value)}
                className={`rounded-lg px-3 py-1.5 text-xs font-medium transition-colors ${
                  durationPreset === preset.value
                    ? 'bg-indigo-600 text-white font-semibold shadow-sm'
                    : 'bg-slate-100 text-slate-700 hover:bg-slate-200 dark:bg-slate-800 dark:text-slate-300 dark:hover:bg-slate-700'
                }`}
              >
                {preset.label}
              </button>
            ))}
            <button
              type="button"
              onClick={() => handlePresetSelect('custom')}
              className={`rounded-lg px-3 py-1.5 text-xs font-medium transition-colors ${
                durationPreset === 'custom'
                  ? 'bg-indigo-600 text-white font-semibold shadow-sm'
                  : 'bg-slate-100 text-slate-700 hover:bg-slate-200 dark:bg-slate-800 dark:text-slate-300 dark:hover:bg-slate-700'
              }`}
            >
              Personalizado
            </button>
          </div>

          {durationPreset !== 'custom' && previewEndFormatted && (
            <p className="text-xs text-slate-500 dark:text-slate-400">
              Término previsto:{' '}
              <span className="font-semibold text-slate-700 dark:text-slate-200">
                {previewEndFormatted}
              </span>
            </p>
          )}

          {durationPreset === 'custom' && (
            <div className="pt-1">
              <Field
                id="appointment-end-time"
                label="Data e hora de término"
                type="datetime-local"
                value={customEndTime}
                onChange={(event) => handleCustomEndTimeChange(event.target.value)}
                required
              />
            </div>
          )}

          {timeValidationError && (
            <p className="text-xs font-medium text-red-600 dark:text-red-400" role="alert">
              {timeValidationError}
            </p>
          )}
        </div>
        {/* Seletor de Recorrência */}
        <RecurrenceSelector
          value={recurrence}
          onChange={setRecurrence}
          startDate={appointmentAt ? appointmentAt.slice(0, 10) : undefined}
        />

        <Select
          id="appointment-status"
          label="Status"
          value={status}
          onChange={(event) => setStatus(event.target.value as AppointmentStatus)}
        >
          {Object.entries(STATUS_LABELS).map(([value, label]) => (
            <option key={value} value={value}>
              {label}
            </option>
          ))}
        </Select>

        <div>
          <label className="mb-1.5 block text-sm font-medium text-slate-700 dark:text-slate-300">
            Visibilidade
          </label>
          <div className="grid grid-cols-2 gap-3">
            <button
              type="button"
              onClick={() => setVisibility('personal')}
              aria-pressed={visibility === 'personal'}
              className={`flex items-center justify-center gap-2 rounded-lg border p-2.5 text-sm font-medium transition ${
                visibility === 'personal'
                  ? 'border-emerald-500 bg-emerald-50 text-emerald-700 dark:bg-emerald-950/60 dark:text-emerald-300'
                  : 'border-slate-200 text-slate-600 hover:bg-slate-50 dark:border-slate-700 dark:text-slate-400 dark:hover:bg-slate-800'
              }`}
            >
              <Lock className="h-4 w-4" />
              Pessoal
            </button>
            <button
              type="button"
              onClick={() => setVisibility('public')}
              aria-pressed={visibility === 'public'}
              className={`flex items-center justify-center gap-2 rounded-lg border p-2.5 text-sm font-medium transition ${
                visibility === 'public'
                  ? 'border-blue-500 bg-blue-50 text-blue-700 dark:bg-blue-950/60 dark:text-blue-300'
                  : 'border-slate-200 text-slate-600 hover:bg-slate-50 dark:border-slate-700 dark:text-slate-400 dark:hover:bg-slate-800'
              }`}
            >
              <Globe className="h-4 w-4" />
              Pública
            </button>
          </div>
          <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
            {visibility === 'personal'
              ? 'Visível apenas no perfil do paciente selecionado.'
              : 'Visível para todos os membros da família no calendário e consultas.'}
          </p>
        </div>

        <CollapsibleSection title="Pré-consulta (o que levar, dúvidas, sintomas)">
          <textarea
            id="appointment-pre-notes"
            value={preNotes}
            onChange={(event) => setPreNotes(event.target.value)}
            rows={3}
            placeholder="ex: Levar exames de sangue, relatar insônia..."
            className="w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm text-slate-700 outline-none focus:border-indigo-400 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100 dark:placeholder:text-slate-500 dark:focus:border-indigo-500"
          />
        </CollapsibleSection>

        <CollapsibleSection title="Pós-consulta (resumo, orientações)">
          <textarea
            id="appointment-post-notes"
            value={postNotes}
            onChange={(event) => setPostNotes(event.target.value)}
            rows={3}
            placeholder="ex: Ajuste de dose, orientações do médico..."
            className="w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm text-slate-700 outline-none focus:border-indigo-400 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100 dark:placeholder:text-slate-500 dark:focus:border-indigo-500"
          />
          <Field
            id="appointment-return-date"
            label="Agendar retorno (opcional)"
            type="datetime-local"
            value={returnDate}
            onChange={(event) => setReturnDate(event.target.value)}
          />
          {returnDate && (
            <p className="text-xs text-slate-500 dark:text-slate-400">
              Uma nova consulta será criada automaticamente como "Agendada" para
              essa data, com a mesma especialidade e profissional.
            </p>
          )}
        </CollapsibleSection>

        {/* Seção de Anexos (Receitas, Atestados, Exames) */}
        <CollapsibleSection
          title={`Documentos e Receitas ${
            (appointment?.attachments?.length ?? 0) + draftAttachments.length > 0
              ? `(${
                  (appointment?.attachments?.length ?? 0) +
                  draftAttachments.length
                })`
              : ''
          }`}
          defaultOpen={
            (appointment?.attachments?.length ?? 0) > 0 ||
            draftAttachments.length > 0
          }
        >
          <div className="space-y-3">
            {/* Anexos existentes já salvos (se estiver editando) */}
            {appointment?.attachments && appointment.attachments.length > 0 && (
              <div className="space-y-2">
                <p className="text-xs font-semibold uppercase tracking-wider text-slate-400 dark:text-slate-500">
                  Documentos já anexados
                </p>
                <div className="space-y-1.5">
                  {appointment.attachments.map((att) => (
                    <div
                      key={att.id}
                      className="flex items-center justify-between rounded-lg border border-slate-200 bg-slate-50 p-2.5 text-xs dark:border-slate-800 dark:bg-slate-800/60"
                    >
                      <div className="flex items-center gap-2 min-w-0">
                        <FileText className="h-4 w-4 shrink-0 text-indigo-500 dark:text-indigo-400" />
                        <div className="min-w-0 truncate">
                          <a
                            href={att.filePath}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="font-medium text-slate-700 hover:text-indigo-600 hover:underline truncate block dark:text-slate-200 dark:hover:text-indigo-400"
                          >
                            {att.fileName}
                          </a>
                          <span className="text-slate-400 dark:text-slate-500">
                            {ATTACHMENT_CATEGORY_LABELS[att.category]} ·{' '}
                            {formatBytes(att.fileSize)}
                            {att.expiresAt &&
                              ` · Válido até ${formatDate(att.expiresAt)}`}
                          </span>
                        </div>
                      </div>
                      <button
                        type="button"
                        onClick={() =>
                          deleteAttachment.mutate({
                            appointmentId: appointment.id,
                            attachmentId: att.id,
                          })
                        }
                        className="rounded p-1 text-slate-400 hover:bg-red-50 hover:text-red-600 dark:hover:bg-red-950/40 dark:hover:text-red-400"
                        title="Remover anexo"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {/* Lista de novos arquivos a serem anexados */}
            {draftAttachments.length > 0 && (
              <div className="space-y-2">
                <p className="text-xs font-semibold uppercase tracking-wider text-indigo-600 dark:text-indigo-400">
                  Novos arquivos para envio ({draftAttachments.length})
                </p>
                <div className="space-y-2.5">
                  {draftAttachments.map((draft) => (
                    <div
                      key={draft.id}
                      className="rounded-lg border border-indigo-100 bg-indigo-50/50 p-3 space-y-2.5 text-xs dark:border-indigo-900/40 dark:bg-indigo-950/20"
                    >
                      <div className="flex items-start justify-between gap-2">
                        <div className="flex items-center gap-2 min-w-0">
                          <Paperclip className="h-4 w-4 shrink-0 text-indigo-500 dark:text-indigo-400" />
                          <span className="font-medium text-slate-700 truncate dark:text-slate-200">
                            {draft.file.name}
                          </span>
                          <span className="text-slate-400 shrink-0 dark:text-slate-500">
                            ({formatBytes(draft.file.size)})
                          </span>
                        </div>
                        <button
                          type="button"
                          onClick={() => removeDraft(draft.id)}
                          className="rounded p-1 text-slate-400 hover:bg-red-50 hover:text-red-500 dark:hover:bg-red-950/40 dark:hover:text-red-400"
                          title="Remover arquivo"
                        >
                          <X className="h-3.5 w-3.5" />
                        </button>
                      </div>

                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                        <div>
                          <label className="block text-[11px] font-medium text-slate-500 mb-1 dark:text-slate-400">
                            Tipo de documento
                          </label>
                          <select
                            value={draft.category}
                            onChange={(e) =>
                              updateDraft(draft.id, {
                                category: e.target.value as AttachmentCategory,
                              })
                            }
                            className="w-full rounded border border-slate-200 bg-white px-2 py-1.5 text-xs text-slate-700 outline-none focus:border-indigo-400 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100 dark:focus:border-indigo-500"
                          >
                            {Object.entries(ATTACHMENT_CATEGORY_LABELS).map(
                              ([catValue, catLabel]) => (
                                <option key={catValue} value={catValue}>
                                  {catLabel}
                                </option>
                              ),
                            )}
                          </select>
                        </div>

                        <div>
                          <label className="block text-[11px] font-medium text-slate-500 mb-1 dark:text-slate-400">
                            Validade (opcional)
                          </label>
                          <input
                            type="date"
                            value={draft.expiresAt}
                            onChange={(e) =>
                              updateDraft(draft.id, {
                                expiresAt: e.target.value,
                                has30DaysExpiry: false,
                              })
                            }
                            className="w-full rounded border border-slate-200 bg-white px-2 py-1 text-xs text-slate-700 outline-none focus:border-indigo-400 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100 dark:focus:border-indigo-500"
                          />
                        </div>
                      </div>

                      {/* Checkbox de validade de 30 dias */}
                      <label className="flex items-center gap-2 cursor-pointer pt-0.5">
                        <input
                          type="checkbox"
                          checked={draft.has30DaysExpiry}
                          onChange={(e) =>
                            toggle30DaysExpiry(draft.id, e.target.checked)
                          }
                          className="h-3.5 w-3.5 rounded border-slate-300 text-indigo-600 focus:ring-indigo-500 dark:border-slate-700 dark:bg-slate-800"
                        />
                        <span className="text-slate-600 font-medium dark:text-slate-300">
                          Esse documento tem validade de 30 dias
                        </span>
                      </label>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {/* Input para selecionar arquivos */}
            <div>
              <label className="flex flex-col items-center justify-center gap-1.5 rounded-lg border-2 border-dashed border-slate-200 p-4 text-center cursor-pointer hover:border-indigo-400 hover:bg-slate-50 transition-colors dark:border-slate-700 dark:hover:border-indigo-500 dark:hover:bg-slate-800/50">
                <Upload className="h-5 w-5 text-slate-400 dark:text-slate-500" />
                <span className="text-xs font-medium text-slate-600 dark:text-slate-300">
                  Clique ou arraste para anexar receitas ou exames
                </span>
                <span className="text-[11px] text-slate-400 dark:text-slate-500">
                  PDF, JPG, PNG, WEBP (até 25MB cada)
                </span>
                <input
                  type="file"
                  multiple
                  accept=".pdf,image/jpeg,image/png,image/webp"
                  onChange={handleFileSelect}
                  className="hidden"
                />
              </label>
            </div>

            {attachmentError && (
              <p className="text-xs text-red-600">{attachmentError}</p>
            )}
          </div>
        </CollapsibleSection>

        {error && (
          <p className="text-sm text-red-600">Erro ao salvar: {error.message}</p>
        )}

        <div className="flex justify-end gap-2">
          <Button type="button" variant="secondary" onClick={resetAndClose}>
            Cancelar
          </Button>
          <Button type="submit" disabled={isPending}>
            {isPending ? 'Salvando...' : 'Salvar'}
          </Button>
        </div>
      </form>
      {isScopeDialogOpen && (
        <RecurrenceActionDialog
          open={isScopeDialogOpen}
          action="edit"
          isLoading={isPending}
          onClose={() => {
            setIsScopeDialogOpen(false);
            setPendingPayload(null);
          }}
          onConfirm={handleConfirmScope}
        />
      )}
    </Modal>
  );
}
