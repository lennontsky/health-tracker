import { describe, it, expect } from 'vitest';
import {
  convertCookingUnit,
  INGREDIENT_PRESETS,
  VOLUME_IN_ML,
} from './cooking-conversions.js';

describe('cooking-conversions utility', () => {
  describe('Volume to volume conversions', () => {
    it('converts cups to ml accurately', () => {
      const res = convertCookingUnit({
        amount: 1,
        fromUnit: 'cup',
        toUnit: 'ml',
      });
      expect(res.convertedAmount).toBe(240);
    });

    it('converts half cup to ml', () => {
      const res = convertCookingUnit({
        amount: 0.5,
        fromUnit: 'cup',
        toUnit: 'ml',
      });
      expect(res.convertedAmount).toBe(120);
    });

    it('converts tablespoons to ml', () => {
      const res = convertCookingUnit({
        amount: 2,
        fromUnit: 'tbsp',
        toUnit: 'ml',
      });
      expect(res.convertedAmount).toBe(30);
    });

    it('converts teaspoons to ml', () => {
      const res = convertCookingUnit({
        amount: 3,
        fromUnit: 'tsp',
        toUnit: 'ml',
      });
      expect(res.convertedAmount).toBe(15);
    });

    it('converts tablespoons to cups', () => {
      // 16 colheres de sopa = 1 xícara (16 * 15 = 240)
      const res = convertCookingUnit({
        amount: 16,
        fromUnit: 'tbsp',
        toUnit: 'cup',
      });
      expect(res.convertedAmount).toBe(1);
    });

    it('converts ml to cups', () => {
      const res = convertCookingUnit({
        amount: 480,
        fromUnit: 'ml',
        toUnit: 'cup',
      });
      expect(res.convertedAmount).toBe(2);
    });
  });

  describe('Volume to grams (mass) conversions with presets', () => {
    it('converts 1 cup of wheat flour to ~120g', () => {
      const res = convertCookingUnit({
        amount: 1,
        fromUnit: 'cup',
        toUnit: 'g',
        ingredientPresetId: 'flour_wheat',
      });
      expect(res.convertedAmount).toBe(120);
    });

    it('converts 1 tbsp of wheat flour to ~7.5g', () => {
      const res = convertCookingUnit({
        amount: 1,
        fromUnit: 'tbsp',
        toUnit: 'g',
        ingredientPresetId: 'flour_wheat',
      });
      expect(res.convertedAmount).toBe(7.5);
    });

    it('converts 1 cup of white sugar to ~200g', () => {
      const res = convertCookingUnit({
        amount: 1,
        fromUnit: 'cup',
        toUnit: 'g',
        ingredientPresetId: 'sugar_white',
      });
      expect(res.convertedAmount).toBe(200);
    });

    it('converts 1 cup of rolled oats to ~90g', () => {
      const res = convertCookingUnit({
        amount: 1,
        fromUnit: 'cup',
        toUnit: 'g',
        ingredientPresetId: 'oats_rolled',
      });
      expect(res.convertedAmount).toBe(90);
    });

    it('converts 1 cup of water/milk to 240g (1g/ml)', () => {
      const res = convertCookingUnit({
        amount: 1,
        fromUnit: 'cup',
        toUnit: 'g',
        ingredientPresetId: 'liquid_water',
      });
      expect(res.convertedAmount).toBe(240);
    });
  });

  describe('Grams (mass) to volume conversions with presets', () => {
    it('converts 120g of wheat flour to 1 cup', () => {
      const res = convertCookingUnit({
        amount: 120,
        fromUnit: 'g',
        toUnit: 'cup',
        ingredientPresetId: 'flour_wheat',
      });
      expect(res.convertedAmount).toBe(1);
    });

    it('converts 200g of white sugar to 1 cup', () => {
      const res = convertCookingUnit({
        amount: 200,
        fromUnit: 'g',
        toUnit: 'cup',
        ingredientPresetId: 'sugar_white',
      });
      expect(res.convertedAmount).toBe(1);
    });

    it('converts 90g of rolled oats to 1 cup', () => {
      const res = convertCookingUnit({
        amount: 90,
        fromUnit: 'g',
        toUnit: 'cup',
        ingredientPresetId: 'oats_rolled',
      });
      expect(res.convertedAmount).toBe(1);
    });
  });

  describe('Edge cases and fallbacks', () => {
    it('handles negative or invalid amounts gracefully', () => {
      const res = convertCookingUnit({
        amount: -5,
        fromUnit: 'cup',
        toUnit: 'ml',
      });
      expect(res.convertedAmount).toBe(0);
      expect(res.formulaDescription).toBe('Quantidade inválida');
    });

    it('falls back to 1.0 ratio when preset is not specified for grams', () => {
      const res = convertCookingUnit({
        amount: 100,
        fromUnit: 'ml',
        toUnit: 'g',
      });
      expect(res.convertedAmount).toBe(100);
    });

    it('returns same amount when fromUnit and toUnit are identical', () => {
      const res = convertCookingUnit({
        amount: 50,
        fromUnit: 'g',
        toUnit: 'g',
      });
      expect(res.convertedAmount).toBe(50);
    });
  });
});
