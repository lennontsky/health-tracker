// @vitest-environment jsdom
import { render, screen, cleanup, fireEvent } from '@testing-library/react';
import { describe, it, expect, vi, afterEach } from 'vitest';
import { RecurrenceSelector } from './RecurrenceSelector';
import type { RecurrenceRule } from '@health-tracker/shared';

describe('RecurrenceSelector', () => {
  afterEach(() => {
    cleanup();
  });

  it('deve renderizar desligado inicialmente quando value for null', () => {
    render(<RecurrenceSelector value={null} onChange={vi.fn()} />);

    const toggle = screen.getByLabelText('Repetir evento') as HTMLInputElement;
    expect(toggle.checked).toBe(false);
    expect(screen.queryByText('Frequência')).toBeNull();
  });

  it('deve chamar onChange com regra padrão ao marcar a caixa de repetição', () => {
    const onChange = vi.fn();
    render(<RecurrenceSelector value={null} onChange={onChange} startDate="2026-10-05T10:00:00.000Z" />);

    const toggle = screen.getByLabelText('Repetir evento');
    fireEvent.click(toggle);

    expect(onChange).toHaveBeenCalledWith(
      expect.objectContaining({
        frequency: 'weekly',
        interval: 1,
        daysOfWeek: [1], // 2026-10-05 é segunda-feira (1)
        endType: 'never',
      })
    );
  });

  it('deve chamar onChange(null) ao desmarcar a caixa de repetição', () => {
    const onChange = vi.fn();
    const mockRule: RecurrenceRule = {
      frequency: 'weekly',
      interval: 1,
      daysOfWeek: [1],
      endType: 'never',
    };

    render(<RecurrenceSelector value={mockRule} onChange={onChange} />);

    const toggle = screen.getByLabelText('Repetir evento');
    fireEvent.click(toggle);

    expect(onChange).toHaveBeenCalledWith(null);
  });

  it('deve permitir alterar a frequência para diária, mensal ou anual', () => {
    const onChange = vi.fn();
    const mockRule: RecurrenceRule = {
      frequency: 'weekly',
      interval: 1,
      daysOfWeek: [1],
      endType: 'never',
    };

    render(<RecurrenceSelector value={mockRule} onChange={onChange} />);

    const select = screen.getByDisplayValue('Semanal');
    fireEvent.change(select, { target: { value: 'daily' } });

    expect(onChange).toHaveBeenCalledWith(
      expect.objectContaining({
        frequency: 'daily',
        daysOfWeek: [],
      })
    );
  });

  it('deve permitir alternar os dias da semana na frequência semanal', () => {
    const onChange = vi.fn();
    const mockRule: RecurrenceRule = {
      frequency: 'weekly',
      interval: 1,
      daysOfWeek: [1], // Seg
      endType: 'never',
    };

    render(<RecurrenceSelector value={mockRule} onChange={onChange} />);

    // Clica em 'Qua' (dia 3)
    const quaButton = screen.getByText('Qua');
    fireEvent.click(quaButton);

    expect(onChange).toHaveBeenCalledWith(
      expect.objectContaining({
        daysOfWeek: [1, 3],
      })
    );
  });

  it('deve exibir aviso de validação quando nenhum dia for selecionado para repetição semanal', () => {
    const mockRule: RecurrenceRule = {
      frequency: 'weekly',
      interval: 1,
      daysOfWeek: [],
      endType: 'never',
    };

    render(<RecurrenceSelector value={mockRule} onChange={vi.fn()} />);

    expect(
      screen.getByText('Selecione pelo menos um dia da semana para repetição semanal.')
    ).toBeTruthy();
  });

  it('deve permitir alterar condição de término para "after" com contagem', () => {
    const onChange = vi.fn();
    const mockRule: RecurrenceRule = {
      frequency: 'daily',
      interval: 1,
      daysOfWeek: [],
      endType: 'never',
    };

    render(<RecurrenceSelector value={mockRule} onChange={onChange} />);

    const radioAfter = screen.getByLabelText('Após');
    fireEvent.click(radioAfter);

    expect(onChange).toHaveBeenCalledWith(
      expect.objectContaining({
        endType: 'after',
        count: 10,
      })
    );
  });

  it('deve exibir erro quando a data limite for anterior à data de início', () => {
    const mockRule: RecurrenceRule = {
      frequency: 'daily',
      interval: 1,
      daysOfWeek: [],
      endType: 'until',
      until: '2026-10-01',
    };

    render(
      <RecurrenceSelector
        value={mockRule}
        onChange={vi.fn()}
        startDate="2026-10-05T00:00:00.000Z"
      />
    );

    expect(
      screen.getByText('A data limite deve ser igual ou posterior à data de início do evento.')
    ).toBeTruthy();
  });
});
