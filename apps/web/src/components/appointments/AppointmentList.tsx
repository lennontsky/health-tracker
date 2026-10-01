import { useState } from 'react';
import type { Appointment } from '@health-tracker/shared';
import { Pencil, Plus, Trash2 } from 'lucide-react';
import { useAppointments, useDeleteAppointment } from '../../hooks/useAppointments';
import { formatDateTime } from '../../lib/date';
import { Card } from '../ui/Card';
import { Button } from '../ui/Button';
import { AppointmentFormModal } from './AppointmentFormModal';

type Tab = 'scheduled' | 'completed';

const TAB_LABELS: Record<Tab, string> = {
  scheduled: 'Agendadas',
  completed: 'Realizadas',
};

export function AppointmentList() {
  const [tab, setTab] = useState<Tab>('scheduled');
  const { data: appointments, isLoading, isError } = useAppointments(tab);
  const deleteAppointment = useDeleteAppointment();

  const [formOpen, setFormOpen] = useState(false);
  const [editing, setEditing] = useState<Appointment | null>(null);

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
                : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
            }`}
          >
            {TAB_LABELS[value]}
          </button>
        ))}
      </div>

      {isLoading && <p className="text-sm text-slate-500">Carregando...</p>}
      {isError && <p className="text-sm text-red-600">Erro ao carregar consultas.</p>}
      {appointments && appointments.length === 0 && (
        <p className="text-sm text-slate-500">
          Nenhuma consulta {tab === 'scheduled' ? 'agendada' : 'realizada'} ainda.
        </p>
      )}

      <ul className="space-y-3">
        {appointments?.map((appointment) => (
          <li key={appointment.id}>
            <Card className="flex items-start justify-between gap-3">
              <div className="min-w-0">
                <p className="text-sm font-semibold text-slate-800">
                  {appointment.specialty} · {appointment.professionalName}
                </p>
                <p className="text-xs text-slate-400">
                  {formatDateTime(appointment.appointmentAt)}
                </p>
                {appointment.preNotes && (
                  <p className="mt-1 text-sm text-slate-600">
                    <span className="font-medium">Pré:</span> {appointment.preNotes}
                  </p>
                )}
                {appointment.postNotes && (
                  <p className="mt-1 text-sm text-slate-600">
                    <span className="font-medium">Pós:</span> {appointment.postNotes}
                  </p>
                )}
                {appointment.returnDate && (
                  <p className="mt-1 text-xs text-indigo-600">
                    Retorno agendado: {formatDateTime(appointment.returnDate)}
                  </p>
                )}
              </div>

              <div className="flex shrink-0 items-center gap-1">
                <button
                  type="button"
                  onClick={() => openEdit(appointment)}
                  className="rounded-lg p-2 text-slate-400 hover:bg-indigo-50 hover:text-indigo-600"
                  aria-label="Editar consulta"
                >
                  <Pencil className="h-4 w-4" />
                </button>
                <button
                  type="button"
                  onClick={() => deleteAppointment.mutate(appointment.id)}
                  className="rounded-lg p-2 text-slate-400 hover:bg-red-50 hover:text-red-600"
                  aria-label="Remover consulta"
                >
                  <Trash2 className="h-4 w-4" />
                </button>
              </div>
            </Card>
          </li>
        ))}
      </ul>

      <AppointmentFormModal open={formOpen} onClose={closeForm} appointment={editing} />
    </div>
  );
}
