import { describe, it, expect, vi, beforeEach } from 'vitest';
import {
  listEvents,
  createEvent,
  addEventReaction,
  removeEventReaction,
  getPhysicalActivitiesFeed,
  getWeeklyPhysicalActivityFrequency,
} from './events.service.js';
import { db } from '../../db/client.js';
import * as tagsService from '../tags/tags.service.js';

vi.mock('../../db/client.js', () => {
  return {
    db: {
      query: {
        users: {
          findFirst: vi.fn().mockResolvedValue({ id: 'user-1', familyId: 'fam-1' }),
          findMany: vi.fn().mockResolvedValue([{ id: 'user-1', familyId: 'fam-1', name: 'Stella' }]),
        },
        dependents: {
          findMany: vi.fn().mockResolvedValue([]),
        },
        events: {
          findMany: vi.fn().mockResolvedValue([{ id: 'ev-1', title: 'ReuniÃ£o' }]),
          findFirst: vi.fn().mockResolvedValue({ id: 'ev-1', title: 'ReuniÃ£o' }),
        },
        eventReactions: {
          findFirst: vi.fn().mockResolvedValue(null),
        },
      },
      insert: vi.fn().mockReturnThis(),
      values: vi.fn().mockReturnThis(),
      delete: vi.fn().mockReturnThis(),
      where: vi.fn().mockReturnThis(),
      returning: vi.fn().mockReturnValue([{ id: 'mock-id' }]),
    },
  };
});

vi.mock('../tags/tags.service.js', () => {
  return {
    getTagById: vi.fn(),
  };
});

