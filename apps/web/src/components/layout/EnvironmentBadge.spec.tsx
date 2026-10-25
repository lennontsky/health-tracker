// @vitest-environment jsdom
import { render, screen, cleanup, fireEvent, waitFor } from '@testing-library/react';
import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { EnvironmentBadge } from './EnvironmentBadge';

describe('EnvironmentBadge & ChangelogModal', () => {
  const originalFetch = global.fetch;

  beforeEach(() => {
    global.fetch = vi.fn();
  });

  afterEach(() => {
    cleanup();
    global.fetch = originalFetch;
    vi.restoreAllMocks();
  });

  it('deve exibir STAGING • v1.2.0 em roxo quando a API informar environment=staging e abrir modal ao clicar', async () => {
    vi.mocked(global.fetch).mockImplementation(async (input) => {
      const url = String(input);
      if (url.includes('/api/health')) {
        return {
          ok: true,
          json: async () => ({
            status: 'ok',
            timestamp: new Date().toISOString(),
            uptime: 10,
            environment: 'staging',
            version: '1.2.0',
          }),
        } as Response;
      }
      return {
        ok: true,
        json: async () => ({
          currentVersion: '1.2.0',
          environment: 'staging',
          releases: [
            {
              version: '1.2.0',
              date: '2026-10-25',
              sections: [
                {
                  title: '✨ Novidades (Features)',
                  items: ['**web:** Modal de Changelog interativo'],
                },
              ],
            },
          ],
        }),
      } as Response;
    });

    render(<EnvironmentBadge />);

    await waitFor(() => {
      expect(screen.getByRole('button').textContent).toBe('STAGING • v1.2.0');
    });

    const badgeButton = screen.getByRole('button');
    expect(badgeButton.className).toContain('bg-purple-600');

    // Clicar na badge deve abrir o modal de Changelog
    fireEvent.click(badgeButton);

    await waitFor(() => {
      expect(screen.getByText('Novidades da Versão (Changelog)')).toBeTruthy();
      expect(screen.getByText(/Modal de Changelog interativo/)).toBeTruthy();
    });

    // Fechar o modal
    fireEvent.click(screen.getByRole('button', { name: 'Fechar' }));
    expect(screen.queryByText('Novidades da Versão (Changelog)')).toBeNull();
  });
});
