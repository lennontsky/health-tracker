import { describe, it, expect } from 'vitest';
import {
  moodLogSchema,
  medicationSchema,
  appointmentSchema,
  calculateAppointmentEndTime,
  biometricLogSchema,
  createRecipeSchema,
  eventSchema,
  tagSchema,
  createListSchema,
} from '../index.js';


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

  describe('biometricLogSchema', () => {
    it('should validate biometric log with weight, height, loggedAt and subjectId', () => {
      const data = {
        subjectId: '00000000-0000-4000-a000-000000000001',
        weight: 68.5,
        height: 165,
        loggedAt: '2026-10-17T10:00:00.000Z',
        notes: 'Avaliação matinal',
      };
      const result = biometricLogSchema.safeParse(data);
      expect(result.success).toBe(true);
    });

    it('should validate biometric log with only weight', () => {
      const data = {
        weight: 70.2,
      };
      const result = biometricLogSchema.safeParse(data);
      expect(result.success).toBe(true);
    });

    it('should reject when neither weight nor height is provided', () => {
      const data = {
        subjectId: '00000000-0000-4000-a000-000000000001',
        notes: 'Sem peso ou altura',
      };
      const result = biometricLogSchema.safeParse(data);
      expect(result.success).toBe(false);
    });

    it('should reject non-positive weight or height', () => {
      expect(biometricLogSchema.safeParse({ weight: 0 }).success).toBe(false);
      expect(biometricLogSchema.safeParse({ height: -10 }).success).toBe(false);
    });
  });

  describe('Recipe Schemas', () => {
    it('should validate valid createRecipeSchema', () => {
      const data = {
        name: 'Panqueca de Banana',
        description: 'Receita rápida',
        instructions: 'Misture tudo e asse',
        servings: 2,
        ingredients: [
          { name: 'Banana', amount: 2, unit: 'unit' },
          { name: 'Aveia', amount: 60, unit: 'g' },
        ],
      };
      const result = createRecipeSchema.safeParse(data);
      expect(result.success).toBe(true);
    });

    it('should reject recipe without ingredients', () => {
      const data = {
        name: 'Receita vazia',
        servings: 1,
        ingredients: [],
      };
      const result = createRecipeSchema.safeParse(data);
      expect(result.success).toBe(false);
    });

    it('should reject recipe with invalid unit or negative amount', () => {
      const data = {
        name: 'Receita inválida',
        servings: 1,
        ingredients: [
          { name: 'Farinha', amount: -50, unit: 'g' },
        ],
      };
      expect(createRecipeSchema.safeParse(data).success).toBe(false);

      const invalidUnitData = {
        name: 'Receita inválida',
        servings: 1,
        ingredients: [
          { name: 'Farinha', amount: 50, unit: 'quilos_inventados' },
        ],
      };
      expect(createRecipeSchema.safeParse(invalidUnitData).success).toBe(false);
    });
  });

  describe('eventSchema & emoji field', () => {
    it('should validate an event with valid emoji preset or text', () => {
      const data = {
        title: 'Tomar remédio',
        startTime: '2026-10-19T20:00:00.000Z',
        endTime: '2026-10-19T20:30:00.000Z',
        emoji: '💊',
      };
      const parsed = eventSchema.parse(data);
      expect(parsed.emoji).toBe('💊');
    });

    it('should accept null or undefined emoji', () => {
      const dataWithNull = {
        title: 'Sem emoji',
        startTime: '2026-10-19T20:00:00.000Z',
        endTime: '2026-10-19T20:30:00.000Z',
        emoji: null,
      };
      expect(eventSchema.parse(dataWithNull).emoji).toBeNull();

      const dataWithoutEmoji = {
        title: 'Sem campo emoji',
        startTime: '2026-10-19T20:00:00.000Z',
        endTime: '2026-10-19T20:30:00.000Z',
      };
      expect(eventSchema.parse(dataWithoutEmoji).emoji).toBeUndefined();
    });

    it('should reject emoji longer than 32 characters', () => {
      const invalidData = {
        title: 'Emoji longo',
        startTime: '2026-10-19T20:00:00.000Z',
        endTime: '2026-10-19T20:30:00.000Z',
        emoji: 'a'.repeat(33),
      };
      expect(eventSchema.safeParse(invalidData).success).toBe(false);
    });
  });

  describe('tagSchema & emoji field', () => {
    it('should validate a tag with valid emoji', () => {
      const data = {
        name: 'Saúde',
        color: '#10b981',
        emoji: '🩺',
      };
      const parsed = tagSchema.parse(data);
      expect(parsed.emoji).toBe('🩺');
    });

    it('should accept null or undefined emoji in tag', () => {
      const data = {
        name: 'Geral',
        color: '#6366f1',
      };
      expect(tagSchema.parse(data).emoji).toBeUndefined();
    });
  });

  describe('List Schemas', () => {
    it('should validate createListSchema with optional eventId and category', () => {
      const validEventId = '00000000-0000-4000-a000-000000000001';
      const result = createListSchema.safeParse({
        title: 'Checklist da Viagem',
        category: 'Viagem',
        eventId: validEventId,
      });
      expect(result.success).toBe(true);
      if (result.success) {
        expect(result.data.eventId).toBe(validEventId);
        expect(result.data.category).toBe('Viagem');
        expect(result.data.visibility).toBe('personal');
      }
    });

    it('should accept null or undefined category in createListSchema', () => {
      const result = createListSchema.safeParse({
        title: 'Checklist Sem Categoria',
        category: null,
      });
      expect(result.success).toBe(true);
      if (result.success) {
        expect(result.data.category).toBeNull();
      }
    });

    it('should reject category exceeding 50 characters', () => {
      const result = createListSchema.safeParse({
        title: 'Checklist Categoria Longa',
        category: 'A'.repeat(51),
      });
      expect(result.success).toBe(false);
    });

    it('should reject invalid UUID for eventId', () => {
      const result = createListSchema.safeParse({
        title: 'Checklist Inválida',
        eventId: 'not-a-uuid',
      });
      expect(result.success).toBe(false);
    });
  });

  describe('appointmentSchema & recurrence', () => {
    it('should validate appointment with recurrence rule', () => {
      const validWithRecurrence = {
        specialty: 'Psicoterapia',
        professionalName: 'Dra. Ana',
        appointmentAt: '2026-11-01T10:00:00Z',
        endTime: '2026-11-01T11:00:00Z',
        isRecurring: true,
        recurrence: {
          frequency: 'weekly',
          interval: 1,
          daysOfWeek: [1],
          endType: 'never',
        },
      };
      const parsed = appointmentSchema.safeParse(validWithRecurrence);
      expect(parsed.success).toBe(true);
      if (parsed.success) {
        expect(parsed.data.visibility).toBe('personal');
      }
    });

    it('should accept visibility public or personal and reject invalid values', () => {
      const base = {
        specialty: 'Cardiologia',
        professionalName: 'Dr. João',
        appointmentAt: '2026-11-01T10:00:00Z',
      };

      const pub = appointmentSchema.safeParse({ ...base, visibility: 'public' });
      expect(pub.success).toBe(true);
      if (pub.success) expect(pub.data.visibility).toBe('public');

      const priv = appointmentSchema.safeParse({ ...base, visibility: 'personal' });
      expect(priv.success).toBe(true);
      if (priv.success) expect(priv.data.visibility).toBe('personal');

      const invalid = appointmentSchema.safeParse({ ...base, visibility: 'secret' });
      expect(invalid.success).toBe(false);
    });
  });
});
