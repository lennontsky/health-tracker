import { useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import type { AppointmentStatus } from '@health-tracker/shared';
import {
  ArrowLeft,
  Calendar,
  FileText,
  Globe,
  ListChecks,
  Lock,
  MessageSquareText,
  Pencil,
  Repeat,
} from 'lucide-react';
import { useAppointmentDetail } from '../features/appointments/hooks/useAppointments';
import { formatAppointmentInterval } from '../features/appointments/utils/duration';
import { AppointmentFormModal } from '../features/appointments/components/AppointmentFormModal';
import { AppointmentPrepTab } from '../features/appointments/components/AppointmentPrepTab';
import { AppointmentFeedbackTab } from '../features/appointments/components/AppointmentFeedbackTab';
import { AppointmentDocumentsTab } from '../features/appointments/components/AppointmentDocumentsTab';
import { Badge, Button, Card } from '../components/ui';
import { formatDateTime } from '../lib/date';

type HubTab = 'prep' | 'feedback' | 'documents';

const STATUS_BADGE: Record<
  AppointmentStatus,
  { label: string; variant: 'indigo' | 'emerald' | 'amber' | 'rose' | 'neutral' }
> = {
  scheduled: { label: 'Agendada', variant: 'indigo' },
  completed: { label: 'Realizada', variant: 'emerald' },
  draft: { label: 'Rascunho', variant: 'amber' },
  cancelled: { label: 'Cancelada', variant: 'rose' },
};

export function AppointmentDetailPage() {
  const { id } = useParams<{ id: string }>();
  const { data: appointment, isLoading, isError } = useAppointmentDetail(id);
  const [activeTab, setActiveTab] = useState<HubTab>('prep');
  const [editModalOpen, setEditModalOpen] = useState(false);

  if (isLoading) {
    return (
      <div className="space-y-4">
        <Link
          to="/consultas"
          className="inline-flex items-center gap-1.5 text-sm font-medium text-slate-500 hover:text-slate-800 dark:text-slate-400 dark:hover:text-slate-100"
        >
          <ArrowLeft className="h-4 w-4" />
          Voltar para consultas
        </Link>
        <Card className="p-6">
          <p className="text-sm text-slate-500 dark:text-slate-400">
            Carregando detalhes da consulta...
          </p>
        </Card>
      </div>
    );
  }

  if (isError || !appointment) {
    return (
      <div className="space-y-4">
        <Link
          to="/consultas"
          className="inline-flex items-center gap-1.5 text-sm font-medium text-slate-500 hover:text-slate-800 dark:text-slate-400 dark:hover:text-slate-100"
        >
          <ArrowLeft className="h-4 w-4" />
          Voltar para consultas
        </Link>
        <Card className="p-6">
          <p className="text-sm font-medium text-rose-600 dark:text-rose-400">
            Não foi possível carregar esta consulta.
          </p>
        </Card>
      </div>
    );
  }

  const totalItems = appointment.prepSummary.totalItems;
  const checkedItems = appointment.prepSummary.checkedItems;
  const progressPercent =
    totalItems > 0 ? Math.round((checkedItems / totalItems) * 100) : 0;
  const statusInfo = STATUS_BADGE[appointment.status];
  const isRecurring = Boolean(
    appointment.isRecurring ||
      appointment.recurringAppointmentId ||
      appointment.recurrenceRule ||
      appointment.recurrence,
  );
  const attachmentsCount = appointment.attachments?.length ?? 0;

  return (
    <div className="mx-auto max-w-3xl space-y-5">
      <div className="flex items-center justify-between gap-3">
        <Link
          to="/consultas"
          className="inline-flex items-center gap-1.5 text-sm font-medium text-slate-500 transition-colors hover:text-slate-800 dark:text-slate-400 dark:hover:text-slate-100"
        >
          <ArrowLeft className="h-4 w-4" />
          Voltar para consultas
        </Link>

        <Button
          type="button"
          variant="secondary"
          onClick={() => setEditModalOpen(true)}
        >
          <Pencil className="h-3.5 w-3.5" />
          Editar consulta
        </Button>
      </div>

      {/* Cabeçalho do Hub da Consulta */}
      <Card className="overflow-hidden p-0">
        <div
          className="h-1 w-full bg-slate-100 dark:bg-slate-800"
          aria-hidden="true"
        >
          <div
            className="h-full bg-indigo-600 transition-all duration-300 dark:bg-indigo-500"
            style={{ width: `${progressPercent}%` }}
          />
        </div>

        <div className="space-y-3 p-5 sm:p-6">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex flex-wrap items-center gap-2">
              <Badge variant="indigo">{appointment.specialty}</Badge>
              <Badge variant={statusInfo.variant}>{statusInfo.label}</Badge>
              {appointment.visibility === 'public' ? (
                <Badge
                  variant="indigo"
                  size="sm"
                  icon={<Globe className="h-3 w-3" />}
                >
                  Pública
                </Badge>
              ) : (
                <Badge
                  variant="neutral"
                  size="sm"
                  icon={<Lock className="h-3 w-3" />}
                >
                  Pessoal
                </Badge>
              )}
              {isRecurring && (
                <Badge
                  variant="neutral"
                  size="sm"
                  icon={<Repeat className="h-3 w-3" />}
                >
                  Recorrente
                </Badge>
              )}
            </div>

            {totalItems > 0 && (
              <span className="text-xs font-medium text-slate-500 dark:text-slate-400">
                {checkedItems} de {totalItems}{' '}
                {totalItems === 1 ? 'tópico abordado' : 'tópicos abordados'}
              </span>
            )}
          </div>

          <div>
            <h1 className="text-xl font-bold text-slate-800 sm:text-2xl dark:text-slate-100">
              {appointment.professionalName}
            </h1>
            <p className="mt-1 flex items-center gap-1.5 text-sm text-slate-500 dark:text-slate-400">
              <Calendar className="h-4 w-4 shrink-0 text-indigo-500 dark:text-indigo-400" />
              <span>
                {formatAppointmentInterval(
                  appointment.appointmentAt,
                  appointment.endTime,
                )}
              </span>
            </p>
            {appointment.returnDate && (
              <p className="mt-1 text-xs font-medium text-indigo-600 dark:text-indigo-400">
                Retorno agendado: {formatDateTime(appointment.returnDate)}
              </p>
            )}
          </div>
        </div>

        {/* Navegação principal do Hub (3 abas) */}
        <div
          role="tablist"
          aria-label="Seções da consulta"
          className="flex items-center gap-1.5 overflow-x-auto border-t border-slate-100 bg-slate-50/70 px-4 py-2.5 sm:px-6 dark:border-slate-800 dark:bg-slate-800/40"
        >
          <button
            type="button"
            role="tab"
            aria-selected={activeTab === 'prep'}
            onClick={() => setActiveTab('prep')}
            className={`inline-flex shrink-0 items-center gap-2 rounded-lg px-3.5 py-2 text-sm font-medium transition-colors ${
              activeTab === 'prep'
                ? 'bg-white text-indigo-600 shadow-xs dark:bg-slate-900 dark:text-indigo-400'
                : 'text-slate-600 hover:bg-slate-200/70 hover:text-slate-900 dark:text-slate-300 dark:hover:bg-slate-800 dark:hover:text-slate-100'
            }`}
          >
            <ListChecks className="h-4 w-4" />
            <span>Roteiro</span>
            {totalItems > 0 && (
              <span className="rounded-full bg-indigo-50 px-2 py-0.5 text-[11px] font-semibold text-indigo-700 dark:bg-indigo-950/60 dark:text-indigo-300">
                {checkedItems}/{totalItems}
              </span>
            )}
          </button>

          <button
            type="button"
            role="tab"
            aria-selected={activeTab === 'feedback'}
            onClick={() => setActiveTab('feedback')}
            className={`inline-flex shrink-0 items-center gap-2 rounded-lg px-3.5 py-2 text-sm font-medium transition-colors ${
              activeTab === 'feedback'
                ? 'bg-white text-indigo-600 shadow-xs dark:bg-slate-900 dark:text-indigo-400'
                : 'text-slate-600 hover:bg-slate-200/70 hover:text-slate-900 dark:text-slate-300 dark:hover:bg-slate-800 dark:hover:text-slate-100'
            }`}
          >
            <MessageSquareText className="h-4 w-4" />
            <span>Feedback do Médico</span>
            {appointment.postNotes?.trim() && (
              <span
                className="h-2 w-2 rounded-full bg-emerald-500"
                aria-label="Feedback preenchido"
              />
            )}
          </button>

          <button
            type="button"
            role="tab"
            aria-selected={activeTab === 'documents'}
            onClick={() => setActiveTab('documents')}
            className={`inline-flex shrink-0 items-center gap-2 rounded-lg px-3.5 py-2 text-sm font-medium transition-colors ${
              activeTab === 'documents'
                ? 'bg-white text-indigo-600 shadow-xs dark:bg-slate-900 dark:text-indigo-400'
                : 'text-slate-600 hover:bg-slate-200/70 hover:text-slate-900 dark:text-slate-300 dark:hover:bg-slate-800 dark:hover:text-slate-100'
            }`}
          >
            <FileText className="h-4 w-4" />
            <span>Documentos</span>
            {attachmentsCount > 0 && (
              <span className="rounded-full bg-slate-200/80 px-2 py-0.5 text-[11px] font-semibold text-slate-700 dark:bg-slate-700 dark:text-slate-200">
                {attachmentsCount}
              </span>
            )}
          </button>
        </div>
      </Card>

      {activeTab === 'prep' && <AppointmentPrepTab appointment={appointment} />}
      {activeTab === 'feedback' && (
        <AppointmentFeedbackTab appointment={appointment} />
      )}
      {activeTab === 'documents' && (
        <AppointmentDocumentsTab appointment={appointment} />
      )}

      <AppointmentFormModal
        open={editModalOpen}
        onClose={() => setEditModalOpen(false)}
        appointment={appointment}
      />
    </div>
  );
}
