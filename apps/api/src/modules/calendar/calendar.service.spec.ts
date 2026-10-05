import { describe, it, expect, vi, beforeEach } from 'vitest';
import { getCalendarFeed } from './calendar.service.js';
import { db } from '../../db/client.js';

vi.mock('../../db/client.js', () => {
  return {
    db: {
      query: {
        events: {
          findMany: vi.fn(),
        },
        appointments: {
          findMany: vi.fn(),
        },
      },
    },
  };
});

describe('Calendar Service', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('deve agregar eventos e consultas em um único feed ordenado por horário', async () => {
    vi.mocked(db.query.events.findMany).mockResolvedValueOnce([
      {
        id: 'ev-1',
        userId: 'u-1',
        title: 'Academia',
        description: null,
        location: null,
        startTime: '2026-10-03T18:00:00.000Z',
        endTime: '2026-10-03T19:00:00.000Z',
        isAllDay: false,
        tagId: null,
        tag: null,
        subjectId: null,
        createdAt: '2026-10-01T00:00:00.000Z',
      } as any,
    ]);

    vi.mocked(db.query.appointments.findMany).mockResolvedValueOnce([
      {
        id: 'apt-1',
        userId: 'u-1',
        specialty: 'Dermatologia',
        professionalName: 'Dr Silva',
        appointmentAt: '2026-10-03T09:00:00.000Z',
        endTime: '2026-10-03T10:00:00.000Z',
        status: 'scheduled',
        tagId: 't-health',
        tag: { id: 't-health', name: 'Saúde', color: '#10b981', isSystem: true, createdAt: '2026-10-01' },
        attachments: [],
        createdAt: '2026-10-01T00:00:00.000Z',
      } as any,
    ]);

    const feed = await getCalendarFeed('u-1', {});

    expect(feed).toHaveLength(2);
    // Primeiro item deve ser a consulta médica (09:00)
    expect(feed[0].type).toBe('appointment');
    expect(feed[0].title).toBe('Dermatologia - Dr Silva');
    expect(feed[0].startTime).toBe('2026-10-03T09:00:00.000Z');

    // Segundo item deve ser o evento (18:00)
    expect(feed[1].type).toBe('event');
    expect(feed[1].title).toBe('Academia');
    expect(feed[1].startTime).toBe('2026-10-03T18:00:00.000Z');
  });

  it('deve expandir ocorrências de evento recorrente semanal dentro do intervalo solicitado', async () => {
    vi.mocked(db.query.events.findMany).mockResolvedValueOnce([
      {
        id: 'ev-rec-1',
        userId: 'u-1',
        title: 'Pilates',
        description: null,
        location: null,
        startTime: '2026-10-02T10:00:00.000Z', // Sexta
        endTime: '2026-10-02T11:00:00.000Z',
        isAllDay: false,
        isRecurring: true,
        recurrenceRule: JSON.stringify({
          frequency: 'weekly',
          daysOfWeek: [5], // Toda sexta
          endType: 'after',
          count: 3,
        }),
        createdAt: '2026-10-01T00:00:00.000Z',
      } as any,
    ]);

    vi.mocked(db.query.appointments.findMany).mockResolvedValueOnce([]);

    const feed = await getCalendarFeed('u-1', {
      startDate: '2026-10-01T00:00:00.000Z',
      endDate: '2026-10-31T23:59:59.999Z',
    });

    expect(feed).toHaveLength(3);
    expect(feed[0].isRecurring).toBe(true);
    expect(feed[0].startTime).toBe('2026-10-02T10:00:00.000Z');
    expect(feed[1].startTime).toBe('2026-10-09T10:00:00.000Z');
    expect(feed[2].startTime).toBe('2026-10-16T10:00:00.000Z');
  });

  it('não deve incluir ocorrências presentes em exceptions', async () => {
    vi.mocked(db.query.events.findMany).mockResolvedValueOnce([
      {
        id: 'ev-rec-2',
        userId: 'u-1',
        title: 'Academia',
        startTime: '2026-10-02T10:00:00.000Z',
        endTime: '2026-10-02T11:00:00.000Z',
        isAllDay: false,
        isRecurring: true,
        recurrenceRule: JSON.stringify({
          frequency: 'weekly',
          daysOfWeek: [5],
          endType: 'after',
          count: 3,
          exceptions: ['2026-10-09'],
        }),
        createdAt: '2026-10-01T00:00:00.000Z',
      } as any,
    ]);

    vi.mocked(db.query.appointments.findMany).mockResolvedValueOnce([]);

    const feed = await getCalendarFeed('u-1', {
      startDate: '2026-10-01T00:00:00.000Z',
      endDate: '2026-10-31T23:59:59.999Z',
    });

    // Ocorrência de 2026-10-09 foi pulada
    expect(feed).toHaveLength(2);
    expect(feed[0].startTime).toBe('2026-10-02T10:00:00.000Z');
    expect(feed[1].startTime).toBe('2026-10-16T10:00:00.000Z');
  });
});
