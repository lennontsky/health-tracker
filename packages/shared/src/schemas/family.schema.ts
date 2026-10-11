import { z } from 'zod';

export const familySchema = z.object({
  id: z.string().uuid(),
  name: z.string().min(1),
  createdAt: z.string().datetime(),
});

export type Family = z.infer<typeof familySchema>;

export const memberSchema = z.object({
  id: z.string().uuid(),
  familyId: z.string().uuid(),
  name: z.string().min(1),
  role: z.enum(['admin', 'member']),
  avatarUrl: z.string().nullable().optional(),
  createdAt: z.string().datetime(),
});

export type Member = z.infer<typeof memberSchema>;

export const dependentSchema = z.object({
  id: z.string().uuid(),
  familyId: z.string().uuid(),
  name: z.string().min(1),
  type: z.enum(['child', 'pet']),
  avatarUrl: z.string().nullable().optional(),
  createdAt: z.string().datetime(),
});

export type Dependent = z.infer<typeof dependentSchema>;

export const memberInputSchema = memberSchema.omit({ id: true, familyId: true, createdAt: true });
export type MemberInput = z.infer<typeof memberInputSchema>;

export const dependentInputSchema = dependentSchema.omit({ id: true, familyId: true, createdAt: true });
export type DependentInput = z.infer<typeof dependentInputSchema>;
