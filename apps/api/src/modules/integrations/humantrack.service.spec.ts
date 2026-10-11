import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import {
  getHumanTrackConfig,
  saveHumanTrackConfig,
  sendMoodToHumanTrack,
  testHumanTrackConnection,
} from './humantrack.service.js';
import { db } from '../../db/client.js';

vi.mock('../../db/client.js', () => ({
  db: {
    query: {
      integrations: {
        findFirst: vi.fn(),
      },
    },
    insert: vi.fn().mockReturnThis(),
    update: vi.fn().mockReturnThis(),
    values: vi.fn().mockResolvedValue([]),
    set: vi.fn().mockReturnThis(),
    where: vi.fn().mockResolvedValue([]),
  },
}));

describe('HumanTrack Integration Service', () => {
  const originalFetch = global.fetch;

  beforeEach(() => {
    vi.clearAllMocks();
  });

  afterEach(() => {
    global.fetch = originalFetch;
  });

  it('deve retornar configuração padrão quando não houver registro no banco', async () => {
    vi.mocked(db.query.integrations.findFirst).mockResolvedValueOnce(undefined);

    const config = await getHumanTrackConfig('user-1');

    expect(config.enabled).toBe(false);
    expect(config.formToken).toBe(
      '42c7a9445f5a118da62c9d39d001af60114c2562031c31d9caf46a6856c4a6fc',
    );
    expect(config.scoreQuestionId).toBe(269);
    expect(config.notesQuestionId).toBe(270);
  });

  it('deve retornar configuração existente do banco', async () => {
    vi.mocked(db.query.integrations.findFirst).mockResolvedValueOnce({
      id: 'int-1',
      userId: 'user-1',
      provider: 'humantrack',
      enabled: true,
      config: {
        formToken: 'token-custom',
        scoreQuestionId: 10,
        notesQuestionId: 20,
      },
      createdAt: '2026-10-01T00:00:00.000Z',
      updatedAt: '2026-10-01T00:00:00.000Z',
    } as any);

    const config = await getHumanTrackConfig('user-1');

    expect(config.enabled).toBe(true);
    expect(config.formToken).toBe('token-custom');
    expect(config.scoreQuestionId).toBe(10);
    expect(config.notesQuestionId).toBe(20);
  });

  it('deve salvar nova configuração no banco', async () => {
    vi.mocked(db.query.integrations.findFirst).mockResolvedValueOnce(undefined);

    const saved = await saveHumanTrackConfig('user-1', {
      enabled: true,
      formToken: 'novo-token',
      scoreQuestionId: 269,
      notesQuestionId: 270,
    });

    expect(saved.enabled).toBe(true);
    expect(saved.formToken).toBe('novo-token');
    expect(db.insert).toHaveBeenCalled();
  });

  it('não deve enviar registro se a integração estiver desativada', async () => {
    vi.mocked(db.query.integrations.findFirst).mockResolvedValueOnce(undefined);

    const result = await sendMoodToHumanTrack('user-1', {
      score: 3,
      notes: 'Dia tranquilo',
    });

    expect(result.success).toBe(false);
    expect(result.error).toBe('Integração HumanTrack desativada');
  });

  it('deve enviar payload formatado corretamente para a API HumanTrack quando ativada', async () => {
    vi.mocked(db.query.integrations.findFirst).mockResolvedValueOnce({
      id: 'int-1',
      userId: 'user-1',
      provider: 'humantrack',
      enabled: true,
      config: {
        formToken: 'token-teste',
        scoreQuestionId: 269,
        notesQuestionId: 270,
      },
    } as any);

    const mockFetch = vi.fn().mockResolvedValue({
      ok: true,
      json: vi.fn().mockResolvedValue({ success: true }),
    });
    global.fetch = mockFetch;

    const result = await sendMoodToHumanTrack('user-1', {
      score: 2,
      notes: 'Tive uma boa sessão de exercícios',
      tags: ['exercício', 'café'],
      patientAnnotation: 'Recado para Luisa',
    });

    expect(result.success).toBe(true);
    expect(mockFetch).toHaveBeenCalledTimes(1);

    const [url, options] = mockFetch.mock.calls[0];
    expect(url).toBe('https://ht-prod-backend.fly.dev/public/forms/answer/token-teste');
    expect(options.method).toBe('POST');
    expect(options.headers).toMatchObject({
      accept: 'application/json',
      'content-type': 'application/json',
      origin: 'https://app.humantrack.io',
    });

    const parsedBody = JSON.parse(options.body);
    expect(parsedBody.answers).toEqual([
      { questionId: 269, value: '2' },
      {
        questionId: 270,
        value: 'Tive uma boa sessão de exercícios\n\nTags: exercício, café',
      },
    ]);
    expect(parsedBody.patientAnnotation).toBe('Recado para Luisa');
  });

  it('deve lidar graciosamente com erro HTTP da API HumanTrack', async () => {
    vi.mocked(db.query.integrations.findFirst).mockResolvedValueOnce({
      id: 'int-1',
      userId: 'user-1',
      provider: 'humantrack',
      enabled: true,
      config: {
        formToken: 'token-invalido',
        scoreQuestionId: 269,
        notesQuestionId: 270,
      },
    } as any);

    global.fetch = vi.fn().mockResolvedValue({
      ok: false,
      status: 404,
      statusText: 'Not Found',
      text: vi.fn().mockResolvedValue('Form not found'),
    });

    const result = await sendMoodToHumanTrack('user-1', {
      score: 0,
    });

    expect(result.success).toBe(false);
    expect(result.error).toContain('404');
  });

  it('deve realizar teste de conectividade com sucesso', async () => {
    global.fetch = vi.fn().mockResolvedValue({
      ok: true,
      text: vi.fn().mockResolvedValue('OK'),
    });

    const result = await testHumanTrackConnection({
      formToken: 'token-teste',
      scoreQuestionId: 269,
      notesQuestionId: 270,
      message: 'Mensagem de teste',
    });

    expect(result.success).toBe(true);
    expect(result.message).toContain('sucesso');
  });
});
