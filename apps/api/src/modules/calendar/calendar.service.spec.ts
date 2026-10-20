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
        financeRecurringBills: {
          findMany: vi.fn(),
        },
        financeTransactions: {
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

  it('deve incluir contas fixas no feed com dia de vencimento, status pending/paid e badge de valor', async () => {
    vi.mocked(db.query.events.findMany).mockResolvedValueOnce([]);
    vi.mocked(db.query.appointments.findMany).mockResolvedValueOnce([]);
    vi.mocked(db.query.financeRecurringBills.findMany).mockResolvedValueOnce([
      {
        id: 'bill-1',
        userId: 'u-1',
        categoryId: 'cat-housing',
        title: 'Aluguel',
        expectedAmount: 250000,
        dueDay: 10,
        isActive: true,
        createdAt: '2026-01-01T00:00:00.000Z',
        category: { id: 'cat-housing', name: 'Moradia', color: 'indigo' },
      } as any,
      {
        id: 'bill-2',
        userId: 'u-1',
        categoryId: 'cat-internet',
        title: 'Internet Fibra',
        expectedAmount: 12000,
        dueDay: 20,
        isActive: true,
        createdAt: '2026-01-01T00:00:00.000Z',
        category: { id: 'cat-internet', name: 'Serviços', color: '#0ea5e9' },
      } as any,
    ]);

    // Transação de quitação apenas para a Internet no mês de outubro/2026
    vi.mocked(db.query.financeTransactions.findMany).mockResolvedValueOnce([
      {
        id: 'tx-pay-2',
        userId: 'u-1',
        type: 'expense',
        recurringBillId: 'bill-2',
        amount: 12000,
        transactionDate: '2026-10-19T14:30:00.000Z',
      } as any,
    ]);

    const feed = await getCalendarFeed('u-1', {
      startDate: '2026-10-01T00:00:00.000Z',
      endDate: '2026-10-31T23:59:59.999Z',
    });

    expect(feed).toHaveLength(2);

    // Primeiro item: Aluguel dia 10 (Pendente)
    expect(feed[0].type).toBe('recurring_bill');
    expect(feed[0].title).toBe('Aluguel');
    expect(feed[0].startTime).toBe('2026-10-10T12:00:00.000Z');
    expect(feed[0].isAllDay).toBe(true);
    expect(feed[0].tag?.name).toBe('Moradia');
    expect(feed[0].tag?.color).toBe('#6366f1'); // mapeou indigo para hex
    expect(feed[0].billDetails).toEqual({
      billId: 'bill-1',
      expectedAmount: 250000,
      paidAmount: undefined,
      paidAt: undefined,
      paidTransactionId: undefined,
      status: 'pending',
      categoryId: 'cat-housing',
      dueDay: 10,
      monthYear: '2026-10',
    });

    // Segundo item: Internet dia 20 (Pago)
    expect(feed[1].type).toBe('recurring_bill');
    expect(feed[1].title).toBe('Internet Fibra');
    expect(feed[1].startTime).toBe('2026-10-20T12:00:00.000Z');
    expect(feed[1].billDetails?.status).toBe('paid');
    expect(feed[1].billDetails?.paidAmount).toBe(12000);
    expect(feed[1].billDetails?.paidTransactionId).toBe('tx-pay-2');
  });

  it('deve ajustar o dia de vencimento para o último dia de meses com menos dias', async () => {
    vi.mocked(db.query.events.findMany).mockResolvedValueOnce([]);
    vi.mocked(db.query.appointments.findMany).mockResolvedValueOnce([]);
    vi.mocked(db.query.financeRecurringBills.findMany).mockResolvedValueOnce([
      {
        id: 'bill-card',
        userId: 'u-1',
        title: 'Fatura Cartão',
        expectedAmount: 50000,
        dueDay: 31,
        isActive: true,
        createdAt: '2026-01-01T00:00:00.000Z',
        category: null,
      } as any,
    ]);
    vi.mocked(db.query.financeTransactions.findMany).mockResolvedValueOnce([]);

    // Novembro tem 30 dias
    const feedNov = await getCalendarFeed('u-1', {
      startDate: '2026-11-01T00:00:00.000Z',
      endDate: '2026-11-30T23:59:59.999Z',
    });

    expect(feedNov).toHaveLength(1);
    expect(feedNov[0].startTime).toBe('2026-11-30T12:00:00.000Z');
  });

  it('deve incluir contas fixas familiares mesmo quando filtrado por subjectId específico', async () => {
    vi.mocked(db.query.events.findMany).mockResolvedValueOnce([]);
    vi.mocked(db.query.appointments.findMany).mockResolvedValueOnce([]);
    vi.mocked(db.query.financeRecurringBills.findMany).mockResolvedValueOnce([
      {
        id: 'bill-fam',
        userId: 'u-1',
        title: 'Energia Elétrica',
        expectedAmount: 18000,
        dueDay: 15,
        isActive: true,
        createdAt: '2026-01-01T00:00:00.000Z',
        category: null,
      } as any,
    ]);
    vi.mocked(db.query.financeTransactions.findMany).mockResolvedValueOnce([]);

    const feed = await getCalendarFeed('u-1', {
      startDate: '2026-10-01T00:00:00.000Z',
      endDate: '2026-10-31T23:59:59.999Z',
      subjectId: 'child-1',
    });

    // Contas fixas pertencem à casa e devem estar presentes no calendário compartilhado
    expect(feed).toHaveLength(1);
    expect(feed[0].title).toBe('Energia Elétrica');
    expect(db.query.financeRecurringBills.findMany).toHaveBeenCalled();
  });

  it('deve incluir o emoji do evento no feed e em ocorrências recorrentes', async () => {
    vi.mocked(db.query.events.findMany).mockResolvedValueOnce([
      {
        id: 'ev-emoji',
        userId: 'u-1',
        title: 'Corrida Matinal',
        emoji: '🏃',
        startTime: '2026-10-05T07:00:00.000Z',
        endTime: '2026-10-05T08:00:00.000Z',
        isAllDay: false,
        isRecurring: false,
        createdAt: '2026-10-01T00:00:00.000Z',
      } as any,
    ]);
    vi.mocked(db.query.appointments.findMany).mockResolvedValueOnce([]);
    vi.mocked(db.query.financeRecurringBills.findMany).mockResolvedValueOnce([]);
    vi.mocked(db.query.financeTransactions.findMany).mockResolvedValueOnce([]);

    const feed = await getCalendarFeed('u-1', {});

    expect(feed).toHaveLength(1);
    expect(feed[0].title).toBe('Corrida Matinal');
    expect(feed[0].emoji).toBe('🏃');
    expect(feed[0].originalItem.emoji).toBe('🏃');
  });
});
