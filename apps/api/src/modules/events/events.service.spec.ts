import { describe, it, expect, vi, beforeEach } from 'vitest';
import { listEvents, createEvent } from './events.service.js';
import { db } from '../../db/client.js';
import * as tagsService from '../tags/tags.service.js';

vi.mock('../../db/client.js', () => {
  return {
    db: {
      query: {
        users: {
          findFirst: vi.fn().mockResolvedValue({ id: 'user-1', familyId: 'fam-1' }),
        },
        events: {
          findMany: vi.fn().mockResolvedValue([{ id: 'ev-1', title: 'Reunião' }]),
          findFirst: vi.fn().mockResolvedValue({ id: 'ev-1', title: 'Reunião' }),
        },
      },
      insert: vi.fn().mockReturnThis(),
      values: vi.fn().mockReturnThis(),
      returning: vi.fn().mockReturnValue({
        all: vi.fn().mockReturnValue([{ id: 'ev-1', title: 'Reunião' }]),
      }),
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

    vi.mocked(db.returning).mockReturnValueOnce({
      all: vi.fn().mockReturnValueOnce([{
        id: 'ev-work',
        userId: 'user-1',
        title: 'Daily Meeting',
      }]),
    } as any);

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

    vi.mocked(db.returning).mockReturnValueOnce({
      all: vi.fn().mockReturnValueOnce([{
        id: 'apt-health',
        userId: 'user-1',
        specialty: 'Cardiologia',
        professionalName: 'Dra Ana',
        appointmentAt: '2026-10-04T14:00:00.000Z',
        status: 'scheduled',
        createdAt: '2026-10-03T10:00:00.000Z',
      }]),
    } as any);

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

    vi.mocked(db.returning).mockReturnValueOnce({
      all: vi.fn().mockReturnValueOnce([{
        id: 'ev-exercise-1',
        userId: 'user-1',
        title: 'Treino de Pilates',
        activityCategoryId: 'pilates',
        durationMinutes: 50,
        photoUrl: '/uploads/events/pilates.jpg',
      }]),
    } as any);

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

  it('deve criar um evento com emoji associado', async () => {
    vi.mocked(tagsService.getTagById).mockResolvedValueOnce({
      id: 'tag-med',
      userId: 'user-1',
      name: 'Medicamento',
      color: '#3b82f6',
      isSystem: false,
      createdAt: '2026-10-01T00:00:00Z',
    });

    vi.mocked(db.returning).mockReturnValueOnce({
      all: vi.fn().mockReturnValueOnce([{
        id: 'ev-emoji-1',
        userId: 'user-1',
        title: 'Tomar antibiótico',
        emoji: '💊',
      }]),
    } as any);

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
});
