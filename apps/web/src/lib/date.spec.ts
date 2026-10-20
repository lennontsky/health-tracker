import { describe, it, expect } from 'vitest';
import {
  formatDurationBetween,
  isDayInInterval,
  isMultiDayInterval,
  getEventDayPosition,
  layoutWeekEvents,
  isPlannedTime,
} from './date';
import type { CalendarFeedItem } from '@health-tracker/shared';

describe('date utils - isPlannedTime', () => {
  it('deve retornar true para timestamps no futuro', () => {
    const futureTime = new Date(Date.now() + 60 * 60 * 1000).toISOString();
    expect(isPlannedTime(futureTime)).toBe(true);
  });

  it('deve retornar false para timestamps no passado', () => {
    const pastTime = new Date(Date.now() - 60 * 60 * 1000).toISOString();
    expect(isPlannedTime(pastTime)).toBe(false);
  });

  it('deve retornar false para valores invalidos', () => {
    expect(isPlannedTime('invalid-date')).toBe(false);
  });
});

describe('date utils - multi-day helpers', () => {
  describe('isDayInInterval', () => {
    it('deve retornar true para evento que ocorre no mesmo dia', () => {
      const day = new Date(2026, 9, 5); // 05/10/2026
      const start = '2026-10-05T10:00:00.000Z';
      const end = '2026-10-05T12:00:00.000Z';

      expect(isDayInInterval(day, start, end)).toBe(true);
    });

    it('deve retornar false para dia fora do intervalo', () => {
      const dayBefore = new Date(2026, 9, 4); // 04/10/2026
      const dayAfter = new Date(2026, 9, 10); // 10/10/2026
      const start = '2026-10-05T10:00:00.000Z';
      const end = '2026-10-09T18:00:00.000Z';

      expect(isDayInInterval(dayBefore, start, end)).toBe(false);
      expect(isDayInInterval(dayAfter, start, end)).toBe(false);
    });

    it('deve retornar true para todos os dias dentro de um evento de múltiplos dias', () => {
      const start = '2026-10-05T10:00:00.000Z';
      const end = '2026-10-09T18:00:00.000Z';

      // 05/10 a 09/10
      for (let dayNum = 5; dayNum <= 9; dayNum++) {
        const day = new Date(2026, 9, dayNum);
        expect(isDayInInterval(day, start, end)).toBe(true);
      }
    });

    it('não deve considerar o dia seguinte caso o evento termine exatamente à meia-noite (00:00:00)', () => {
      // Evento no horário local das 20:00 do dia 05 até 00:00 do dia 06
      const day5 = new Date(2026, 9, 5);
      const day6 = new Date(2026, 9, 6);

      const start = new Date(2026, 9, 5, 20, 0, 0).toISOString();
      const end = new Date(2026, 9, 6, 0, 0, 0).toISOString();

      expect(isDayInInterval(day5, start, end)).toBe(true);
      expect(isDayInInterval(day6, start, end)).toBe(false);
    });
  });

  describe('isMultiDayInterval', () => {
    it('deve retornar false para eventos dentro do mesmo dia', () => {
      const start = new Date(2026, 9, 5, 9, 0, 0).toISOString();
      const end = new Date(2026, 9, 5, 17, 0, 0).toISOString();

      expect(isMultiDayInterval(start, end)).toBe(false);
    });

    it('deve retornar false se endISO for omitido ou igual a start', () => {
      const start = new Date(2026, 9, 5, 9, 0, 0).toISOString();
      expect(isMultiDayInterval(start)).toBe(false);
      expect(isMultiDayInterval(start, start)).toBe(false);
    });

    it('deve retornar true para eventos que abrangem mais de 24h ou dias diferentes', () => {
      const start = new Date(2026, 9, 5, 10, 0, 0).toISOString();
      const end = new Date(2026, 9, 9, 18, 0, 0).toISOString();

      expect(isMultiDayInterval(start, end)).toBe(true);
    });

    it('deve retornar false se terminar exatamente às 00:00 do dia seguinte com duração < 24h', () => {
      const start = new Date(2026, 9, 5, 20, 0, 0).toISOString();
      const end = new Date(2026, 9, 6, 0, 0, 0).toISOString();

      expect(isMultiDayInterval(start, end)).toBe(false);
    });
  });

  describe('getEventDayPosition', () => {
    it('deve retornar "single" para evento de dia único', () => {
      const day = new Date(2026, 9, 5);
      const start = new Date(2026, 9, 5, 10, 0, 0).toISOString();
      const end = new Date(2026, 9, 5, 12, 0, 0).toISOString();

      expect(getEventDayPosition(day, start, end)).toBe('single');
    });

    it('deve retornar "start", "middle" e "end" adequadamente para evento de múltiplos dias', () => {
      const start = new Date(2026, 9, 5, 10, 0, 0).toISOString();
      const end = new Date(2026, 9, 9, 18, 0, 0).toISOString();

      const day5 = new Date(2026, 9, 5);
      const day6 = new Date(2026, 9, 6);
      const day7 = new Date(2026, 9, 7);
      const day8 = new Date(2026, 9, 8);
      const day9 = new Date(2026, 9, 9);

      expect(getEventDayPosition(day5, start, end)).toBe('start');
      expect(getEventDayPosition(day6, start, end)).toBe('middle');
      expect(getEventDayPosition(day7, start, end)).toBe('middle');
      expect(getEventDayPosition(day8, start, end)).toBe('middle');
      expect(getEventDayPosition(day9, start, end)).toBe('end');
    });

    it('deve retornar "single" para dias fora do intervalo', () => {
      const start = new Date(2026, 9, 5, 10, 0, 0).toISOString();
      const end = new Date(2026, 9, 9, 18, 0, 0).toISOString();
      const dayOut = new Date(2026, 9, 12);

      expect(getEventDayPosition(dayOut, start, end)).toBe('single');
    });
  });

  describe('layoutWeekEvents', () => {
    // Semana de 04/10/2026 (Dom) a 10/10/2026 (Sáb)
    const weekDays = [
      new Date(2026, 9, 4),  // Dom (0)
      new Date(2026, 9, 5),  // Seg (1)
      new Date(2026, 9, 6),  // Ter (2)
      new Date(2026, 9, 7),  // Qua (3)
      new Date(2026, 9, 8),  // Qui (4)
      new Date(2026, 9, 9),  // Sex (5)
      new Date(2026, 9, 10), // Sáb (6)
    ];

    it('deve posicionar evento multi-dia de segunda a sexta como um único bloco contínuo', () => {
      const mockEvent: CalendarFeedItem = {
        id: 'evt-1',
        type: 'event',
        title: 'Viagem de Férias',
        startTime: '2026-10-05T08:00:00.000Z',
        endTime: '2026-10-09T18:00:00.000Z',
        isAllDay: false,
      };

      const result = layoutWeekEvents(weekDays, [mockEvent]);

      expect(result.placedEvents).toHaveLength(1);
      const placed = result.placedEvents[0];
      expect(placed.startIndex).toBe(1); // Seg
      expect(placed.endIndex).toBe(5);   // Sex
      expect(placed.isActualStart).toBe(true);
      expect(placed.isActualEnd).toBe(true);
      expect(placed.track).toBe(0);
    });

    it('deve marcar isActualEnd como false se o evento continuar para a próxima semana após sábado', () => {
      const eventAcrossWeeks: CalendarFeedItem = {
        id: 'evt-across',
        type: 'event',
        title: 'Curso Longo',
        startTime: '2026-10-05T08:00:00.000Z',
        endTime: '2026-10-14T18:00:00.000Z', // Continua na semana seguinte
        isAllDay: false,
      };

      const resultWeek1 = layoutWeekEvents(weekDays, [eventAcrossWeeks]);
      const placedWeek1 = resultWeek1.placedEvents[0];

      expect(placedWeek1.startIndex).toBe(1); // Seg
      expect(placedWeek1.endIndex).toBe(6);   // Sáb
      expect(placedWeek1.isActualStart).toBe(true);
      expect(placedWeek1.isActualEnd).toBe(false); // Continua para próxima semana!

      // Semana 2: 11/10 a 17/10
      const week2Days = [
        new Date(2026, 9, 11), // Dom (0)
        new Date(2026, 9, 12), // Seg (1)
        new Date(2026, 9, 13), // Ter (2)
        new Date(2026, 9, 14), // Qua (3)
        new Date(2026, 9, 15), // Qui (4)
        new Date(2026, 9, 16), // Sex (5)
        new Date(2026, 9, 17), // Sáb (6)
      ];

      const resultWeek2 = layoutWeekEvents(week2Days, [eventAcrossWeeks]);
      const placedWeek2 = resultWeek2.placedEvents[0];

      expect(placedWeek2.startIndex).toBe(0); // Dom
      expect(placedWeek2.endIndex).toBe(3);   // Qua
      expect(placedWeek2.isActualStart).toBe(false); // Já começou antes!
      expect(placedWeek2.isActualEnd).toBe(true);   // Termina nessa semana!
    });
  });

  describe('formatDurationBetween', () => {
    it('deve formatar durações menores que 1 hora como minutos', () => {
      const start = '2026-10-10T10:00:00.000Z';
      const end = '2026-10-10T10:15:00.000Z';
      expect(formatDurationBetween(start, end)).toBe('15min');
    });

    it('deve formatar durações exatas em horas', () => {
      const start = '2026-10-10T10:00:00.000Z';
      const end = '2026-10-10T12:00:00.000Z';
      expect(formatDurationBetween(start, end)).toBe('2h');
    });

    it('deve formatar horas e minutos para durações < 24h', () => {
      const start = '2026-10-10T10:00:00.000Z';
      const end = '2026-10-10T11:30:00.000Z';
      expect(formatDurationBetween(start, end)).toBe('1h 30min');
    });

    it('deve formatar dias exatos no padrão compacto (1d, 2d)', () => {
      const start = '2026-10-10T10:00:00.000Z';
      const end1d = '2026-10-11T10:00:00.000Z';
      const end2d = '2026-10-12T10:00:00.000Z';
      expect(formatDurationBetween(start, end1d)).toBe('1d');
      expect(formatDurationBetween(start, end2d)).toBe('2d');
    });

    it('deve decompor durações >= 24h com dias e horas (ex: 25h -> 1d 1h)', () => {
      const start = '2026-10-10T11:43:00.000Z';
      const end = '2026-10-11T12:43:00.000Z'; // 25 horas
      expect(formatDurationBetween(start, end)).toBe('1d 1h');
    });

    it('deve decompor durações >= 24h com dias e minutos (ex: 1d 15min)', () => {
      const start = '2026-10-10T10:00:00.000Z';
      const end = '2026-10-11T10:15:00.000Z';
      expect(formatDurationBetween(start, end)).toBe('1d 15min');
    });

    it('deve decompor durações completas com dias, horas e minutos (ex: 1d 2h 30min)', () => {
      const start = '2026-10-10T10:00:00.000Z';
      const end = '2026-10-11T12:30:00.000Z';
      expect(formatDurationBetween(start, end)).toBe('1d 2h 30min');
    });

    it('deve retornar 0min para intervalos zerados ou negativos', () => {
      const start = '2026-10-10T10:00:00.000Z';
      expect(formatDurationBetween(start, start)).toBe('0min');
      expect(formatDurationBetween(start, '2026-10-10T09:00:00.000Z')).toBe('0min');
    });
  });
});

