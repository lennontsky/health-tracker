// @vitest-environment jsdom
import { render, screen, cleanup, fireEvent } from '@testing-library/react';
import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { MemoryRouter, Routes, Route, useLocation } from 'react-router-dom';
import { Sidebar, SIDEBAR_GROUPS_STORAGE_KEY } from './Sidebar';
import { ThemeProvider } from '../../contexts/ThemeContext';

function LocationDisplay() {
  const location = useLocation();
  return <div data-testid="current-path">{location.pathname}</div>;
}

function renderSidebar(initialEntry = '/') {
  return render(
    <ThemeProvider>
      <MemoryRouter initialEntries={[initialEntry]}>
        <Sidebar />
        <Routes>
          <Route path="*" element={<LocationDisplay />} />
        </Routes>
      </MemoryRouter>
    </ThemeProvider>,
  );
}

describe('Sidebar', () => {
  beforeEach(() => {
    window.localStorage.clear();
    Object.defineProperty(window, 'matchMedia', {
      writable: true,
      value: vi.fn().mockImplementation((query: string) => ({
        matches: false,
        media: query,
        onchange: null,
        addListener: vi.fn(),
        removeListener: vi.fn(),
        addEventListener: vi.fn(),
        removeEventListener: vi.fn(),
        dispatchEvent: vi.fn(),
      })),
    });
  });

  afterEach(() => {
    cleanup();
    vi.restoreAllMocks();
  });

  it('deve renderizar itens de topo, links diretos e cabeçalhos dos grupos recolhíveis', () => {
    renderSidebar('/');

    expect(screen.getByRole('link', { name: 'Início' })).toBeTruthy();
    expect(screen.getByRole('link', { name: 'Análises' })).toBeTruthy();
    expect(screen.getByRole('link', { name: 'Refeições' })).toBeTruthy();
    expect(screen.getByRole('link', { name: 'Financeiro' })).toBeTruthy();

    expect(screen.getByRole('button', { name: /Saúde/i })).toBeTruthy();
    expect(screen.getByRole('button', { name: /Rotina & Organização/i })).toBeTruthy();
    expect(screen.getByRole('button', { name: /Casa & Sistema/i })).toBeTruthy();
  });

  it('deve expandir e recolher grupos ao clicar e persistir estado no localStorage', () => {
    renderSidebar('/');

    const saudeBtn = screen.getByRole('button', { name: /Saúde/i });
    expect(saudeBtn.getAttribute('aria-expanded')).toBe('false');
    expect(screen.queryByRole('link', { name: 'Remédios' })).toBeNull();

    // Expandir grupo Saúde
    fireEvent.click(saudeBtn);
    expect(saudeBtn.getAttribute('aria-expanded')).toBe('true');
    expect(screen.getByRole('link', { name: 'Remédios' })).toBeTruthy();
    expect(screen.getByRole('link', { name: 'Humor' })).toBeTruthy();

    const storedAfterExpand = JSON.parse(
      window.localStorage.getItem(SIDEBAR_GROUPS_STORAGE_KEY) || '{}',
    );
    expect(storedAfterExpand.saude).toBe(true);

    // Recolher grupo Saúde
    fireEvent.click(saudeBtn);
    expect(saudeBtn.getAttribute('aria-expanded')).toBe('false');
    expect(screen.queryByRole('link', { name: 'Remédios' })).toBeNull();

    const storedAfterCollapse = JSON.parse(
      window.localStorage.getItem(SIDEBAR_GROUPS_STORAGE_KEY) || '{}',
    );
    expect(storedAfterCollapse.saude).toBe(false);
  });

  it('deve restaurar grupos expandidos salvos no localStorage ao montar', () => {
    window.localStorage.setItem(
      SIDEBAR_GROUPS_STORAGE_KEY,
      JSON.stringify({ saude: false, rotina: true, casa: true }),
    );

    renderSidebar('/');

    const saudeBtn = screen.getByRole('button', { name: /Saúde/i });
    const rotinaBtn = screen.getByRole('button', { name: /Rotina & Organização/i });
    const casaBtn = screen.getByRole('button', { name: /Casa & Sistema/i });

    expect(saudeBtn.getAttribute('aria-expanded')).toBe('false');
    expect(rotinaBtn.getAttribute('aria-expanded')).toBe('true');
    expect(casaBtn.getAttribute('aria-expanded')).toBe('true');

    expect(screen.getByRole('link', { name: 'Calendário' })).toBeTruthy();
    expect(screen.getByRole('link', { name: 'Hábitos' })).toBeTruthy();
    expect(screen.getByRole('link', { name: 'Plantas' })).toBeTruthy();
    expect(screen.getByRole('link', { name: 'Família' })).toBeTruthy();
    expect(screen.getByRole('link', { name: 'Configurações' })).toBeTruthy();
  });

  it('deve auto-expandir o grupo correspondente à rota ativa e destacar o cabeçalho', () => {
    window.localStorage.setItem(
      SIDEBAR_GROUPS_STORAGE_KEY,
      JSON.stringify({ saude: false, rotina: false, casa: false }),
    );

    renderSidebar('/medicamentos');

    const saudeBtn = screen.getByRole('button', { name: /Saúde/i });
    const rotinaBtn = screen.getByRole('button', { name: /Rotina & Organização/i });

    expect(saudeBtn.getAttribute('aria-expanded')).toBe('true');
    expect(saudeBtn.getAttribute('data-group-active')).toBe('true');
    expect(saudeBtn.className).toContain('bg-rose-50');

    expect(rotinaBtn.getAttribute('aria-expanded')).toBe('false');
    expect(rotinaBtn.getAttribute('data-group-active')).toBe('false');

    const remediosLink = screen.getByRole('link', { name: 'Remédios' });
    expect(remediosLink.getAttribute('aria-current')).toBe('page');
  });

  it('deve manter scroll independente no nav e permitir alternar o tema Claro/Escuro', () => {
    renderSidebar('/');

    const nav = screen.getByRole('navigation', { name: 'Navegação principal' });
    expect(nav.className).toContain('overflow-y-auto');

    const themeButton = screen.getByRole('button', {
      name: /Alternar para tema escuro/i,
    });
    fireEvent.click(themeButton);

    expect(
      screen.getByRole('button', { name: /Alternar para tema claro/i }),
    ).toBeTruthy();
  });
});
