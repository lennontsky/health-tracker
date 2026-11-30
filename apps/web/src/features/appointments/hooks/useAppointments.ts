import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import {
  DEFAULT_USER_ID,
  type AppointmentDetail,
  type AppointmentInput,
  type AppointmentPrepItemInput,
  type AppointmentPrepSectionInput,
  type AppointmentStatus,
  type RecurrenceScope,
  type UpdateAppointmentPrepItemInput,
  type UpdateAppointmentPrepSectionInput,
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

export function useAppointmentDetail(id: string | undefined, subjectIdOverride?: string) {
  const { activeSubjectId } = useSubject();
  const effectiveSubjectId = subjectIdOverride ?? (activeSubjectId || DEFAULT_USER_ID);
  return useQuery({
    queryKey: queryKeys.appointmentDetail(id ?? '', effectiveSubjectId),
    queryFn: () => appointmentsApi.getById(id!, effectiveSubjectId),
    enabled: Boolean(id),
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

function recalculateDetailSummary(detail: AppointmentDetail): AppointmentDetail {
  let totalItems = 0;
  let checkedItems = 0;
  for (const section of detail.prepSections) {
    totalItems += section.items.length;
    checkedItems += section.items.filter((item) => item.isChecked).length;
  }
  return {
    ...detail,
    prepSummary: {
      sectionCount: detail.prepSections.length,
      totalItems,
      checkedItems,
    },
  };
}

export function useCreatePrepSection(appointmentId: string) {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (input: AppointmentPrepSectionInput) =>
      appointmentsApi.createPrepSection(appointmentId, input),
    onSuccess: () => invalidateAppointments(queryClient),
  });
}

export function useApplyPrepTemplate(appointmentId: string) {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (specialty?: string) =>
      appointmentsApi.applyPrepTemplate(appointmentId, specialty),
    onSuccess: () => invalidateAppointments(queryClient),
  });
}

export function useUpdatePrepSection(appointmentId: string) {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: ({
      sectionId,
      input,
    }: {
      sectionId: string;
      input: UpdateAppointmentPrepSectionInput;
    }) => appointmentsApi.updatePrepSection(appointmentId, sectionId, input),
    onSuccess: () => invalidateAppointments(queryClient),
  });
}

export function useDeletePrepSection(appointmentId: string) {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (sectionId: string) =>
      appointmentsApi.deletePrepSection(appointmentId, sectionId),
    onSuccess: () => invalidateAppointments(queryClient),
  });
}

export function useCreatePrepItem(appointmentId: string) {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: ({
      sectionId,
      input,
    }: {
      sectionId: string;
      input: AppointmentPrepItemInput;
    }) => appointmentsApi.createPrepItem(appointmentId, sectionId, input),
    onSuccess: () => invalidateAppointments(queryClient),
  });
}

export function useUpdatePrepItem(appointmentId: string) {
  const queryClient = useQueryClient();
  const { activeSubjectId } = useSubject();
  const effectiveSubjectId = activeSubjectId || DEFAULT_USER_ID;
  const detailKey = queryKeys.appointmentDetail(appointmentId, effectiveSubjectId);

  return useMutation({
    mutationFn: ({
      itemId,
      input,
    }: {
      itemId: string;
      input: UpdateAppointmentPrepItemInput;
    }) => appointmentsApi.updatePrepItem(appointmentId, itemId, input),
    onMutate: async ({ itemId, input }) => {
      await queryClient.cancelQueries({ queryKey: detailKey });
      const previous = queryClient.getQueryData<AppointmentDetail>(detailKey);

      if (previous) {
        const next: AppointmentDetail = {
          ...previous,
          prepSections: previous.prepSections.map((section) => ({
            ...section,
            items: section.items.map((item) =>
              item.id === itemId
                ? {
                    ...item,
                    ...(input.label !== undefined ? { label: input.label } : {}),
                    ...(input.note !== undefined ? { note: input.note ?? null } : {}),
                    ...(input.isChecked !== undefined ? { isChecked: input.isChecked } : {}),
                    ...(input.position !== undefined ? { position: input.position } : {}),
                  }
                : item,
            ),
          })),
        };
        queryClient.setQueryData<AppointmentDetail>(detailKey, recalculateDetailSummary(next));
      }

      return { previous };
    },
    onError: (_err, _vars, context) => {
      if (context?.previous) {
        queryClient.setQueryData(detailKey, context.previous);
      }
    },
    onSettled: () => invalidateAppointments(queryClient),
  });
}

export function useDeletePrepItem(appointmentId: string) {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (itemId: string) =>
      appointmentsApi.deletePrepItem(appointmentId, itemId),
    onSuccess: () => invalidateAppointments(queryClient),
  });
}
