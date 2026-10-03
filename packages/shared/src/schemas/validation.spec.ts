import { describe, it, expect } from 'vitest';
import { moodLogSchema, medicationSchema } from '../index.js';

describe('Zod Schemas Validation', () => {
  describe('moodLogSchema', () => {
    it('should validate a correct mood log', () => {
      const data = {
        score: 4,
        loggedAt: new Date().toISOString(),
        tags: ['happy', 'relaxed']
      };
      expect(moodLogSchema.parse(data)).toEqual(data);
    });

    it('should reject mood score outside 1-5', () => {
      const data = { score: 6, tags: [] };
      const result = moodLogSchema.safeParse(data);
      expect(result.success).toBe(false);
    });
  });

  describe('medicationSchema', () => {
    it('should validate a correct medication', () => {
      const data = {
        name: 'Aspirin',
        dosage: '500mg',
        frequency: 'daily',
        scheduledTime: '08:00',
      };
      const parsed = medicationSchema.parse(data);
      expect(parsed.name).toBe('Aspirin');
      expect(parsed.dosage).toBe('500mg');
    });

    it('should require a name', () => {
      const data = { dosage: '500mg' };
      const result = medicationSchema.safeParse(data);
      expect(result.success).toBe(false);
    });
  });
});
