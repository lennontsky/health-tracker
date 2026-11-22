import { describe, expect, it } from 'vitest';
import {
  batchLedSchema,
  createPlantLogSchema,
  createPlantSchema,
  updatePlantLogSchema,
  updatePlantSchema,
} from './plants.schema.js';

describe('Plants Schemas', () => {
  describe('createPlantSchema', () => {
    it('validates a standard indoor plant with defaults', () => {
      const parsed = createPlantSchema.safeParse({
        name: 'Manjericão Genovês',
        species: 'Ocimum basilicum',
      });

      expect(parsed.success).toBe(true);
      if (parsed.success) {
        expect(parsed.data.environment).toBe('indoor');
        expect(parsed.data.phase).toBe('germination');
        expect(parsed.data.photoperiod).toBe('18/6');
      }
    });

    it('requires customPhotoperiod when photoperiod is custom', () => {
      const invalid = createPlantSchema.safeParse({
        name: 'Alecrim',
        photoperiod: 'custom',
      });
      expect(invalid.success).toBe(false);

      const valid = createPlantSchema.safeParse({
        name: 'Alecrim',
        photoperiod: 'custom',
        customPhotoperiod: '16/8',
        ledOnTime: '07:00',
        ledOffTime: '23:00',
      });
      expect(valid.success).toBe(true);
    });

    it('rejects invalid HH:mm format in ledOnTime / ledOffTime', () => {
      const invalid = createPlantSchema.safeParse({
        name: 'Hortelã',
        ledOnTime: '25:00',
      });
      expect(invalid.success).toBe(false);
    });
  });

  describe('updatePlantSchema', () => {
    it('rejects empty update payload', () => {
      const result = updatePlantSchema.safeParse({});
      expect(result.success).toBe(false);
    });

    it('validates partial phase and notes update without injecting defaults', () => {
      const result = updatePlantSchema.safeParse({
        phase: 'vegetative',
        notes: 'Responde bem à poda apical no 4º nó.',
      });
      expect(result.success).toBe(true);
      if (result.success) {
        expect(result.data).toEqual({
          phase: 'vegetative',
          notes: 'Responde bem à poda apical no 4º nó.',
        });
      }

      const nameOnly = updatePlantSchema.safeParse({ name: 'Manjericão Roxo' });
      expect(nameOnly.success).toBe(true);
      if (nameOnly.success) {
        expect(nameOnly.data.phase).toBeUndefined();
        expect(nameOnly.data.environment).toBeUndefined();
        expect(nameOnly.data.photoperiod).toBeUndefined();
      }
    });
  });

  describe('createPlantLogSchema & updatePlantLogSchema', () => {
    it('validates watering, nutrient, and photo_update logs', () => {
      expect(
        createPlantLogSchema.safeParse({
          eventType: 'watering',
          waterVolumeMl: 500,
          notes: 'pH 6.2',
        }).success,
      ).toBe(true);

      expect(
        createPlantLogSchema.safeParse({
          eventType: 'nutrient',
          nutrientName: 'NPK 10-10-10',
          nutrientDosage: '2ml/L',
        }).success,
      ).toBe(true);

      const photoLog = createPlantLogSchema.safeParse({
        eventType: 'photo_update',
        heightCm: 24.5,
        photoUrl: '/uploads/plants/abc.jpg',
        setAsCoverPhoto: true,
      });
      expect(photoLog.success).toBe(true);
    });

    it('rejects negative waterVolumeMl or heightCm', () => {
      expect(
        createPlantLogSchema.safeParse({
          eventType: 'watering',
          waterVolumeMl: -10,
        }).success,
      ).toBe(false);

      expect(
        createPlantLogSchema.safeParse({
          eventType: 'photo_update',
          heightCm: -1,
        }).success,
      ).toBe(false);
    });

    it('rejects empty updatePlantLogSchema', () => {
      expect(updatePlantLogSchema.safeParse({}).success).toBe(false);
    });
  });

  describe('batchLedSchema', () => {
    it('validates led_on and led_off actions', () => {
      expect(batchLedSchema.safeParse({ action: 'led_on' }).success).toBe(true);
      expect(
        batchLedSchema.safeParse({
          action: 'led_off',
          plantIds: ['00000000-0000-4000-a000-000000000001'],
        }).success,
      ).toBe(true);
      expect(batchLedSchema.safeParse({ action: 'watering' }).success).toBe(false);
    });
  });
});
