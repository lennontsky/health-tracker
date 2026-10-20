import { z } from 'zod';

export const baseBiometricLogSchema = z.object({
  subjectId: z.string().uuid().optional().nullable(),
  weight: z.number().min(0.01, 'O peso deve ser um valor positivo').optional().nullable(),
  height: z.number().min(0.01, 'A altura deve ser um valor positivo').optional().nullable(),
  loggedAt: z.string().datetime().optional(),
  notes: z.string().optional().nullable(),
});

export const biometricLogSchema = baseBiometricLogSchema.refine(
  (data) => data.weight != null || data.height != null,
  {
    message: 'Informe ao menos o peso ou a altura',
    path: ['weight'],
  },
);

export type BiometricLogInput = z.infer<typeof biometricLogSchema>;

export type BiometricLog = {
  id: string;
  userId: string;
  familyId?: string | null;
  createdByUserId?: string | null;
  subjectId: string | null;
  weight: number | null;
  height: number | null;
  loggedAt: string;
  notes: string | null;
  createdAt: string;
};
