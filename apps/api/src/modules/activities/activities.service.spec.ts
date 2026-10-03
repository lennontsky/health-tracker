import { describe, it, expect, vi, beforeEach } from 'vitest';
import { listActivities, createActivity, deleteActivity } from './activities.service.js';
import { db } from '../../db/client.js';
import { activities } from '../../db/schema.js';

// Mock the db client
vi.mock('../../db/client.js', () => {
  return {
    db: {
      select: vi.fn().mockReturnThis(),
      from: vi.fn().mockReturnThis(),
      where: vi.fn().mockReturnThis(),
      orderBy: vi.fn().mockResolvedValue([{ id: '1', title: 'Running' }]),
      
      insert: vi.fn().mockReturnThis(),
      values: vi.fn().mockReturnThis(),
      returning: vi.fn().mockResolvedValue([{ id: '2', title: 'Walking' }]),
      
      delete: vi.fn().mockReturnThis(),
    }
  };
});

describe('Activities Service', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('should list activities for a user', async () => {
    const result = await listActivities('user-123');
    expect(result).toEqual([{ id: '1', title: 'Running' }]);
    expect(db.select).toHaveBeenCalled();
  });

  it('should create an activity', async () => {
    const data = {
      title: 'Walking',
      category: 'exercise' as const,
      impact: 'positive' as const,
    };
    
    const result = await createActivity('user-123', data);
    expect(result).toEqual({ id: '2', title: 'Walking' });
    expect(db.insert).toHaveBeenCalled();
  });

  it('should delete an activity', async () => {
    vi.mocked(db.delete).mockReturnThis();
    vi.mocked((db as any).where).mockReturnThis();
    // For delete, returning is called on the chain
    vi.mocked((db as any).returning).mockResolvedValueOnce([{ id: 'act-123' }]);

    const result = await deleteActivity('user-123', 'act-123');
    expect(result).toEqual({ id: 'act-123' });
    expect(db.delete).toHaveBeenCalled();
  });
});
