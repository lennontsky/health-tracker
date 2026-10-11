import { z } from 'zod';

export const DEFAULT_HUMANTRACK_FORM_TOKEN =
  '42c7a9445f5a118da62c9d39d001af60114c2562031c31d9caf46a6856c4a6fc';
export const DEFAULT_HUMANTRACK_SCORE_QUESTION_ID = 269;
export const DEFAULT_HUMANTRACK_NOTES_QUESTION_ID = 270;

export const humanTrackConfigSchema = z.object({
  enabled: z.boolean().default(false),
  formToken: z.string().min(1, 'Token do formulário é obrigatório').default(DEFAULT_HUMANTRACK_FORM_TOKEN),
  scoreQuestionId: z.number().int().default(DEFAULT_HUMANTRACK_SCORE_QUESTION_ID),
  notesQuestionId: z.number().int().default(DEFAULT_HUMANTRACK_NOTES_QUESTION_ID),
});

export type HumanTrackConfig = z.infer<typeof humanTrackConfigSchema>;

export const testHumanTrackSchema = z.object({
  formToken: z.string().min(1).default(DEFAULT_HUMANTRACK_FORM_TOKEN),
  scoreQuestionId: z.number().int().default(DEFAULT_HUMANTRACK_SCORE_QUESTION_ID),
  notesQuestionId: z.number().int().default(DEFAULT_HUMANTRACK_NOTES_QUESTION_ID),
  message: z.string().optional(),
});

export type TestHumanTrackInput = z.infer<typeof testHumanTrackSchema>;
