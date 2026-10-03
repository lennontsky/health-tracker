import { CalendarClock } from 'lucide-react';
import type { Appointment } from '@health-tracker/shared';
import { Card } from '../../../components/ui/Card';
import { formatDateTime, formatRelative } from '../../../lib/date';

type UpcomingAppointmentsCardProps = {
  appointments: Appointment[];
};

export function UpcomingAppointmentsCard({ appointments }: UpcomingAppointmentsCardProps) {
  const next = appointments[0];
  const rest = appointments.slice(1, 4);

  return (
    <Card>
      <div className="mb-3 flex items-center gap-2">
        <CalendarClock className="h-4 w-4 text-indigo-600" />
        <h2 className="text-sm font-semibold uppercase tracking-wide text-slate-500">
          Próximas consultas
        </h2>
      </div>

      {!next && (
        <p className="text-sm text-slate-500">Nenhuma consulta agendada.</p>
      )}

      {next && (
        <div>
          <p className="text-sm font-semibold text-slate-800 dark:text-slate-100">
            {next.specialty} · {next.professionalName}
          </p>
          <p className="text-xs text-slate-400 dark:text-slate-500">
            {formatDateTime(next.appointmentAt)} ({formatRelative(next.appointmentAt)})
          </p>

          {rest.length > 0 && (
            <ul className="mt-3 space-y-1 border-t border-slate-100 pt-3 dark:border-slate-800">
              {rest.map((appointment) => (
                <li key={appointment.id} className="text-xs text-slate-500 dark:text-slate-400">
                  {appointment.specialty} · {appointment.professionalName} ·{' '}
                  {formatDateTime(appointment.appointmentAt)}
                </li>
              ))}
            </ul>
          )}
        </div>
      )}
    </Card>
  );
}
