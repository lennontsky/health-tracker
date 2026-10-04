import { describe, it, expect } from 'vitest';
import { moodLogSchema, medicationSchema, appointmentSchema, calculateAppointmentEndTime } from '../index.js';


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

  describe('appointmentSchema & duration helpers', () => {
    it('should accept valid appointmentAt and endTime (endTime > appointmentAt)', () => {
      const data = {
        specialty: 'Cardiologia',
        professionalName: 'Dr. Silva',
        appointmentAt: '2026-10-03T10:00:00.000Z',
        endTime: '2026-10-03T11:00:00.000Z',
      };
      const result = appointmentSchema.safeParse(data);
      expect(result.success).toBe(true);
    });

    it('should accept appointment without endTime', () => {
      const data = {
        specialty: 'Cardiologia',
        professionalName: 'Dr. Silva',
        appointmentAt: '2026-10-03T10:00:00.000Z',
      };
      const result = appointmentSchema.safeParse(data);
      expect(result.success).toBe(true);
    });

    it('should reject when endTime is prior or equal to appointmentAt', () => {
      const data = {
        specialty: 'Cardiologia',
        professionalName: 'Dr. Silva',
        appointmentAt: '2026-10-03T10:00:00.000Z',
        endTime: '2026-10-03T09:30:00.000Z',
      };
      const result = appointmentSchema.safeParse(data);
      expect(result.success).toBe(false);
    });

    it('should calculate end time with 60min fallback default', () => {
      const start = '2026-10-03T10:00:00.000Z';
      const end = calculateAppointmentEndTime(start, 60);
      expect(end).toBe('2026-10-03T11:00:00.000Z');
    });
  });
});

