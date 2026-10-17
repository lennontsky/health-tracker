// @vitest-environment jsdom
import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { render, screen, fireEvent, cleanup } from '@testing-library/react';
import { RecipeConverterModal } from './RecipeConverterModal';

describe('RecipeConverterModal Component', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  afterEach(() => {
    cleanup();
  });

  it('renders modal when open is true', () => {
    render(<RecipeConverterModal open={true} onClose={vi.fn()} />);

    expect(screen.getByText('Conversor de Medidas Culinárias')).toBeDefined();
    expect(screen.getByLabelText('Quantidade')).toBeDefined();
    expect(screen.getByLabelText('De')).toBeDefined();
    expect(screen.getByLabelText('Para')).toBeDefined();
  });

  it('calculates conversion from cup to grams using wheat flour preset', () => {
    render(<RecipeConverterModal open={true} onClose={vi.fn()} />);

    // Por padrão: 1 xícara de farinha de trigo para gramas -> 120g
    const resultValue = screen.getByTestId('converter-result-value');
    expect(resultValue.textContent).toBe('120');
  });

  it('updates converted amount when changing amount input', () => {
    render(<RecipeConverterModal open={true} onClose={vi.fn()} />);

    const amountInput = screen.getByLabelText('Quantidade');
    fireEvent.change(amountInput, { target: { value: '2' } });

    const resultValue = screen.getByTestId('converter-result-value');
    expect(resultValue.textContent).toBe('240');
  });

  it('inverts units when clicking swap button', () => {
    render(<RecipeConverterModal open={true} onClose={vi.fn()} />);

    const swapBtn = screen.getByTitle('Inverter unidades');
    fireEvent.click(swapBtn);

    const fromSelect = screen.getByLabelText('De') as HTMLSelectElement;
    const toSelect = screen.getByLabelText('Para') as HTMLSelectElement;

    expect(fromSelect.value).toBe('g');
    expect(toSelect.value).toBe('cup');
  });

  it('copies converted value to clipboard when clicking copy button', async () => {
    const writeTextMock = vi.fn().mockResolvedValue(undefined);
    Object.assign(navigator, {
      clipboard: {
        writeText: writeTextMock,
      },
    });

    render(<RecipeConverterModal open={true} onClose={vi.fn()} />);

    const copyBtn = screen.getByText('Copiar Valor');
    fireEvent.click(copyBtn);

    expect(writeTextMock).toHaveBeenCalledWith('120');
  });

  it('calls onApply callback when provided', () => {
    const handleApply = vi.fn();
    const handleClose = vi.fn();

    render(
      <RecipeConverterModal
        open={true}
        onClose={handleClose}
        onApply={handleApply}
      />,
    );

    const applyBtn = screen.getByText('Aplicar na Receita');
    fireEvent.click(applyBtn);

    expect(handleApply).toHaveBeenCalledWith(120, 'g');
    expect(handleClose).toHaveBeenCalled();
  });
});
