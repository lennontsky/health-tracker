import { useEffect, useState } from 'react';
import type { AppointmentDetail } from '@health-tracker/shared';
import { CheckCircle2, CalendarPlus, Save } from 'lucide-react';
import { useUpdateAppointment } from '../hooks/useAppointments';
import { localInputToISO } from '../../../lib/date';
import { Badge, Button, Card, Field, Textarea } from '../../../components/ui';

type AppointmentFeedbackTabProps = {
  appointment: AppointmentDetail;
};

export function AppointmentFeedbackTab({ appointment }: AppointmentFeedbackTabProps) {
  const [postNotes, setPostNotes] = useState(appointment.postNotes ?? '');
  const [markCompleted, setMarkCompleted] = useState(
    appointment.status === 'completed',
  );
  const [returnDate, setReturnDate] = useState('');
  const [savedNotice, setSavedNotice] = useState(false);

  const updateAppointment = useUpdateAppointment();

  useEffect(() => {
    setPostNotes(appointment.postNotes ?? '');
    setMarkCompleted(appointment.status === 'completed');
  }, [appointment.id, appointment.postNotes, appointment.status]);

  async function handleSubmit(event: React.FormEvent) {
    event.preventDefault();
    setSavedNotice(false);

    await updateAppointment.mutateAsync({
      id: appointment.id,
      input: {
        postNotes: postNotes.trim() || undefined,
        status: markCompleted ? 'completed' : appointment.status === 'completed' ? 'scheduled' : appointment.status,
        returnDate: returnDate ? localInputToISO(returnDate) : undefined,
      },
    });

    setReturnDate('');
    setSavedNotice(true);
    setTimeout(() => setSavedNotice(false), 3000);
  }

  async function handleQuickComplete() {
    setSavedNotice(false);
    await updateAppointment.mutateAsync({
      id: appointment.id,
      input: {
        status: 'completed',
        postNotes: postNotes.trim() || undefined,
      },
    });
    setMarkCompleted(true);
    setSavedNotice(true);
    setTimeout(() => setSavedNotice(false), 3000);
  }

  return (
    <Card className="p-5 sm:p-6">
      <form onSubmit={handleSubmit} className="space-y-5">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <h2 className="text-base font-semibold text-slate-800 dark:text-slate-100">
              Feedback do Médico
            </h2>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              Registre orientações, ajustes de conduta, doses e próximos passos após o atendimento.
            </p>
          </div>

          {appointment.status === 'completed' ? (
            <Badge variant="emerald" icon={<CheckCircle2 className="h-3 w-3" />}>
              Consulta realizada
            </Badge>
          ) : (
            <Button
              type="button"
              variant="secondary"
              onClick={handleQuickComplete}
              disabled={updateAppointment.isPending}
            >
              <CheckCircle2 className="h-4 w-4 text-emerald-600 dark:text-emerald-400" />
              Marcar como realizada
            </Button>
          )}
        </div>

        <Textarea
          id="hub-post-notes"
          label="Resumo e orientações recebidas"
          value={postNotes}
          onChange={(e) => setPostNotes(e.target.value)}
          rows={6}
          placeholder="Ex.: Manter medicação atual, ajustar horário para 21h, solicitar hemograma e vitamina D antes do retorno..."
        />

        <div className="rounded-xl border border-slate-200/80 bg-slate-50/70 p-4 space-y-3 dark:border-slate-800 dark:bg-slate-800/40">
          <label className="flex cursor-pointer items-center gap-2.5 text-sm text-slate-700 dark:text-slate-200">
            <input
              type="checkbox"
              checked={markCompleted}
              onChange={(e) => setMarkCompleted(e.target.checked)}
              className="h-4 w-4 rounded border-slate-300 text-indigo-600 focus:ring-indigo-500 dark:border-slate-600 dark:bg-slate-800"
            />
            <span>Concluir consulta (mover para Realizadas)</span>
          </label>

          <div className="pt-1">
            <Field
              id="hub-return-date"
              label="Agendar retorno (opcional)"
              type="datetime-local"
              value={returnDate}
              onChange={(e) => setReturnDate(e.target.value)}
            />
            {returnDate && (
              <p className="mt-1.5 flex items-center gap-1.5 text-xs text-indigo-600 dark:text-indigo-400">
                <CalendarPlus className="h-3.5 w-3.5 shrink-0" />
                Uma nova consulta será agendada automaticamente com a mesma especialidade e profissional.
              </p>
            )}
          </div>
        </div>

        {updateAppointment.error && (
          <p className="text-sm text-rose-600 dark:text-rose-400" role="alert">
            Erro ao salvar feedback: {updateAppointment.error.message}
          </p>
        )}

        <div className="flex flex-wrap items-center justify-between gap-3">
          {savedNotice ? (
            <span className="text-xs font-medium text-emerald-600 dark:text-emerald-400">
              Feedback salvo com sucesso.
            </span>
          ) : (
            <span />
          )}

          <Button type="submit" disabled={updateAppointment.isPending}>
            <Save className="h-4 w-4" />
            {updateAppointment.isPending ? 'Salvando...' : 'Salvar feedback'}
          </Button>
        </div>
      </form>
    </Card>
  );
}
