// @vitest-environment jsdom
import { render, screen, cleanup, fireEvent } from '@testing-library/react';
import { describe, it, expect, afterEach, vi } from 'vitest';
import { RoutineWeekGrid, DAYS_CONFIG } from './RoutineWeekGrid';
import type { RoutineBlock } from '@health-tracker/shared';

describe('RoutineWeekGrid', () => {
  afterEach(() => {
    cleanup();
  });

  const mockBlocks: RoutineBlock[] = [
    {
      id: 'block-1',
      userId: 'user-1',
      title: 'Jornada de Trabalho',
      area: 'work',
      daysOfWeek: [1, 2, 3, 4, 5],
      startTime: '09:00',
      endTime: '18:00',
      color: '#3B82F6',
      notes: 'Foco comercial',
      createdAt: new Date().toISOString(),
    },
    {
      id: 'block-2',
      userId: 'user-1',
      title: 'Sono Noturno',
      area: 'sleep',
      daysOfWeek: [0, 1, 2, 3, 4, 5, 6],
      startTime: '23:00',
      endTime: '07:00',
      color: '#6366F1',
      notes: null,
      createdAt: new Date().toISOString(),
    },
  ];

  it('renders 7 day columns in header', () => {
    render(
      <RoutineWeekGrid
        blocks={[]}
        onSelectSlot={vi.fn()}
        onSelectBlock={vi.fn()}
      />
    );

    for (const d of DAYS_CONFIG) {
      expect(screen.getByText(d.label)).toBeDefined();
    }
  });

  it('renders normal block and cross-midnight block segments', () => {
    render(
      <RoutineWeekGrid
        blocks={mockBlocks}
        onSelectSlot={vi.fn()}
        onSelectBlock={vi.fn()}
      />
    );

    const workElements = screen.getAllByText('Jornada de Trabalho');
    expect(workElements.length).toBe(5); // Mon to Fri

    const sleepElements = screen.getAllByText('Sono Noturno');
    expect(sleepElements.length).toBeGreaterThanOrEqual(7);
  });

  it('calls onSelectBlock when clicking on a routine block', () => {
    const handleSelectBlock = vi.fn();
    render(
      <RoutineWeekGrid
        blocks={mockBlocks}
        onSelectSlot={vi.fn()}
        onSelectBlock={handleSelectBlock}
      />
    );

    const workElement = screen.getAllByText('Jornada de Trabalho')[0];
    fireEvent.click(workElement);

    expect(handleSelectBlock).toHaveBeenCalledTimes(1);
    expect(handleSelectBlock).toHaveBeenCalledWith(mockBlocks[0]);
  });
});
