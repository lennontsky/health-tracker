import { and, eq } from 'drizzle-orm';
import { db } from '../../db/client.js';
import { integrations } from '../../db/schema.js';
import {
  DEFAULT_HUMANTRACK_FORM_TOKEN,
  DEFAULT_HUMANTRACK_NOTES_QUESTION_ID,
  DEFAULT_HUMANTRACK_SCORE_QUESTION_ID,
  HumanTrackConfig,
  TestHumanTrackInput,
} from '@health-tracker/shared';

const HUMANTRACK_PROVIDER = 'humantrack';
const HUMANTRACK_BASE_URL = 'https://ht-prod-backend.fly.dev/public/forms/answer';

export async function getHumanTrackConfig(userId: string): Promise<HumanTrackConfig> {
  const record = await db.query.integrations.findFirst({
    where: and(
      eq(integrations.userId, userId),
      eq(integrations.provider, HUMANTRACK_PROVIDER),
    ),
  });

  if (!record) {
    return {
      enabled: false,
      formToken: DEFAULT_HUMANTRACK_FORM_TOKEN,
      scoreQuestionId: DEFAULT_HUMANTRACK_SCORE_QUESTION_ID,
      notesQuestionId: DEFAULT_HUMANTRACK_NOTES_QUESTION_ID,
    };
  }

  const config = record.config as Record<string, any>;

  return {
    enabled: record.enabled,
    formToken: config.formToken || DEFAULT_HUMANTRACK_FORM_TOKEN,
    scoreQuestionId:
      typeof config.scoreQuestionId === 'number'
        ? config.scoreQuestionId
        : DEFAULT_HUMANTRACK_SCORE_QUESTION_ID,
    notesQuestionId:
      typeof config.notesQuestionId === 'number'
        ? config.notesQuestionId
        : DEFAULT_HUMANTRACK_NOTES_QUESTION_ID,
  };
}

export async function saveHumanTrackConfig(
  userId: string,
  input: HumanTrackConfig,
): Promise<HumanTrackConfig> {
  const existing = await db.query.integrations.findFirst({
    where: and(
      eq(integrations.userId, userId),
      eq(integrations.provider, HUMANTRACK_PROVIDER),
    ),
  });

  const now = new Date().toISOString();

  if (existing) {
    await db
      .update(integrations)
      .set({
        enabled: input.enabled,
        config: {
          formToken: input.formToken,
          scoreQuestionId: input.scoreQuestionId,
          notesQuestionId: input.notesQuestionId,
        },
        updatedAt: now,
      })
      .where(eq(integrations.id, existing.id));
  } else {
    await db.insert(integrations).values({
      id: crypto.randomUUID(),
      userId,
      provider: HUMANTRACK_PROVIDER,
      enabled: input.enabled,
      config: {
        formToken: input.formToken,
        scoreQuestionId: input.scoreQuestionId,
        notesQuestionId: input.notesQuestionId,
      },
      createdAt: now,
      updatedAt: now,
    });
  }

  return input;
}

export async function sendMoodToHumanTrack(
  userId: string,
  data: {
    score: number;
    notes?: string | null;
    tags?: string[];
    loggedAt?: string;
    patientAnnotation?: string | null;
  },
): Promise<{ success: boolean; error?: string }> {
  const config = await getHumanTrackConfig(userId);

  if (!config.enabled) {
    return { success: false, error: 'Integração HumanTrack desativada' };
  }

  return postToHumanTrack({
    formToken: config.formToken,
    scoreQuestionId: config.scoreQuestionId,
    notesQuestionId: config.notesQuestionId,
    score: data.score,
    notes: data.notes,
    tags: data.tags,
    loggedAt: data.loggedAt,
    patientAnnotation: data.patientAnnotation,
  });
}

export async function testHumanTrackConnection(
  input: TestHumanTrackInput,
): Promise<{ success: boolean; message: string }> {
  const result = await postToHumanTrack({
    formToken: input.formToken,
    scoreQuestionId: input.scoreQuestionId,
    notesQuestionId: input.notesQuestionId,
    score: 0,
    notes: 'Teste de conectividade via Health Tracker (favor desconsiderar)',
    tags: ['teste'],
    loggedAt: new Date().toISOString(),
    patientAnnotation:
      input.message ||
      'Teste de conectividade do Health Tracker para a psicóloga (favor desconsiderar este registro).',
  });

  if (!result.success) {
    return {
      success: false,
      message: result.error || 'Falha ao conectar com o serviço HumanTrack.',
    };
  }

  return {
    success: true,
    message: 'Registro de teste enviado com sucesso para a HumanTrack!',
  };
}

async function postToHumanTrack(params: {
  formToken: string;
  scoreQuestionId: number;
  notesQuestionId: number;
  score: number;
  notes?: string | null;
  tags?: string[];
  loggedAt?: string;
  patientAnnotation?: string | null;
}): Promise<{ success: boolean; error?: string }> {
  try {
    const timestamp = params.loggedAt || new Date().toISOString();

    const explanationParts: string[] = [];
    if (params.notes) explanationParts.push(params.notes);
    if (params.tags && params.tags.length > 0) {
      explanationParts.push(`Tags: ${params.tags.join(', ')}`);
    }
    const explanationText =
      explanationParts.join('\n\n') || 'Registro de humor pelo Health Tracker';

    const payload = {
      answers: [
        {
          questionId: params.scoreQuestionId,
          value: String(params.score),
        },
        {
          questionId: params.notesQuestionId,
          value: explanationText,
        },
      ],
      startedFillAt: timestamp,
      completedFillAt: timestamp,
      patientAnnotation: params.patientAnnotation || undefined,
    };

    const targetUrl = `${HUMANTRACK_BASE_URL}/${params.formToken.trim()}`;

    const response = await fetch(targetUrl, {
      method: 'POST',
      headers: {
        accept: 'application/json',
        'content-type': 'application/json',
        origin: 'https://app.humantrack.io',
      },
      body: JSON.stringify(payload),
      signal: AbortSignal.timeout(6000), // Timeout de 6 segundos para não bloquear a requisição
    });

    if (!response.ok) {
      const errorText = await response.text().catch(() => '');
      return {
        success: false,
        error: `HumanTrack HTTP ${response.status}: ${errorText || response.statusText}`,
      };
    }

    return { success: true };
  } catch (err: any) {
    if (err?.name === 'TimeoutError') {
      return { success: false, error: 'Timeout ao conectar com HumanTrack (limite de 6s excedido)' };
    }
    return {
      success: false,
      error: err?.message || 'Falha de rede ao conectar com HumanTrack',
    };
  }
}
