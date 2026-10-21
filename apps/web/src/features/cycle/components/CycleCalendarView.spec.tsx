// @vitest-environment jsdom
import { render, screen, cleanup, fireEvent } from '@testing-library/react';
import { describe, it, expect, afterEach, vi } from 'vitest';
import { CycleCalendarView } from './CycleCalendarView';
import type { CycleLog } from '@health-tracker/shared';

describe('CycleCalendarView', () => {
  afterEach(() => {
    cleanup();
    vi.restoreAllMocks();
  });

  const mockLogs: CycleLog[] = [
    {
      id: 'log-1',
      userId: 'user-1',
      subjectId: null,
      date: '2026-10-10',
      flow: 'medium',
      cramps: 'moderate',
      symptoms: ['colica'],
      mood: 'Normal',
      notes: null,
      createdAt: '',
      updatedAt: '',
    },
  ];

  it('renders month header and week day labels', () => {
    const onSelect = vi.fn();
    render(<CycleCalendarView logs={mockLogs} onSelectDate={onSelect} />);

    expect(screen.getByText('Dom')).toBeDefined();
    expect(screen.getByText('Seg')).toBeDefined();
    expect(screen.getByText('Sáb')).toBeDefined();
    expect(screen.getByText('Legenda:')).toBeDefined();
  });

  it('triggers onSelectDate when clicking on a calendar day', () => {
    const onSelect = vi.fn();
    render(<CycleCalendarView logs={mockLogs} onSelectDate={onSelect} />);

    const day10 = screen.getByText('10');
    fireEvent.click(day10);

    expect(onSelect).toHaveBeenCalled();
  });
});
