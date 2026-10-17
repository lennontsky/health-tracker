import { describe, it, expect, vi, beforeEach } from 'vitest';
import {
  listBiometricLogs,
  createBiometricLog,
  deleteBiometricLog,
} from './biometrics.service.js';
import { db } from '../../db/client.js';

vi.mock('../../db/client.js', () => {
  return {
    db: {
      select: vi.fn().mockReturnThis(),
      from: vi.fn().mockReturnThis(),
      where: vi.fn().mockReturnThis(),
      orderBy: vi.fn().mockResolvedValue([
        {
          id: 'bio-1',
          userId: 'user-123',
          subjectId: 'sub-1',
          weight: 68.5,
          height: 165,
          loggedAt: '2026-10-17T10:00:00.000Z',
          notes: null,
          createdAt: '2026-10-17T10:00:00.000Z',
        },
      ]),

      insert: vi.fn().mockReturnThis(),
      values: vi.fn().mockReturnThis(),
      returning: vi.fn().mockResolvedValue([
        {
          id: 'bio-2',
          userId: 'user-123',
          subjectId: 'sub-1',
          weight: 70.2,
          height: 175,
          loggedAt: '2026-10-17T12:00:00.000Z',
          notes: 'Pós-treino',
          createdAt: '2026-10-17T12:00:00.000Z',
        },
      ]),

      delete: vi.fn().mockReturnThis(),
    },
  };
});

describe('Biometrics Service', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('should list biometric logs for a user and optional subjectId', async () => {
    const result = await listBiometricLogs('user-123', 'sub-1');
    expect(result).toHaveLength(1);
    expect(result[0].weight).toBe(68.5);
    expect(db.select).toHaveBeenCalled();
  });

  it('should create a biometric log with weight and height', async () => {
    const data = {
      subjectId: 'sub-1',
      weight: 70.2,
      height: 175,
      notes: 'Pós-treino',
    };

    const result = await createBiometricLog('user-123', data);
    expect(result).toMatchObject({
      id: 'bio-2',
      weight: 70.2,
      height: 175,
    });
    expect(db.insert).toHaveBeenCalled();
  });

  it('should delete a biometric log', async () => {
    vi.mocked(db.delete).mockReturnThis();
    vi.mocked((db as any).where).mockReturnThis();
    vi.mocked((db as any).returning).mockResolvedValueOnce([{ id: 'bio-1' }]);

    const result = await deleteBiometricLog('user-123', 'bio-1');
    expect(result).toEqual({ id: 'bio-1' });
    expect(db.delete).toHaveBeenCalled();
  });
});
