import { useState } from 'react';
import { Link } from 'react-router-dom';
import type { Appointment, AppointmentAttachment, RecurrenceScope } from '@health-tracker/shared';
import { ATTACHMENT_CATEGORY_LABELS } from '@health-tracker/shared';
import {
  ArrowRight,
  Download,
  ExternalLink,
  FileText,
  Globe,
  ImageIcon,
  ListChecks,
  Lock,
  Paperclip,
  Pencil,
  Plus,
  Trash2,
  Repeat,
} from 'lucide-react';
import {
  useAppointments,
  useDeleteAppointment,
  useDeleteAppointmentAttachment,
} from '../hooks/useAppointments';
import { formatDateTime } from '../../../lib/date';
import { formatAppointmentInterval } from '../utils/duration';
import { getAttachmentExpirationInfo } from '../utils/attachments';
import { Card } from '../../../components/ui/Card';
import { Button } from '../../../components/ui/Button';
import { AppointmentFormModal } from './AppointmentFormModal';
import { AppointmentPrepProgressBadge } from './AppointmentPrepProgressBadge';
import { RecurrenceActionDialog } from '../../../components/calendar/RecurrenceActionDialog';

type Tab = 'scheduled' | 'completed';

const TAB_LABELS: Record<Tab, string> = {
  scheduled: 'Agendadas',
  completed: 'Realizadas',
};

function AttachmentItem({
  attachment,
  appointmentId,
}: {
  attachment: AppointmentAttachment;
  appointmentId: string;
}) {
  const deleteAttachment = useDeleteAppointmentAttachment();
  const isImage = attachment.fileType.startsWith('image/');
  const expiryInfo = getAttachmentExpirationInfo(attachment.expiresAt);

  return (
    <div className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-slate-200 bg-white p-2.5 text-xs dark:border-slate-750 dark:border-slate-800 dark:bg-slate-800/80">
      <div className="flex items-center gap-2 min-w-0">
        {isImage ? (
          <ImageIcon className="h-4 w-4 shrink-0 text-indigo-500 dark:text-indigo-400" />
        ) : (
          <FileText className="h-4 w-4 shrink-0 text-indigo-500 dark:text-indigo-400" />
        )}
        <div className="min-w-0">
          <p className="font-medium text-slate-800 truncate max-w-[200px] sm:max-w-xs dark:text-slate-100">
            {attachment.fileName}
          </p>
          <div className="flex flex-wrap items-center gap-1.5 mt-0.5">
            <span className="rounded bg-slate-100 px-1.5 py-0.5 text-[10px] font-medium text-slate-600 dark:bg-slate-700 dark:text-slate-300">
              {ATTACHMENT_CATEGORY_LABELS[attachment.category]}
            </span>
            {expiryInfo && (
              <span
                className={`rounded border px-1.5 py-0.5 text-[10px] font-medium ${expiryInfo.className} dark:bg-opacity-20`}
              >
                {expiryInfo.label}
              </span>
            )}
          </div>
        </div>
      </div>

      <div className="flex shrink-0 items-center gap-1">
        <a
          href={attachment.filePath}
          target="_blank"
          rel="noopener noreferrer"
          className="rounded p-1.5 text-slate-400 hover:bg-indigo-50 hover:text-indigo-600 dark:hover:bg-indigo-950/40 dark:hover:text-indigo-400"
          title="Visualizar documento"
        >
          <ExternalLink className="h-3.5 w-3.5" />
        </a>
        <a
          href={attachment.filePath}
          download={attachment.fileName}
          className="rounded p-1.5 text-slate-400 hover:bg-indigo-50 hover:text-indigo-600 dark:hover:bg-indigo-950/40 dark:hover:text-indigo-400"
          title="Baixar documento"
        >
          <Download className="h-3.5 w-3.5" />
        </a>
        <button
          type="button"
          onClick={() =>
            deleteAttachment.mutate({
              appointmentId,
              attachmentId: attachment.id,
            })
          }
          className="rounded p-1.5 text-slate-400 hover:bg-red-50 hover:text-red-600 dark:hover:bg-red-950/40 dark:hover:text-red-400"
          title="Excluir anexo"
        >
          <Trash2 className="h-3.5 w-3.5" />
        </button>
      </div>
    </div>
  );
}

