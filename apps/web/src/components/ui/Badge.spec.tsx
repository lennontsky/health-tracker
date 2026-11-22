// @vitest-environment jsdom
import { render, screen, cleanup } from '@testing-library/react';
import { describe, it, expect, afterEach } from 'vitest';
import { Badge, type BadgeVariant } from './Badge';

describe('Badge', () => {
  afterEach(() => {
    cleanup();
  });

  it('renderiza com a variante neutral e tamanho md por padrão', () => {
    render(<Badge data-testid="badge">Padrão</Badge>);

    const badge = screen.getByTestId('badge');
    expect(badge.textContent).toBe('Padrão');
    expect(badge.className).toContain('bg-slate-100');
    expect(badge.className).toContain('text-slate-700');
    expect(badge.className).toContain('text-xs');
  });

  it.each<[BadgeVariant, string]>([
    ['neutral', 'bg-slate-100'],
    ['indigo', 'bg-indigo-50'],
    ['emerald', 'bg-emerald-50'],
    ['amber', 'bg-amber-50'],
    ['rose', 'bg-rose-50'],
    ['violet', 'bg-violet-50'],
  ])('aplica classes semânticas para a variante %s', (variant, expectedClass) => {
    render(
      <Badge variant={variant} data-testid={`badge-${variant}`}>
        {variant}
      </Badge>
    );

    const badge = screen.getByTestId(`badge-${variant}`);
    expect(badge.className).toContain(expectedClass);
  });

  it('renderiza tamanho sm e ícone opcional', () => {
    render(
      <Badge
        size="sm"
        variant="emerald"
        icon={<span data-testid="badge-icon">✓</span>}
        data-testid="small-badge"
      >
        Concluído
      </Badge>
    );

    const badge = screen.getByTestId('small-badge');
    expect(badge.className).toContain('text-[11px]');
    expect(screen.getByTestId('badge-icon')).toBeDefined();
    expect(badge.textContent).toContain('Concluído');
  });
});
