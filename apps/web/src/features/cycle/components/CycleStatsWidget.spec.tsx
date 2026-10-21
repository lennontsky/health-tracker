// @vitest-environment jsdom
import { render, screen, cleanup, fireEvent } from '@testing-library/react';
import { describe, it, expect, afterEach, vi } from 'vitest';
import { CycleStatsWidget } from './CycleStatsWidget';
import type { CyclePrediction } from '@health-tracker/shared';

describe('CycleStatsWidget', () => {
  afterEach(() => {
    cleanup();
    vi.restoreAllMocks();
  });

  const mockPrediction: CyclePrediction = {
    hasEnoughData: true,
    totalCyclesRecorded: 3,
    averageCycleLength: 28,
    averagePeriodLength: 5,
    lastPeriodStartDate: '2026-10-01',
    lastPeriodEndDate: '2026-10-05',
    nextPeriodStartDate: '2026-10-29',
    nextPeriodEndDate: '2026-11-02',
    fertileWindowStartDate: '2026-10-11',
    fertileWindowEndDate: '2026-10-16',
    ovulationDate: '2026-10-15',
    currentPhase: 'luteal',
    daysUntilNextPeriod: 9,
    currentDayOfCycle: 20,
  };

  it('renders phase badge and prediction metrics correctly', () => {
    const onOpen = vi.fn();
    render(<CycleStatsWidget prediction={mockPrediction} onOpenLogModal={onOpen} />);

    expect(screen.getByText('Fase Lútea')).toBeDefined();
    expect(screen.getByText('Dia 20 do ciclo')).toBeDefined();
    expect(screen.getByText('Em 9 dias')).toBeDefined();
    expect(screen.getByText('28 dias')).toBeDefined();
    expect(screen.getByText('5 dias')).toBeDefined();
  });

  it('calls onOpenLogModal when clicking "+ Registrar Hoje"', () => {
    const onOpen = vi.fn();
    render(<CycleStatsWidget prediction={mockPrediction} onOpenLogModal={onOpen} />);

    const button = screen.getByText('Registrar Hoje');
    fireEvent.click(button);

    expect(onOpen).toHaveBeenCalledTimes(1);
  });

  it('renders informative message when not enough data is recorded', () => {
    const onOpen = vi.fn();
    const emptyPrediction: CyclePrediction = {
      hasEnoughData: false,
      totalCyclesRecorded: 0,
      averageCycleLength: null,
      averagePeriodLength: null,
      lastPeriodStartDate: null,
      lastPeriodEndDate: null,
      nextPeriodStartDate: null,
      nextPeriodEndDate: null,
      fertileWindowStartDate: null,
      fertileWindowEndDate: null,
      ovulationDate: null,
      currentPhase: 'unknown',
      daysUntilNextPeriod: null,
      currentDayOfCycle: null,
    };

    render(<CycleStatsWidget prediction={emptyPrediction} onOpenLogModal={onOpen} />);

    expect(screen.getByText('Ciclo em Andamento')).toBeDefined();
    expect(screen.getByText('Em cálculo')).toBeDefined();
  });
});