describe('Events Service', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('deve listar eventos do usuÃ¡rio', async () => {
    const result = await listEvents('user-1');
    expect(result).toEqual([{ id: 'ev-1', title: 'ReuniÃ£o' }]);
    expect(db.query.events.findMany).toHaveBeenCalled();
  });

  it('deve criar um evento comum quando a tag nÃ£o for SaÃºde', async () => {
    vi.mocked(tagsService.getTagById).mockResolvedValueOnce({
      id: 'tag-work',
      userId: 'user-1',
      name: 'Trabalho',
      color: '#8b5cf6',
      isSystem: true,
      createdAt: '2026-10-01T00:00:00Z',
    });

    vi.mocked(db.returning).mockReturnValueOnce([{
      id: 'ev-work',
      userId: 'user-1',
      title: 'Daily Meeting',
    }] as any);

    const result = await createEvent('user-1', {
      title: 'Daily Meeting',
      startTime: '2026-10-03T10:00:00.000Z',
      endTime: '2026-10-03T10:30:00.000Z',
      tagId: 'tag-work',
    });

    expect(result.event.title).toBe('Daily Meeting');
    expect(db.insert).toHaveBeenCalled();
  });

  it('deve criar diretamente uma Consulta MÃ©dica agendada quando a tag for SaÃºde', async () => {
    vi.mocked(tagsService.getTagById).mockResolvedValueOnce({
      id: 'tag-health',
      userId: 'user-1',
      name: 'Saúde',
      color: '#10b981',
      isSystem: true,
      createdAt: '2026-10-01T00:00:00Z',
    });

    vi.mocked(db.returning).mockReturnValueOnce([{
      id: 'apt-health',
      userId: 'user-1',
      specialty: 'Cardiologia',
      professionalName: 'Dra Ana',
      appointmentAt: '2026-10-04T14:00:00.000Z',
      status: 'scheduled',
      createdAt: '2026-10-03T10:00:00.000Z',
    }] as any);

    const result = await createEvent('user-1', {
      title: 'Cardiologia',
      location: 'Dra Ana',
      startTime: '2026-10-04T14:00:00.000Z',
      endTime: '2026-10-04T15:00:00.000Z',
      tagId: 'tag-health',
    });

    expect(result.appointment).toBeDefined();
    expect(result.appointment?.status).toBe('scheduled');
    expect(result.event.title).toContain('Cardiologia');
    expect(db.insert).toHaveBeenCalled();
  });

  it('deve criar um evento com campos de exercÃ­cio (categoria, duraÃ§Ã£o e foto)', async () => {
    vi.mocked(tagsService.getTagById).mockResolvedValueOnce({
      id: 'tag-ex',
      userId: 'user-1',
      name: 'ExercÃ­cio',
      color: '#f97316',
      isSystem: true,
      createdAt: '2026-10-01T00:00:00Z',
    });

    vi.mocked(db.returning).mockReturnValueOnce([{
      id: 'ev-exercise-1',
      userId: 'user-1',
      title: 'Treino de Pilates',
      activityCategoryId: 'pilates',
      durationMinutes: 50,
      photoUrl: '/uploads/events/pilates.jpg',
    }] as any);

    const result = await createEvent('user-1', {
      title: 'Treino de Pilates',
      startTime: '2026-10-15T09:00:00.000Z',
      endTime: '2026-10-15T09:50:00.000Z',
      tagId: 'tag-ex',
      activityCategoryId: 'pilates',
      durationMinutes: 50,
      photoUrl: '/uploads/events/pilates.jpg',
    });

    expect(result.event.title).toBe('Treino de Pilates');
    expect(result.event.activityCategoryId).toBe('pilates');
    expect(result.event.durationMinutes).toBe(50);
    expect(result.event.photoUrl).toBe('/uploads/events/pilates.jpg');
    expect(db.insert).toHaveBeenCalled();
  });

  it('deve adicionar reaÃ§Ã£o com emoji a um evento existente', async () => {
    vi.mocked(db.returning).mockReturnValueOnce([{
      id: 'react-1',
      eventId: 'ev-1',
      userId: 'user-1',
      emoji: 'ðŸ”¥',
      createdAt: '2026-10-10T12:00:00Z',
    }] as any);

    const result = await addEventReaction('user-1', 'ev-1', 'ðŸ”¥');
    expect(result).toBeDefined();
    expect(result?.emoji).toBe('ðŸ”¥');
    expect(db.insert).toHaveBeenCalled();
  });

  it('deve remover reaÃ§Ã£o com emoji de um evento', async () => {
    vi.mocked(db.returning).mockReturnValueOnce([{
      id: 'react-1',
      eventId: 'ev-1',
      userId: 'user-1',
      emoji: 'ðŸ”¥',
    }] as any);

    const result = await removeEventReaction('user-1', 'ev-1', 'ðŸ”¥');
    expect(result).toBeDefined();
    expect(db.delete).toHaveBeenCalled();
  });

  it('deve retornar feed de atividades fÃ­sicas formatado como polaroid', async () => {
    vi.mocked(db.query.events.findMany).mockResolvedValueOnce([
      {
        id: 'ev-ex-1',
        userId: 'user-1',
        title: 'Pilates Matutino',
        description: 'Alongamento',
        startTime: '2026-10-10T08:00:00Z',
        endTime: '2026-10-10T08:50:00Z',
        activityCategoryId: 'pilates',
        durationMinutes: 50,
        photoUrl: '/uploads/events/mat.jpg',
        isAllDay: false,
        isRecurring: true,
        createdAt: '2026-10-10T07:00:00Z',
        tag: { id: 'tag-ex', name: 'ExercÃ­cio' },
        reactions: [
          {
            id: 'r-1',
            eventId: 'ev-ex-1',
            userId: 'user-1',
            emoji: 'ðŸ’ª',
            createdAt: '2026-10-10T08:30:00Z',
            user: { name: 'Stella' },
          },
        ],
      },
    ] as any);

    const feed = await getPhysicalActivitiesFeed('user-1');
    expect(feed).toHaveLength(1);
    expect(feed[0].title).toBe('Pilates Matutino');
    expect(feed[0].activityCategoryLabel).toBe('Pilates');
    expect(feed[0].reactions).toHaveLength(1);
    expect(feed[0].reactions[0].emoji).toBe('ðŸ’ª');
  });
  it('deve criar um evento com emoji associado', async () => {
    vi.mocked(tagsService.getTagById).mockResolvedValueOnce({
      id: 'tag-med',
      userId: 'user-1',
      name: 'Medicamento',
      color: '#3b82f6',
      isSystem: false,
      createdAt: '2026-10-01T00:00:00Z',
    });

    vi.mocked(db.returning).mockReturnValueOnce([{
      id: 'ev-emoji-1',
      userId: 'user-1',
      title: 'Tomar antibiótico',
      emoji: '💊',
    }] as any);

    const result = await createEvent('user-1', {
      title: 'Tomar antibiótico',
      startTime: '2026-10-19T08:00:00.000Z',
      endTime: '2026-10-19T08:15:00.000Z',
      tagId: 'tag-med',
      emoji: '💊',
    });

    expect(result.event.title).toBe('Tomar antibiótico');
    expect(result.event.emoji).toBe('💊');
    expect(db.insert).toHaveBeenCalled();
  });

  it('deve calcular frequência semanal com recorrências, diferenciando dias concluídos, perdidos e planejados', async () => {
    const recurringRule = JSON.stringify({
      frequency: 'weekly',
      interval: 1,
      daysOfWeek: [1, 3, 5], // Segunda, Quarta, Sexta
      endType: 'never',
    });

    // 1ª chamada a findMany (dentro de getPhysicalActivitiesFeed)
    // 2ª chamada a findMany (dentro de getWeeklyPhysicalActivityFrequency para recurringExerciseEvents)
    vi.mocked(db.query.events.findMany)
      .mockResolvedValueOnce([
        {
          id: 'ev-completed-mon',
          userId: 'user-1',
          title: 'Pilates',
          startTime: '2026-10-05T10:00:00.000Z', // Segunda-feira (passado)
          endTime: '2026-10-05T11:00:00.000Z',
          activityCategoryId: 'pilates',
          isAllDay: false,
          isRecurring: false,
          createdAt: '2026-10-05T09:00:00.000Z',
          tag: { id: 'tag-ex', name: 'Exercício' },
          reactions: [],
        },
      ] as any)
      .mockResolvedValueOnce([
        {
          id: 'ev-rec-1',
          userId: 'user-1',
          title: 'Pilates Recorrente',
          startTime: '2026-10-01T10:00:00.000Z',
          endTime: '2026-10-01T11:00:00.000Z',
          activityCategoryId: 'pilates',
          isAllDay: false,
          isRecurring: true,
          recurrenceRule: recurringRule,
          createdAt: '2026-10-01T09:00:00.000Z',
          tag: { id: 'tag-ex', name: 'Exercício' },
        },
      ] as any);

    const freq = await getWeeklyPhysicalActivityFrequency('user-1', '2026-10-07');

    expect(freq.days).toHaveLength(7);
    // Domingo (0) -> none
    expect(freq.days[0].status).toBe('none');
    // Segunda (1) -> completed (ev-completed-mon registrado em 2026-10-05)
    expect(freq.days[1].status).toBe('completed');
    // Quarta (3) e Sexta (5) de uma semana passada sem registro concluído -> missed
    expect(freq.days[3].status).toBe('missed');
    expect(freq.days[5].status).toBe('missed');
  });
});
