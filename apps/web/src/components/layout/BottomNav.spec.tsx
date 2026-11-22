// @vitest-environment jsdom
import { render, screen, cleanup, fireEvent, within } from '@testing-library/react';
import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { MemoryRouter, Routes, Route, useLocation } from 'react-router-dom';
import { BottomNav } from './BottomNav';
import { ThemeProvider } from '../../contexts/ThemeContext';

function LocationDisplay() {
  const location = useLocation();
  return <div data-testid="current-path">{location.pathname}</div>;
}

function renderBottomNav(initialEntry = '/') {
  return render(
    <ThemeProvider>
      <MemoryRouter initialEntries={[initialEntry]}>
        <Routes>
          <Route path="*" element={<LocationDisplay />} />
        </Routes>
        <BottomNav />
      </MemoryRouter>
    </ThemeProvider>,
  );
}

describe('BottomNav', () => {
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

  it('deve exibir os 6 acessos de nível superior sem rolagem horizontal', () => {
    renderBottomNav('/');

    const nav = screen.getByRole('navigation', { name: 'Navegação inferior' });
    const list = within(nav).getByRole('list');
    expect(list.className).toContain('grid-cols-6');
    expect(list.className).not.toContain('overflow-x-auto');

    expect(within(nav).getByRole('link', { name: 'Início' })).toBeTruthy();
    expect(within(nav).getByRole('button', { name: 'Saúde' })).toBeTruthy();
    expect(within(nav).getByRole('button', { name: 'Rotina' })).toBeTruthy();
    expect(within(nav).getByRole('link', { name: 'Alimentação' })).toBeTruthy();
    expect(within(nav).getByRole('link', { name: 'Finanças' })).toBeTruthy();
    expect(within(nav).getByRole('button', { name: 'Casa' })).toBeTruthy();
  });

  it('deve navegar diretamente em 1 toque para categorias de rota única (Início, Alimentação, Finanças)', () => {
    renderBottomNav('/');

    const nav = screen.getByRole('navigation', { name: 'Navegação inferior' });

    fireEvent.click(within(nav).getByRole('link', { name: 'Alimentação' }));
    expect(screen.getByTestId('current-path').textContent).toBe('/refeicoes');
    expect(screen.queryByRole('dialog')).toBeNull();

    fireEvent.click(within(nav).getByRole('link', { name: 'Finanças' }));
    expect(screen.getByTestId('current-path').textContent).toBe('/financeiro');
    expect(screen.queryByRole('dialog')).toBeNull();

    fireEvent.click(within(nav).getByRole('link', { name: 'Início' }));
    expect(screen.getByTestId('current-path').textContent).toBe('/');
    expect(screen.queryByRole('dialog')).toBeNull();
  });

  it('deve abrir o menu da categoria agrupada (Saúde, Rotina, Casa) incluindo Análises e alternador de tema', () => {
    renderBottomNav('/');

    const nav = screen.getByRole('navigation', { name: 'Navegação inferior' });

    // Abrir menu Saúde e verificar presença de Análises e min-h-[44px]
    fireEvent.click(within(nav).getByRole('button', { name: 'Saúde' }));
    const saudeDialog = screen.getByRole('dialog', { name: 'Menu Saúde' });
    expect(saudeDialog).toBeTruthy();

    const analisesLink = within(saudeDialog).getByRole('link', { name: 'Análises' });
    const remediosLink = within(saudeDialog).getByRole('link', { name: 'Remédios' });
    expect(analisesLink.className).toContain('min-h-[44px]');
    expect(remediosLink.className).toContain('min-h-[44px]');

    // Trocar para menu Casa e verificar alternador de tema Claro/Escuro
    fireEvent.click(within(nav).getByRole('button', { name: 'Casa' }));
    const casaDialog = screen.getByRole('dialog', { name: 'Menu Casa & Sistema' });
    expect(casaDialog).toBeTruthy();
    expect(within(casaDialog).getByRole('link', { name: 'Plantas' })).toBeTruthy();
    expect(within(casaDialog).getByRole('link', { name: 'Família' })).toBeTruthy();
    expect(within(casaDialog).getByRole('link', { name: 'Configurações' })).toBeTruthy();

    const themeBtn = within(casaDialog).getByRole('button', {
      name: /Alternar para tema escuro/i,
    });
    expect(themeBtn.className).toContain('min-h-[44px]');
    fireEvent.click(themeBtn);
    expect(
      within(casaDialog).getByRole('button', { name: /Alternar para tema claro/i }),
    ).toBeTruthy();
  });

  it('deve fechar o popover ao selecionar uma rota, tocar no backdrop ou pressionar Escape', () => {
    renderBottomNav('/');

    const nav = screen.getByRole('navigation', { name: 'Navegação inferior' });

    // 1. Fechar ao selecionar uma rota
    fireEvent.click(within(nav).getByRole('button', { name: 'Rotina' }));
    const rotinaDialog = screen.getByRole('dialog', {
      name: 'Menu Rotina & Organização',
    });
    fireEvent.click(within(rotinaDialog).getByRole('link', { name: 'Hábitos' }));
    expect(screen.getByTestId('current-path').textContent).toBe('/habitos');
    expect(screen.queryByRole('dialog')).toBeNull();

    // 2. Fechar ao tocar no backdrop
    fireEvent.click(within(nav).getByRole('button', { name: 'Saúde' }));
    expect(screen.getByRole('dialog', { name: 'Menu Saúde' })).toBeTruthy();
    fireEvent.click(screen.getByTestId('bottom-nav-backdrop'));
    expect(screen.queryByRole('dialog')).toBeNull();

    // 3. Fechar ao pressionar Escape
    fireEvent.click(within(nav).getByRole('button', { name: 'Casa' }));
    expect(screen.getByRole('dialog', { name: 'Menu Casa & Sistema' })).toBeTruthy();
    fireEvent.keyDown(window, { key: 'Escape' });
    expect(screen.queryByRole('dialog')).toBeNull();
  });

  it('deve destacar visualmente a categoria ativa na barra inferior com base na rota atual', () => {
    renderBottomNav('/medicamentos');

    const nav = screen.getByRole('navigation', { name: 'Navegação inferior' });
    const saudeBtn = within(nav).getByRole('button', { name: 'Saúde' });
    const rotinaBtn = within(nav).getByRole('button', { name: 'Rotina' });
    const inicioLink = within(nav).getByRole('link', { name: 'Início' });

    expect(saudeBtn.getAttribute('data-active')).toBe('true');
    expect(saudeBtn.className).toContain('text-rose-600');
    expect(rotinaBtn.getAttribute('data-active')).toBe('false');
    expect(inicioLink.getAttribute('data-active')).toBe('false');

    // Navegar para Análises (/analytics) via menu Saúde -> mantém Saúde ativo no mobile
    fireEvent.click(saudeBtn);
    const dialog = screen.getByRole('dialog', { name: 'Menu Saúde' });
    fireEvent.click(within(dialog).getByRole('link', { name: 'Análises' }));
    expect(screen.getByTestId('current-path').textContent).toBe('/analytics');
    expect(saudeBtn.getAttribute('data-active')).toBe('true');
  });
});
