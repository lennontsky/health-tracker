import { describe, expect, it } from 'vitest';
import { calculateStreaks } from './habits.service.js';

describe('Habits Service - Streak Calculation', () => {
  it('returns 0 for both current and best streak when no logs exist', () => {
    const result = calculateStreaks([], '2026-10-20');
    expect(result.currentStreak).toBe(0);
    expect(result.bestStreak).toBe(0);
  });

  it('calculates current streak of 1 when completed today only', () => {
    const result = calculateStreaks(['2026-10-20'], '2026-10-20');
    expect(result.currentStreak).toBe(1);
    expect(result.bestStreak).toBe(1);
  });

  it('keeps current streak alive when completed yesterday but not yet today', () => {
    const result = calculateStreaks(['2026-10-18', '2026-10-19'], '2026-10-20');
    expect(result.currentStreak).toBe(2);
    expect(result.bestStreak).toBe(2);
  });

  it('calculates unbroken consecutive streak of 5 days', () => {
    const dates = [
      '2026-10-16',
      '2026-10-17',
      '2026-10-18',
      '2026-10-19',
      '2026-10-20',
    ];
    const result = calculateStreaks(dates, '2026-10-20');
    expect(result.currentStreak).toBe(5);
    expect(result.bestStreak).toBe(5);
  });

  it('identifies best streak higher than current streak when past streak was broken', () => {
    const dates = [
      // Past 4-day streak
      '2026-10-01',
      '2026-10-02',
      '2026-10-03',
      '2026-10-04',
      // Gap
      '2026-10-19',
      '2026-10-20',
    ];
    const result = calculateStreaks(dates, '2026-10-20');
    expect(result.currentStreak).toBe(2);
    expect(result.bestStreak).toBe(4);
  });

  it('returns current streak of 0 when last completed was 2 or more days ago', () => {
    const dates = ['2026-10-10', '2026-10-11', '2026-10-12'];
    const result = calculateStreaks(dates, '2026-10-20');
    expect(result.currentStreak).toBe(0);
    expect(result.bestStreak).toBe(3);
  });
});