export function AppointmentList() {
  const [tab, setTab] = useState<Tab>('scheduled');
  const { data: appointments, isLoading, isError } = useAppointments(tab);
  const deleteAppointment = useDeleteAppointment();

  const [formOpen, setFormOpen] = useState(false);
  const [editing, setEditing] = useState<Appointment | null>(null);
  const [deletingAppointment, setDeletingAppointment] = useState<Appointment | null>(null);
  const [isDeleteScopeOpen, setIsDeleteScopeOpen] = useState(false);

  function openCreate() {
    setEditing(null);
    setFormOpen(true);
  }

  function openEdit(appointment: Appointment) {
    setEditing(appointment);
    setFormOpen(true);
  }

  function closeForm() {
    setFormOpen(false);
    setEditing(null);
  }

  function handleDeleteClick(appointment: Appointment) {
    const isRecurring = Boolean(
      appointment.isRecurring ||
      appointment.recurringAppointmentId ||
      appointment.recurrenceRule ||
      appointment.recurrence
    );
    if (isRecurring) {
      setDeletingAppointment(appointment);
      setIsDeleteScopeOpen(true);
    } else {
      deleteAppointment.mutate(appointment.id);
    }
  }

  async function handleConfirmDeleteScope(scope: RecurrenceScope) {
    if (!deletingAppointment) return;
    try {
      await deleteAppointment.mutateAsync({
        id: deletingAppointment.id,
        scope,
        from: deletingAppointment.appointmentAt,
      });
      setIsDeleteScopeOpen(false);
      setDeletingAppointment(null);
    } catch {
      // tratado pelo react-query
    }
  }

  return (
    <div>
      <div className="mb-3 flex items-center justify-between">
        <h2 className="text-sm font-semibold uppercase tracking-wide text-slate-500">
          Consultas médicas
        </h2>
        <Button variant="secondary" onClick={openCreate}>
          <Plus className="h-4 w-4" />
          Nova
        </Button>
      </div>

      <div className="mb-4 flex gap-2">
        {(Object.keys(TAB_LABELS) as Tab[]).map((value) => (
          <button
            key={value}
            type="button"
            onClick={() => setTab(value)}
            className={`rounded-lg px-3 py-1.5 text-sm font-medium transition-colors ${
              tab === value
                ? 'bg-indigo-600 text-white'
                : 'bg-slate-100 text-slate-600 hover:bg-slate-200 dark:bg-slate-800 dark:text-slate-300 dark:hover:bg-slate-700'
            }`}
          >
            {TAB_LABELS[value]}
          </button>
        ))}
      </div>

      {isLoading && <p className="text-sm text-slate-500 dark:text-slate-400">Carregando...</p>}
      {isError && <p className="text-sm text-red-600 dark:text-red-400">Erro ao carregar consultas.</p>}
      {appointments && appointments.length === 0 && (
        <p className="text-sm text-slate-500 dark:text-slate-400">
          Nenhuma consulta {tab === 'scheduled' ? 'agendada' : 'realizada'} ainda.
        </p>
      )}

      <ul className="space-y-3">
        {appointments?.map((appointment) => (
          <li key={appointment.id}>
            <Card className="flex flex-col gap-3">
              <div className="flex items-start justify-between gap-3">
                <div className="min-w-0 space-y-1">
                  {/* Tag de Especialidade */}
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="inline-flex items-center rounded-full bg-indigo-50 px-2.5 py-0.5 text-xs font-semibold text-indigo-700 border border-indigo-100 dark:bg-indigo-950/60 dark:text-indigo-300 dark:border-indigo-800">
                      {appointment.specialty}
                    </span>
                    {appointment.status === 'draft' && (
                      <span className="rounded-md bg-amber-50 px-2 py-0.5 text-[10px] font-semibold text-amber-700 border border-amber-200 dark:bg-amber-950/40 dark:text-amber-300 dark:border-amber-800 uppercase tracking-wider">
                        Rascunho
                      </span>
                    )}
                    {Boolean(appointment.isRecurring || appointment.recurringAppointmentId || appointment.recurrenceRule || appointment.recurrence) && (
                      <span className="inline-flex items-center gap-1 rounded-full bg-slate-100 px-2 py-0.5 text-[10px] font-medium text-slate-600 dark:bg-slate-800 dark:text-slate-300">
                        <Repeat className="h-3 w-3" />
                        Recorrente
                      </span>
                    )}
                    {appointment.visibility === 'public' ? (
                      <span
                        data-testid="visibility-badge-public"
                        className="inline-flex items-center gap-1 rounded-full bg-blue-50 px-2 py-0.5 text-[10px] font-medium text-blue-700 border border-blue-200 dark:bg-blue-950/40 dark:text-blue-300 dark:border-blue-800"
                      >
                        <Globe className="h-3 w-3" />
                        Pública
                      </span>
                    ) : (
                      <span
                        data-testid="visibility-badge-personal"
                        className="inline-flex items-center gap-1 rounded-full bg-slate-100 px-2 py-0.5 text-[10px] font-medium text-slate-600 border border-slate-200 dark:bg-slate-800 dark:text-slate-300 dark:border-slate-700"
                      >
                        <Lock className="h-3 w-3" />
                        Pessoal
                      </span>
                    )}
                    <span className="text-sm font-medium text-slate-800 dark:text-slate-100">
                      {appointment.professionalName}
                    </span>
                    <AppointmentPrepProgressBadge summary={appointment.prepSummary} />
                  </div>

                  <p className="text-xs text-slate-400 dark:text-slate-500">
                    {formatAppointmentInterval(
                      appointment.appointmentAt,
                      appointment.endTime,
                    )}
                  </p>
                </div>

                <div className="flex shrink-0 items-center gap-1">
                  <Link
                    to={`/consultas/${appointment.id}`}
                    className="inline-flex items-center gap-1 rounded-lg border border-indigo-200 bg-indigo-50 px-2.5 py-1.5 text-xs font-semibold text-indigo-700 transition-colors hover:bg-indigo-100 dark:border-indigo-800/60 dark:bg-indigo-950/60 dark:text-indigo-300 dark:hover:bg-indigo-900/60"
                  >
                    <ListChecks className="h-3.5 w-3.5" />
                    <span>{appointment.prepSummary?.totalItems ? 'Abrir roteiro' : 'Preparar'}</span>
                    <ArrowRight className="h-3 w-3" />
                  </Link>
                  <button
                    type="button"
                    onClick={() => openEdit(appointment)}
                    className="rounded-lg p-2 text-slate-400 hover:bg-indigo-50 hover:text-indigo-600 dark:hover:bg-indigo-950/40 dark:hover:text-indigo-400"
                    aria-label="Editar consulta"
                  >
                    <Pencil className="h-4 w-4" />
                  </button>
                  <button
                    type="button"
                    onClick={() => handleDeleteClick(appointment)}
                    className="rounded-lg p-2 text-slate-400 hover:bg-red-50 hover:text-red-600 dark:hover:bg-red-950/40 dark:hover:text-red-400"
                    aria-label="Remover consulta"
                  >
                    <Trash2 className="h-4 w-4" />
                  </button>
                </div>
              </div>

              {appointment.preNotes && (
                <p className="text-xs text-slate-600 bg-slate-50 rounded-lg p-2 border border-slate-100 dark:bg-slate-850 dark:border-slate-800 dark:bg-slate-800/60 dark:text-slate-300">
                  <span className="font-semibold text-slate-700 dark:text-slate-200">Pré-consulta:</span>{' '}
                  {appointment.preNotes}
                </p>
              )}
              {appointment.postNotes && (
                <p className="text-xs text-slate-600 bg-slate-50 rounded-lg p-2 border border-slate-100 dark:bg-slate-850 dark:border-slate-800 dark:bg-slate-800/60 dark:text-slate-300">
                  <span className="font-semibold text-slate-700 dark:text-slate-200">Pós-consulta:</span>{' '}
                  {appointment.postNotes}
                </p>
              )}
              {appointment.returnDate && (
                <p className="text-xs font-medium text-indigo-600 dark:text-indigo-400">
                  Retorno agendado: {formatDateTime(appointment.returnDate)}
                </p>
              )}

              {/* Lista de Documentos Anexados */}
              {appointment.attachments && appointment.attachments.length > 0 && (
                <div className="mt-1 space-y-1.5 border-t border-slate-100 pt-2.5 dark:border-slate-800">
                  <div className="flex items-center gap-1.5 text-xs font-medium text-slate-500 dark:text-slate-400">
                    <Paperclip className="h-3.5 w-3.5 text-indigo-500 dark:text-indigo-400" />
                    <span>Documentos e Receitas ({appointment.attachments.length})</span>
                  </div>
                  <div className="space-y-1.5">
                    {appointment.attachments.map((attachment) => (
                      <AttachmentItem
                        key={attachment.id}
                        attachment={attachment}
                        appointmentId={appointment.id}
                      />
                    ))}
                  </div>
                </div>
              )}
            </Card>
          </li>
        ))}
      </ul>

      <AppointmentFormModal open={formOpen} onClose={closeForm} appointment={editing} />

      {isDeleteScopeOpen && (
        <RecurrenceActionDialog
          open={isDeleteScopeOpen}
          action="delete"
          isLoading={deleteAppointment.isPending}
          onClose={() => {
            setIsDeleteScopeOpen(false);
            setDeletingAppointment(null);
          }}
          onConfirm={handleConfirmDeleteScope}
        />
      )}
    </div>
  );
}
