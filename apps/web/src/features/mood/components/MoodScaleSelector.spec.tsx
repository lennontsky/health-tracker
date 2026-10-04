import { describe, it, expect, vi, afterEach } from 'vitest';
import { render, screen, fireEvent, cleanup } from '@testing-library/react';
import { MoodScaleSelector } from './MoodScaleSelector';

describe('MoodScaleSelector', () => {
  afterEach(() => {
    cleanup();
  });

  it('renders initial unselected state when value is null', () => {
    const handleChange = vi.fn();
    render(<MoodScaleSelector value={null} onChange={handleChange} />);

    expect(
      screen.getByText(/Selecione ou deslize na régua para indicar seu humor/i),
    ).toBeTruthy();

    // Deve renderizar os 11 botões da régua (-5 a +5)
    for (let i = -5; i <= 5; i++) {
      const formatted = i > 0 ? `+${i}` : `${i}`;
      expect(screen.getByTestId(`mood-tick-${i}`).textContent).toBe(formatted);
    }
  });

  it('renders selected score information when value is provided', () => {
    const handleChange = vi.fn();
    render(<MoodScaleSelector value={2} onChange={handleChange} />);

    expect(screen.getByTestId('mood-score-badge').textContent).toBe('+2');
    expect(screen.getAllByText('Energizada').length).toBeGreaterThanOrEqual(1);
    expect(screen.getByText('Nível +2')).toBeTruthy();
  });

  it('renders negative score with label and description', () => {
    const handleChange = vi.fn();
    render(<MoodScaleSelector value={-3} onChange={handleChange} />);

    expect(screen.getByTestId('mood-score-badge').textContent).toBe('-3');
    expect(screen.getAllByText('Depressão Moderada').length).toBeGreaterThanOrEqual(1);
    expect(screen.getByText('Nível -3')).toBeTruthy();
  });

  it('calls onChange with correct score when a tick button is clicked', () => {
    const handleChange = vi.fn();
    render(<MoodScaleSelector value={null} onChange={handleChange} />);

    const tickMinus4 = screen.getByTestId('mood-tick--4');
    fireEvent.click(tickMinus4);
    expect(handleChange).toHaveBeenCalledWith(-4);

    const tickPlus3 = screen.getByTestId('mood-tick-3');
    fireEvent.click(tickPlus3);
    expect(handleChange).toHaveBeenCalledWith(3);
  });

  it('calls onChange when range slider is moved', () => {
    const handleChange = vi.fn();
    render(<MoodScaleSelector value={0} onChange={handleChange} />);

    const slider = screen.getByTestId('mood-range-input');
    fireEvent.change(slider, { target: { value: '4' } });

    expect(handleChange).toHaveBeenCalledWith(4);
  });
});
