import { useEffect, useState } from 'react';
import type { Appointment, AppointmentStatus } from '@health-tracker/shared';
import { useCreateAppointment, useUpdateAppointment } from '../../hooks/useAppointments';
import { isoToLocalInput, localInputToISO, nowForLocalInput } from '../../lib/date';
import { Modal } from '../ui/Modal';
import { Field } from '../ui/Field';
import { Select } from '../ui/Select';
import { Button } from '../ui/Button';
import { CollapsibleSection } from '../ui/CollapsibleSection';

const STATUS_LABELS: Record<AppointmentStatus, string> = {
  scheduled: 'Agendada',
  completed: 'Realizada',
  cancelled: 'Cancelada',
};

type AppointmentFormModalProps = {
  open: boolean;
  onClose: () => void;
  appointment?: Appointment | null;
};

export function AppointmentFormModal({
  open,
  onClose,
  appointment,
}: AppointmentFormModalProps) {
  const isEditing = Boolean(appointment);

  const [specialty, setSpecialty] = useState('');
  const [professionalName, setProfessionalName] = useState('');
  const [appointmentAt, setAppointmentAt] = useState(nowForLocalInput());
  const [status, setStatus] = useState<AppointmentStatus>('scheduled');
  const [preNotes, setPreNotes] = useState('');
  const [postNotes, setPostNotes] = useState('');
  const [returnDate, setReturnDate] = useState('');

  const createAppointment = useCreateAppointment();
  const updateAppointment = useUpdateAppointment();
  const isPending = createAppointment.isPending || updateAppointment.isPending;
  const error = createAppointment.error ?? updateAppointment.error;

  useEffect(() => {
    if (!open) return;

    if (appointment) {
      setSpecialty(appointment.specialty);
      setProfessionalName(appointment.professionalName);
      setAppointmentAt(isoToLocalInput(appointment.appointmentAt));
      setStatus(appointment.status);
      setPreNotes(appointment.preNotes ?? '');
      setPostNotes(appointment.postNotes ?? '');
      setReturnDate('');
    } else {
      setSpecialty('');
      setProfessionalName('');
      setAppointmentAt(nowForLocalInput());
      setStatus('scheduled');
      setPreNotes('');
      setPostNotes('');
      setReturnDate('');
    }
  }, [open, appointment]);

  function resetAndClose() {
    onClose();
  }

  function handleSubmit(event: React.FormEvent) {
    event.preventDefault();
    if (!specialty.trim() || !professionalName.trim()) return;

    const input = {
      specialty: specialty.trim(),
      professionalName: professionalName.trim(),
      appointmentAt: localInputToISO(appointmentAt),
      status,
      preNotes: preNotes.trim() || undefined,
      postNotes: postNotes.trim() || undefined,
      returnDate: returnDate ? localInputToISO(returnDate) : undefined,
    };

    if (isEditing && appointment) {
      updateAppointment.mutate(
        { id: appointment.id, input },
        { onSuccess: resetAndClose },
      );
    } else {
      createAppointment.mutate(input, { onSuccess: resetAndClose });
    }
  }

  return (
    <Modal
      open={open}
      onClose={resetAndClose}
      title={isEditing ? 'Editar consulta' : 'Nova consulta'}
    >
      <form onSubmit={handleSubmit} className="space-y-4">
        <Field
          id="appointment-specialty"
          label="Especialidade"
          value={specialty}
          onChange={(event) => setSpecialty(event.target.value)}
          placeholder="ex: Psiquiatria"
          required
        />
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
          onChange={(event) => setAppointmentAt(event.target.value)}
          required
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

        <CollapsibleSection title="Pré-consulta (o que levar, dúvidas, sintomas)">
          <textarea
            id="appointment-pre-notes"
            value={preNotes}
            onChange={(event) => setPreNotes(event.target.value)}
            rows={3}
            placeholder="ex: Levar exames de sangue, relatar insônia..."
            className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm text-slate-700 outline-none focus:border-indigo-400"
          />
        </CollapsibleSection>

        <CollapsibleSection title="Pós-consulta (resumo, orientações)">
          <textarea
            id="appointment-post-notes"
            value={postNotes}
            onChange={(event) => setPostNotes(event.target.value)}
            rows={3}
            placeholder="ex: Ajuste de dose, orientações do médico..."
            className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm text-slate-700 outline-none focus:border-indigo-400"
          />
          <Field
            id="appointment-return-date"
            label="Agendar retorno (opcional)"
            type="datetime-local"
            value={returnDate}
            onChange={(event) => setReturnDate(event.target.value)}
          />
          {returnDate && (
            <p className="text-xs text-slate-500">
              Uma nova consulta será criada automaticamente como "Agendada" para
              essa data, com a mesma especialidade e profissional.
            </p>
          )}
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
    </Modal>
  );
}
