// @vitest-environment jsdom
import { render, screen, cleanup } from '@testing-library/react';
import { describe, it, expect, afterEach } from 'vitest';
import { WidgetCard } from './WidgetCard';

describe('WidgetCard', () => {
  afterEach(() => {
    cleanup();
  });

  it('renderiza título e conteúdo obrigatório com tokens de superfície slate', () => {
    render(
      <WidgetCard title="Meus Hábitos" data-testid="widget-card">
        <p>Conteúdo do widget</p>
      </WidgetCard>
    );

    const card = screen.getByTestId('widget-card');
    expect(card.className).toContain('rounded-2xl');
    expect(card.className).toContain('border-slate-200/80');
    expect(card.className).toContain('dark:bg-slate-900');

    expect(screen.getByRole('heading', { name: 'Meus Hábitos' })).toBeDefined();
    expect(screen.getByText('Conteúdo do widget')).toBeDefined();
    expect(screen.queryByTestId('widget-card-icon')).toBeNull();
    expect(screen.queryByTestId('widget-card-action')).toBeNull();
  });

  it('renderiza subtítulo, ícone com classes customizadas e ação de cabeçalho', () => {
    render(
      <WidgetCard
        title="Cardápio de Hoje"
        subtitle="Segunda-feira, 21 de novembro"
        icon={<span data-testid="custom-icon">🍽️</span>}
        iconClassName="bg-emerald-50 text-emerald-600"
        headerAction={<button type="button">Ver semana</button>}
      >
        <div>Lista de refeições</div>
      </WidgetCard>
    );

    expect(screen.getByText('Segunda-feira, 21 de novembro')).toBeDefined();
    const iconWrapper = screen.getByTestId('widget-card-icon');
    expect(iconWrapper.className).toContain('bg-emerald-50');
    expect(iconWrapper.className).toContain('text-emerald-600');
    expect(screen.getByTestId('custom-icon')).toBeDefined();

    const actionWrapper = screen.getByTestId('widget-card-action');
    expect(actionWrapper).toBeDefined();
    expect(screen.getByRole('button', { name: 'Ver semana' })).toBeDefined();
  });
});
