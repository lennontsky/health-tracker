import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { api } from '../../../lib/api-client';
import type { Member, Dependent, MemberInput, DependentInput } from '@health-tracker/shared';

type FamilyMembersAndDependentsResponse = {
  members: Member[];
  dependents: Dependent[];
};

export function useFamily() {
  return useQuery<FamilyMembersAndDependentsResponse>({
    queryKey: ['family'],
    queryFn: async () => {
      return await api.get<FamilyMembersAndDependentsResponse>('/api/family/members-and-dependents');
    },
  });
}

// Members Mutações
export function useCreateMember() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async (data: MemberInput) => {
      return await api.post<Member>('/api/family/members', data);
    },
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ['family'] }),
  });
}

export function useUpdateMember() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async ({ id, data }: { id: string; data: Partial<MemberInput> }) => {
      return await api.patch<Member>(`/api/family/members/${id}`, data);
    },
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ['family'] }),
  });
}

export function useDeleteMember() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async (id: string) => {
      await api.delete(`/api/family/members/${id}`);
    },
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ['family'] }),
  });
}

export function useUploadMemberAvatar() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async ({ id, file }: { id: string; file: File }) => {
      const formData = new FormData();
      formData.append('avatar', file);
      return await api.post<Member>(`/api/family/members/${id}/avatar`, formData);
    },
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ['family'] }),
  });
}

export function useRemoveMemberAvatar() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async (id: string) => {
      return await api.delete<Member>(`/api/family/members/${id}/avatar`);
    },
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ['family'] }),
  });
}

// Dependents Mutações
export function useCreateDependent() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async (data: DependentInput) => {
      return await api.post<Dependent>('/api/family/dependents', data);
    },
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ['family'] }),
  });
}

export function useUpdateDependent() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async ({ id, data }: { id: string; data: Partial<DependentInput> }) => {
      return await api.patch<Dependent>(`/api/family/dependents/${id}`, data);
    },
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ['family'] }),
  });
}

export function useDeleteDependent() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async (id: string) => {
      await api.delete(`/api/family/dependents/${id}`);
    },
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ['family'] }),
  });
}

export function useUploadDependentAvatar() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async ({ id, file }: { id: string; file: File }) => {
      const formData = new FormData();
      formData.append('avatar', file);
      return await api.post<Dependent>(`/api/family/dependents/${id}/avatar`, formData);
    },
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ['family'] }),
  });
}

export function useRemoveDependentAvatar() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async (id: string) => {
      return await api.delete<Dependent>(`/api/family/dependents/${id}/avatar`);
    },
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ['family'] }),
  });
}
