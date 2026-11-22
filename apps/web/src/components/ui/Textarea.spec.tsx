// @vitest-environment jsdom
import { createRef } from 'react';
import { render, screen, cleanup, fireEvent } from '@testing-library/react';
import { describe, it, expect, afterEach, vi } from 'vitest';
import { Textarea } from './Textarea';

describe('Textarea', () => {
  afterEach(() => {
    cleanup();
  });

  it('associa label ao textarea e encaminha ref via forwardRef', () => {
    const ref = createRef<HTMLTextAreaElement>();
    const onChange = vi.fn();

    render(
      <Textarea
        ref={ref}
        label="Observações clínicas"
        placeholder="Descreva os sintomas..."
        onChange={onChange}
      />
    );

    const textarea = screen.getByLabelText(
      'Observações clínicas'
    ) as HTMLTextAreaElement;
    expect(textarea).toBeDefined();
    expect(ref.current).toBe(textarea);
    expect(textarea.getAttribute('aria-invalid')).toBe('false');

    fireEvent.change(textarea, { target: { value: 'Dor de cabeça leve' } });
    expect(onChange).toHaveBeenCalledTimes(1);
  });

  it('exibe mensagem de erro e aplica estado aria-invalid e borda de erro', () => {
    render(
      <Textarea
        id="notes"
        label="Notas"
        error="O campo de notas é obrigatório"
      />
    );

    const textarea = screen.getByLabelText('Notas');
    expect(textarea.getAttribute('aria-invalid')).toBe('true');
    expect(textarea.className).toContain('border-rose-400');

    const alert = screen.getByRole('alert');
    expect(alert.textContent).toBe('O campo de notas é obrigatório');
  });

  it('exibe helperText quando não há erro', () => {
    render(
      <Textarea
        label="Resumo"
        helperText="Máximo de 500 caracteres"
      />
    );

    expect(screen.getByText('Máximo de 500 caracteres')).toBeDefined();
  });
});
