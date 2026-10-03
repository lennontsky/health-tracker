import type {
  Appointment,
  AppointmentAttachment,
  AppointmentInput,
  AppointmentStatus,
} from '@health-tracker/shared';
import { api } from '../../../lib/api-client';

type AppointmentMutationResult = {
  appointment: Appointment;
  returnAppointment: Appointment | null;
};

export const appointmentsApi = {
  list: (status?: AppointmentStatus) =>
    api.get<Appointment[]>(
      status ? `/api/appointments?status=${status}` : '/api/appointments',
    ),
  specialties: () => api.get<string[]>('/api/appointments/specialties'),
  create: (input: AppointmentInput) =>
    api.post<AppointmentMutationResult>('/api/appointments', input),
  update: (id: string, input: Partial<AppointmentInput>) =>
    api.put<AppointmentMutationResult>(`/api/appointments/${id}`, input),
  remove: (id: string) => api.delete<void>(`/api/appointments/${id}`),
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
