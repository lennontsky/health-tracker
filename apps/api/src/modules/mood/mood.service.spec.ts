import { describe, it, expect, vi, beforeEach } from 'vitest';
import { listMoodLogs, createMoodLog, updateMoodLog, deleteMoodLog } from './mood.service.js';
import { db } from '../../db/client.js';

vi.mock('../../db/client.js', () => {
  return {
    db: {
      query: {
        moodLogs: {
          findMany: vi.fn().mockResolvedValue([{ id: '1', score: 3 }]),
        }
      },
      insert: vi.fn().mockReturnThis(),
      update: vi.fn().mockReturnThis(),
      delete: vi.fn().mockReturnThis(),
      values: vi.fn().mockReturnThis(),
      set: vi.fn().mockReturnThis(),
      where: vi.fn().mockReturnThis(),
      returning: vi.fn(),
    }
  };
});

describe('Mood Service', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('should list mood logs', async () => {
    const result = await listMoodLogs('user-1');
    expect(result).toEqual([{ id: '1', score: 3 }]);
    expect(db.query.moodLogs.findMany).toHaveBeenCalled();
  });

  it('should create a mood log', async () => {
    vi.mocked((db as any).returning).mockResolvedValueOnce([{ id: '2', score: 5 }]);
    const result = await createMoodLog('user-1', { score: 5, tags: ['happy'] });
    expect(result).toEqual({ id: '2', score: 5 });
    expect(db.insert).toHaveBeenCalled();
  });

  it('should update a mood log', async () => {
    vi.mocked((db as any).returning).mockResolvedValueOnce([{ id: '1', score: 4 }]);
    const result = await updateMoodLog('1', 'user-1', { score: 4, tags: [] });
    expect(result).toEqual({ id: '1', score: 4 });
    expect(db.update).toHaveBeenCalled();
  });

  it('should delete a mood log', async () => {
    vi.mocked((db as any).returning).mockResolvedValueOnce([{ id: '1' }]);
    const result = await deleteMoodLog('1', 'user-1');
    expect(result).toEqual({ id: '1' });
    expect(db.delete).toHaveBeenCalled();
  });
});
