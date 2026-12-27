import { describe, it, expect, vi, beforeEach } from 'vitest';
import fs from 'node:fs';
import {
  listEvents,
  createEvent,
  updateEvent,
  deleteEvent,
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
          findMany: vi.fn().mockResolvedValue([{ id: 'user-1', familyId: 'fam-1', name: 'Member B' }]),
        },
        dependents: {
          findMany: vi.fn().mockResolvedValue([]),
        },
        events: {
          findMany: vi.fn().mockResolvedValue([{ id: 'ev-1', title: 'Reunião' }]),
          findFirst: vi.fn().mockResolvedValue({ id: 'ev-1', title: 'Reunião' }),
        },
        eventReactions: {
          findFirst: vi.fn().mockResolvedValue(null),
        },
      },
      insert: vi.fn().mockReturnThis(),
      values: vi.fn().mockReturnThis(),
      update: vi.fn().mockReturnThis(),
      set: vi.fn().mockReturnThis(),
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

  it('deve listar eventos do usuário', async () => {
    const result = await listEvents('user-1');
    expect(result).toEqual([{ id: 'ev-1', title: 'Reunião' }]);
    expect(db.query.events.findMany).toHaveBeenCalled();
  });

  it('deve criar um evento comum quando a tag não for Saúde', async () => {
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

  it('deve criar diretamente uma Consulta Médica agendada quando a tag for Saúde', async () => {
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

  it('deve criar um evento com campos de exercício (categoria, duração e foto)', async () => {
    vi.mocked(tagsService.getTagById).mockResolvedValueOnce({
      id: 'tag-ex',
      userId: 'user-1',
      name: 'Exercício',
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

  it('deve adicionar reação com emoji a um evento existente', async () => {
    vi.mocked(db.returning).mockReturnValueOnce([{
      id: 'react-1',
      eventId: 'ev-1',
      userId: 'user-1',
      emoji: '🔥',
      createdAt: '2026-10-10T12:00:00Z',
    }] as any);

    const result = await addEventReaction('user-1', 'ev-1', '🔥');
    expect(result).toBeDefined();
    expect(result?.emoji).toBe('🔥');
    expect(db.insert).toHaveBeenCalled();
  });

  it('deve remover reação com emoji de um evento', async () => {
    vi.mocked(db.returning).mockReturnValueOnce([{
      id: 'react-1',
      eventId: 'ev-1',
      userId: 'user-1',
      emoji: '🔥',
    }] as any);

    const result = await removeEventReaction('user-1', 'ev-1', '🔥');
    expect(result).toBeDefined();
    expect(db.delete).toHaveBeenCalled();
  });

  it('deve retornar feed de atividades físicas formatado como polaroid', async () => {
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
        tag: { id: 'tag-ex', name: 'Exercício' },
        reactions: [
          {
            id: 'r-1',
            eventId: 'ev-ex-1',
            userId: 'user-1',
            emoji: '💪',
            createdAt: '2026-10-10T08:30:00Z',
            user: { name: 'Member B' },
          },
        ],
      },
    ] as any);

    const feed = await getPhysicalActivitiesFeed('user-1');
    expect(feed).toHaveLength(1);
    expect(feed[0].title).toBe('Pilates Matutino');
    expect(feed[0].activityCategoryLabel).toBe('Pilates');
    expect(feed[0].reactions).toHaveLength(1);
    expect(feed[0].reactions[0].emoji).toBe('💪');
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

  it('deve compartilhar fotos e atividades entre todos os membros da mesma família (familyId) mantendo o autor de cada postagem', async () => {
    vi.mocked(db.query.users.findFirst).mockResolvedValueOnce({
      id: 'user-1',
      familyId: 'fam-1',
      name: 'Member A',
      avatarUrl: '/uploads/avatars/member-a.jpg',
    } as any);

    vi.mocked(db.query.users.findMany).mockResolvedValueOnce([
      {
        id: 'user-1',
        familyId: 'fam-1',
        name: 'Member A',
        avatarUrl: '/uploads/avatars/member-a.jpg',
      },
      {
        id: 'user-2',
        familyId: 'fam-1',
        name: 'Member C',
        avatarUrl: '/uploads/avatars/member-c.jpg',
      },
    ] as any);

    vi.mocked(db.query.events.findMany).mockResolvedValueOnce([
      {
        id: 'ev-member-a',
        userId: 'user-1',
        familyId: 'fam-1',
        subjectId: null,
        title: 'Pilates',
        startTime: '2026-10-20T09:00:00.000Z',
        endTime: '2026-10-20T10:00:00.000Z',
        activityCategoryId: 'pilates',
        photoUrl: '/uploads/events/member-a-pilates.jpg',
        isAllDay: false,
        isRecurring: false,
        createdAt: '2026-10-20T09:00:00.000Z',
        tag: { id: 'tag-ex', name: 'Exercício' },
        reactions: [],
      },
      {
        id: 'ev-member-c',
        userId: 'user-1',
        familyId: 'fam-1',
        subjectId: 'user-2',
        title: 'Musculação',
        startTime: '2026-10-20T11:00:00.000Z',
        endTime: '2026-10-20T12:00:00.000Z',
        activityCategoryId: 'gym',
        photoUrl: '/uploads/events/member-c-gym.jpg',
        isAllDay: false,
        isRecurring: false,
        createdAt: '2026-10-20T11:00:00.000Z',
        tag: { id: 'tag-ex', name: 'Exercício' },
        reactions: [],
      },
      {
        id: 'ev-other-family',
        userId: 'user-99',
        familyId: 'fam-other',
        subjectId: null,
        title: 'Corrida Externa',
        startTime: '2026-10-20T13:00:00.000Z',
        endTime: '2026-10-20T14:00:00.000Z',
        activityCategoryId: 'running',
        photoUrl: '/uploads/events/other.jpg',
        isAllDay: false,
        isRecurring: false,
        createdAt: '2026-10-20T13:00:00.000Z',
        tag: { id: 'tag-ex', name: 'Exercício' },
        reactions: [],
      },
    ] as any);

    // Mesmo quando outro membro (user-2) está selecionado no perfil ativo, o feed retorna todas as postagens da família fam-1
    const feed = await getPhysicalActivitiesFeed('user-1', 'user-2');

    expect(feed).toHaveLength(2);
    expect(feed[0].id).toBe('ev-member-c');
    expect(feed[0].subjectName).toBe('Member C');
    expect(feed[0].subjectAvatarUrl).toBe('/uploads/avatars/member-c.jpg');
    expect(feed[0].photoUrl).toBe('/uploads/events/member-c-gym.jpg');

    expect(feed[1].id).toBe('ev-member-a');
    expect(feed[1].userName).toBe('Member A');
    expect(feed[1].userAvatarUrl).toBe('/uploads/avatars/member-a.jpg');
    expect(feed[1].subjectName).toBeNull();
    expect(feed[1].photoUrl).toBe('/uploads/events/member-a-pilates.jpg');
  });

  it('deve remover foto antiga do disco ao atualizar ou excluir evento com photoUrl', async () => {
    const unlinkSpy = vi.spyOn(fs.promises, 'unlink').mockResolvedValue(undefined);

    vi.mocked(db.query.events.findFirst)
      .mockResolvedValueOnce({
        id: 'ev-photo-1',
        userId: 'user-1',
        title: 'Pilates',
        photoUrl: '/uploads/events/old-photo.jpg',
        startTime: '2026-10-20T09:00:00.000Z',
        endTime: '2026-10-20T10:00:00.000Z',
        isRecurring: false,
        recurrenceRule: null,
      } as any)
      .mockResolvedValueOnce({
        id: 'ev-photo-1',
        userId: 'user-1',
        title: 'Musculação',
        photoUrl: '/uploads/events/new-photo.jpg',
        startTime: '2026-10-20T09:00:00.000Z',
        endTime: '2026-10-20T10:00:00.000Z',
        isRecurring: false,
        recurrenceRule: null,
      } as any);

    await updateEvent('user-1', 'ev-photo-1', {
      title: 'Musculação',
      activityCategoryId: 'musculacao',
      photoUrl: '/uploads/events/new-photo.jpg',
    });

    expect(unlinkSpy).toHaveBeenCalledTimes(1);
    expect(unlinkSpy.mock.calls[0][0]).toContain('old-photo.jpg');

    vi.mocked(db.query.events.findFirst).mockResolvedValueOnce({
      id: 'ev-photo-1',
      userId: 'user-1',
      title: 'Musculação',
      photoUrl: '/uploads/events/new-photo.jpg',
      startTime: '2026-10-20T09:00:00.000Z',
      endTime: '2026-10-20T10:00:00.000Z',
      isRecurring: false,
      recurrenceRule: null,
    } as any);

    const deleted = await deleteEvent('user-1', 'ev-photo-1');
    expect(deleted).toEqual({ id: 'ev-photo-1' });
    expect(unlinkSpy).toHaveBeenCalledTimes(2);
    expect(unlinkSpy.mock.calls[1][0]).toContain('new-photo.jpg');

    unlinkSpy.mockRestore();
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
