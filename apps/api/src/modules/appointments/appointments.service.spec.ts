import { describe, it, expect, vi, beforeEach } from 'vitest';
import { createAppointment, listAppointments, listSpecialties } from './appointments.service.js';
import { db } from '../../db/client.js';

vi.mock('../../db/client.js', () => {
  const mockTx = {
    insert: vi.fn().mockReturnThis(),
    values: vi.fn().mockReturnThis(),
    returning: vi.fn().mockReturnThis(),
    all: vi.fn(),
  };

  return {
    db: {
      select: vi.fn().mockReturnThis(),
      from: vi.fn().mockReturnThis(),
      where: vi.fn().mockResolvedValue([{ specialty: 'Cardiologia' }]),
      query: {
        appointments: {
          findMany: vi.fn().mockResolvedValue([]),
        },
      },
      transaction: vi.fn((cb) => cb(mockTx)),
    },
  };
});

describe('Appointments Service', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('should list all specialties combined with defaults', async () => {
    const result = await listSpecialties('user-123');
    expect(result).toContain('Cardiologia');
    expect(result).toContain('Psiquiatria');
  });

  it('should apply 60 minutes fallback to endTime when omitted during creation', async () => {
    const mockTx = {
      insert: vi.fn().mockReturnThis(),
      values: vi.fn().mockImplementation((val) => {
        return {
          returning: () => [val],
        };
      }),
    };

    vi.mocked(db.transaction).mockImplementationOnce((cb: any) => cb(mockTx));

    const input = {
      specialty: 'Cardiologia',
      professionalName: 'Dr. Silva',
      appointmentAt: '2026-10-03T10:00:00.000Z',
    };

    const result = await createAppointment('user-123', input);
    expect(result.appointment.appointmentAt).toBe('2026-10-03T10:00:00.000Z');
    expect(result.appointment.endTime).toBe('2026-10-03T11:00:00.000Z');
  });
  it('should save recurrenceRule and isRecurring when recurrence is passed to createAppointment', async () => {
    let insertedVal: any = null;
    const mockTx = {
      insert: vi.fn().mockReturnThis(),
      values: vi.fn().mockImplementation((val) => {
        insertedVal = val;
        return {
          returning: () => [val],
        };
      }),
    };

    vi.mocked(db.transaction).mockImplementationOnce((cb: any) => cb(mockTx));

    const recurrence = {
      frequency: 'weekly' as const,
      interval: 1,
      daysOfWeek: [1],
      endType: 'never' as const,
    };

    const input = {
      specialty: 'Fisioterapia',
      professionalName: 'Dr. Roberto',
      appointmentAt: '2026-10-05T14:00:00.000Z',
      endTime: '2026-10-05T15:00:00.000Z',
      recurrence,
    };

    const result = await createAppointment('user-123', input);
    expect(result.appointment.isRecurring).toBe(true);
    expect(result.appointment.recurrenceRule).toBe(JSON.stringify(recurrence));
    expect(insertedVal.isRecurring).toBe(true);
  });

  it('should default visibility to personal and subjectId to userId when omitted', async () => {
    let insertedVal: any = null;
    const mockTx = {
      insert: vi.fn().mockReturnThis(),
      values: vi.fn().mockImplementation((val) => {
        insertedVal = val;
        return {
          returning: () => [val],
        };
      }),
    };

    vi.mocked(db.transaction).mockImplementationOnce((cb: any) => cb(mockTx));

    const result = await createAppointment('user-123', {
      specialty: 'Dermatologia',
      professionalName: 'Dra. Silva',
      appointmentAt: '2026-10-10T09:00:00.000Z',
    });

    expect(result.appointment.visibility).toBe('personal');
    expect(result.appointment.subjectId).toBe('user-123');
    expect(insertedVal.visibility).toBe('personal');
  });

  it('should persist explicit public visibility on appointment and returnAppointment', async () => {
    const insertedVals: any[] = [];
    const mockTx = {
      insert: vi.fn().mockReturnThis(),
      values: vi.fn().mockImplementation((val) => {
        insertedVals.push(val);
        return {
          returning: () => [val],
        };
      }),
    };

    vi.mocked(db.transaction).mockImplementationOnce((cb: any) => cb(mockTx));

    const result = await createAppointment('user-123', {
      subjectId: 'member-2',
      specialty: 'Pediatria',
      professionalName: 'Dr. Lucas',
      appointmentAt: '2026-10-12T10:00:00.000Z',
      returnDate: '2026-11-12T10:00:00.000Z',
      visibility: 'public',
    });

    expect(result.appointment.visibility).toBe('public');
    expect(result.appointment.subjectId).toBe('member-2');
    expect(result.returnAppointment?.visibility).toBe('public');
    expect(insertedVals[0].visibility).toBe('public');
    expect(insertedVals[1].visibility).toBe('public');
  });

  it('should query appointments with visibility condition when listing', async () => {
    vi.mocked(db.query.appointments.findMany).mockResolvedValueOnce([]);
    await listAppointments('user-123', 'scheduled', 'member-2');
    expect(db.query.appointments.findMany).toHaveBeenCalledTimes(1);
  });
});
