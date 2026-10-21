import type {
  Appointment,
  AppointmentAttachment,
  AppointmentInput,
  AppointmentStatus,
  RecurrenceScope,
} from '@health-tracker/shared';
import { api } from '../../../lib/api-client';

type AppointmentMutationResult = {
  appointment: Appointment;
  returnAppointment: Appointment | null;
};

export const appointmentsApi = {
  list: (status?: AppointmentStatus, subjectId?: string) => {
    const params = new URLSearchParams();
    if (status) params.append('status', status);
    if (subjectId) params.append('subjectId', subjectId);
    const qs = params.toString();
    return api.get<Appointment[]>(qs ? `/api/appointments?${qs}` : '/api/appointments');
  },
  specialties: () => api.get<string[]>('/api/appointments/specialties'),
  create: (input: AppointmentInput) =>
    api.post<AppointmentMutationResult>('/api/appointments', input),
  update: (id: string, input: Partial<AppointmentInput>, scope?: RecurrenceScope) =>
    api.put<AppointmentMutationResult>(`/api/appointments/${id}`, scope ? { ...input, scope } : input),
  remove: (id: string, scope?: RecurrenceScope, from?: string) => {
    const params = new URLSearchParams();
    if (scope) params.append('scope', scope);
    if (from) params.append('from', from);
    const qs = params.toString();
    return api.delete<void>(qs ? `/api/appointments/${id}?${qs}` : `/api/appointments/${id}`);
  },
  uploadAttachment: (appointmentId: string, formData: FormData) =>
    api.post<AppointmentAttachment[]>(
      `/api/appointments/${appointmentId}/attachments`,
      formData,
    ),
  deleteAttachment: (appointmentId: string, attachmentId: string) =>
    api.delete<void>(
      `/api/appointments/${appointmentId}/attachments/${attachmentId}`,
    ),
};
