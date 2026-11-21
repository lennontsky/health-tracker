import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import {
  DEFAULT_USER_ID,
  type AppointmentInput,
  type AppointmentStatus,
  type RecurrenceScope,
} from '@health-tracker/shared';
import { appointmentsApi } from '../../../api';
import { queryKeys } from '../../../lib/query-keys';
import { useSubject } from '../../../contexts/SubjectContext';

export function useAppointments(status?: AppointmentStatus, subjectIdOverride?: string) {
  const { activeSubjectId } = useSubject();
  const effectiveSubjectId = subjectIdOverride ?? (activeSubjectId || DEFAULT_USER_ID);
  return useQuery({
    queryKey: queryKeys.appointments(status, effectiveSubjectId),
    queryFn: () => appointmentsApi.list(status, effectiveSubjectId),
  });
}

export function useAppointmentSpecialties() {
  return useQuery({
    queryKey: queryKeys.appointmentSpecialties,
    queryFn: () => appointmentsApi.specialties(),
  });
}

function invalidateAppointments(queryClient: ReturnType<typeof useQueryClient>) {
  queryClient.invalidateQueries({ queryKey: ['appointments'] });
  queryClient.invalidateQueries({ queryKey: ['dashboard'] });
  queryClient.invalidateQueries({ queryKey: ['daily-summary'] });
  queryClient.invalidateQueries({ queryKey: ['calendar'] });
}

export function useCreateAppointment() {
  const queryClient = useQueryClient();
  const { activeSubjectId } = useSubject();

  return useMutation({
    mutationFn: (input: AppointmentInput) =>
      appointmentsApi.create({
        ...input,
        subjectId: input.subjectId ?? (activeSubjectId || DEFAULT_USER_ID),
      }),
    onSuccess: () => invalidateAppointments(queryClient),
  });
}

export function useUpdateAppointment() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: ({
      id,
      input,
      scope,
    }: {
      id: string;
      input: Partial<AppointmentInput>;
      scope?: RecurrenceScope;
    }) => appointmentsApi.update(id, input, scope),
    onSuccess: () => invalidateAppointments(queryClient),
  });
}

export type DeleteAppointmentPayload =
  | string
  | {
      id: string;
      scope?: RecurrenceScope;
      from?: string;
    };

export function useDeleteAppointment() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (payload: DeleteAppointmentPayload) => {
      if (typeof payload === 'string') {
        return appointmentsApi.remove(payload);
      }
      return appointmentsApi.remove(payload.id, payload.scope, payload.from);
    },
    onSuccess: () => invalidateAppointments(queryClient),
  });
}

export function useUploadAppointmentAttachment() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: ({
      appointmentId,
      formData,
    }: {
      appointmentId: string;
      formData: FormData;
    }) => appointmentsApi.uploadAttachment(appointmentId, formData),
    onSuccess: () => invalidateAppointments(queryClient),
  });
}

export function useDeleteAppointmentAttachment() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: ({
      appointmentId,
      attachmentId,
    }: {
      appointmentId: string;
      attachmentId: string;
    }) => appointmentsApi.deleteAttachment(appointmentId, attachmentId),
    onSuccess: () => invalidateAppointments(queryClient),
  });
}
