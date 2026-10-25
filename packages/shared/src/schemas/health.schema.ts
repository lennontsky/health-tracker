import { z } from 'zod';

export const appEnvironmentSchema = z.enum(['development', 'staging', 'production']);
export type AppEnvironment = z.infer<typeof appEnvironmentSchema>;

export const healthCheckResponseSchema = z.object({
  status: z.literal('ok'),
  timestamp: z.string().datetime(),
  uptime: z.number().nonnegative(),
  environment: appEnvironmentSchema.optional(),
  version: z.string().optional(),
});

export type HealthCheckResponse = z.infer<typeof healthCheckResponseSchema>;

export const changelogSectionSchema = z.object({
  title: z.string(),
  items: z.array(z.string()),
});

export type ChangelogSection = z.infer<typeof changelogSectionSchema>;

export const changelogReleaseSchema = z.object({
  version: z.string(),
  date: z.string(),
  sections: z.array(changelogSectionSchema),
});

export type ChangelogRelease = z.infer<typeof changelogReleaseSchema>;

export const changelogResponseSchema = z.object({
  currentVersion: z.string(),
  environment: appEnvironmentSchema,
  releases: z.array(changelogReleaseSchema),
});

export type ChangelogResponse = z.infer<typeof changelogResponseSchema>;
