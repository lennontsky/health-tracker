import { describe, expect, it } from 'vitest';
import {
  APPOINTMENT_DURATION_PRESETS,
  calculateEndTime,
  calculateLocalEndTime,
  formatAppointmentInterval,
  formatDurationLabel,
} from './duration';

describe('duration utilities for appointments', () => {
  describe('APPOINTMENT_DURATION_PRESETS', () => {
    it('deve conter presets esperados (15, 30, 45, 60, 1440)', () => {
      const values = APPOINTMENT_DURATION_PRESETS.map((p) => p.value);
      expect(values).toEqual([15, 30, 45, 60, 1440]);
    });
  });

  describe('calculateEndTime', () => {
    it('deve adicionar minutos corretamente a partir de um ISO string', () => {
      const start = '2026-10-04T10:00:00.000Z';
      const end = calculateEndTime(start, 30);
      expect(end.toISOString()).toBe('2026-10-04T10:30:00.000Z');
    });

    it('deve adicionar 1 dia (1440 minutos) corretamente', () => {
      const start = '2026-10-04T10:00:00.000Z';
      const end = calculateEndTime(start, 1440);
      expect(end.toISOString()).toBe('2026-10-05T10:00:00.000Z');
    });
  });

  describe('calculateLocalEndTime', () => {
    it('deve calcular o datetime local string para inputs do tipo datetime-local', () => {
      const localInput = '2026-10-04T10:30';
      const result = calculateLocalEndTime(localInput, 60);
      expect(result).toBe('2026-10-04T11:30');
    });

    it('deve retornar string vazia para entrada vazia ou inválida', () => {
      expect(calculateLocalEndTime('', 60)).toBe('');
      expect(calculateLocalEndTime('invalid-date', 60)).toBe('');
    });
  });

  describe('formatDurationLabel', () => {
    it('deve formatar 15min, 30min, 45min corretamente', () => {
      expect(formatDurationLabel(15)).toBe('15min');
      expect(formatDurationLabel(30)).toBe('30min');
      expect(formatDurationLabel(45)).toBe('45min');
    });

    it('deve formatar 60min e múltiplos de hora como horas (1h, 2h)', () => {
      expect(formatDurationLabel(60)).toBe('1h');
      expect(formatDurationLabel(120)).toBe('2h');
    });

    it('deve formatar múltiplos exatos de 1440min em formato compacto (1d, 2d)', () => {
      expect(formatDurationLabel(1440)).toBe('1d');
      expect(formatDurationLabel(2880)).toBe('2d');
    });

    it('deve formatar durações compostas menores que 24h (ex: 90min -> 1h 30min)', () => {
      expect(formatDurationLabel(90)).toBe('1h 30min');
    });

    it('deve decompor durações >= 24h no padrão compacto (1d 1h, 1d 15min, 1d 1h 30min)', () => {
      expect(formatDurationLabel(1500)).toBe('1d 1h');
      expect(formatDurationLabel(1455)).toBe('1d 15min');
      expect(formatDurationLabel(1530)).toBe('1d 1h 30min');
      expect(formatDurationLabel(2940)).toBe('2d 1h');
    });

    it('deve retornar string vazia para valores menores ou iguais a zero', () => {
      expect(formatDurationLabel(0)).toBe('');
      expect(formatDurationLabel(-10)).toBe('');
    });
  });

  describe('formatAppointmentInterval', () => {
    it('deve exibir formato simples quando endTime for nulo ou indefinido', () => {
      const start = '2026-10-04T13:30:00.000Z';
      const formatted = formatAppointmentInterval(start, null);
      expect(formatted).toMatch(/04\/10\/2026/);
    });

    it('deve exibir intervalo e duração para consulta no mesmo dia', () => {
      // 10:30 às 11:30 (1h)
      const start = '2026-10-04T13:30:00.000Z';
      const end = '2026-10-04T14:30:00.000Z';
      const formatted = formatAppointmentInterval(start, end);
      expect(formatted).toMatch(/04\/10\/2026 das \d{2}:\d{2} às \d{2}:\d{2} \(1h\)/);
    });

    it('deve exibir formato de múltiplos dias quando se estender para o dia seguinte', () => {
      const start = '2026-10-04T13:30:00.000Z';
      const end = '2026-10-05T13:30:00.000Z';
      const formatted = formatAppointmentInterval(start, end);
      expect(formatted).toMatch(/04\/10\/2026 às \d{2}:\d{2} até 05\/10\/2026 às \d{2}:\d{2} \(1d\)/);
    });
  });
});

