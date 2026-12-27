// @vitest-environment jsdom
import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { BrowserRouter } from 'react-router-dom';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { SettingsPage } from './SettingsPage';
import * as backupApi from '../features/backup/api/backup';
import {
  CINEMATIC_EFFECTS_STORAGE_KEY,
  CinematicEffectsProvider,
} from '../contexts/CinematicEffectsContext';
import { CinematicEffectsLayer } from '../components/effects/CinematicEffectsLayer';

vi.mock('../features/backup/api/backup', () => ({
  downloadBackupFile: vi.fn(),
  restoreBackup: vi.fn(),
  exportBackup: vi.fn(),
}));

describe('SettingsPage', () => {
  let queryClient: QueryClient;

  beforeEach(() => {
    queryClient = new QueryClient({
      defaultOptions: { queries: { retry: false } },
    });
    window.localStorage.clear();
    vi.clearAllMocks();
  });

  afterEach(() => {
    cleanup();
  });

  const renderComponent = () => {
    return render(
      <QueryClientProvider client={queryClient}>
        <CinematicEffectsProvider>
          <CinematicEffectsLayer />
          <BrowserRouter>
            <SettingsPage />
          </BrowserRouter>
        </CinematicEffectsProvider>
      </QueryClientProvider>,
    );
  };

  it('renderiza o cabeçalho, seção de backup e atalhos', () => {
    renderComponent();

    expect(screen.getByRole('heading', { level: 1, name: 'Configurações' })).toBeTruthy();
    expect(screen.getByText('Backup & Restauração de Dados')).toBeTruthy();
    expect(screen.getByText('100% Local, Privado e Seguro')).toBeTruthy();
    expect(screen.getByText('Configurações da Família')).toBeTruthy();
    expect(screen.getByText('Exportar Backup (JSON)')).toBeTruthy();
    expect(screen.getByText('Restaurar Backup...')).toBeTruthy();
  });

  it('executa exportação e exibe mensagem de sucesso ao clicar em Exportar Backup', async () => {
    vi.mocked(backupApi.downloadBackupFile).mockResolvedValueOnce({
      fileName: 'health-tracker-backup-2026-10-08.json',
      recordCount: 42,
    });

    renderComponent();

    const exportBtn = screen.getByText('Exportar Backup (JSON)');
    fireEvent.click(exportBtn);

    await waitFor(() => {
      expect(backupApi.downloadBackupFile).toHaveBeenCalledTimes(1);
      expect(
        screen.getByText(/Backup baixado com sucesso! Arquivo "health-tracker-backup-2026-10-08.json"/i),
      ).toBeTruthy();
    });
  });

  it('abre o modal de restauração e permite alternar modos e restaurar', async () => {
    vi.mocked(backupApi.restoreBackup).mockResolvedValueOnce({
      success: true,
      mode: 'replace',
      restoredCounts: { users: 1 },
      restoredAt: '2026-10-08T00:00:00.000Z',
    });

    renderComponent();

    const openModalBtn = screen.getByText('Restaurar Backup...');
    fireEvent.click(openModalBtn);

    expect(screen.getByText('Restaurar Backup de Dados')).toBeTruthy();
    expect(screen.getByText('Substituir tudo')).toBeTruthy();
    expect(screen.getByText('Mesclar dados')).toBeTruthy();

    // Cria um arquivo mock válido
    const validBackup = {
      version: 1,
      exportedAt: '2026-10-08T00:00:00.000Z',
      data: {
        users: [{ id: 'u1', name: 'User 1', role: 'admin', createdAt: '2026-10-01' }],
      },
    };
    const file = new File([JSON.stringify(validBackup)], 'backup.json', {
      type: 'application/json',
    });

    const fileInput = document.querySelector('input[type="file"]') as HTMLInputElement;
    expect(fileInput).toBeTruthy();

    fireEvent.change(fileInput, { target: { files: [file] } });

    await waitFor(() => {
      expect(screen.getByText(/Backup identificado com sucesso/i)).toBeTruthy();
    });

    // Clica no botão de restaurar
    const confirmBtn = screen.getByText('Substituir Dados');
    fireEvent.click(confirmBtn);

    await waitFor(() => {
      expect(backupApi.restoreBackup).toHaveBeenCalledWith({
        mode: 'replace',
        backup: expect.objectContaining({ version: 1 }),
      });
      expect(screen.getByText(/Restauração concluída com sucesso!/i)).toBeTruthy();
    });
  });

  it('exibe card de Efeitos Cinematográficos com toggle desativado por padrão, 3 modos, preview de explosão aleatória e créditos', () => {
    renderComponent();

    expect(screen.getByText(/Efeitos Cinematográficos/i)).toBeTruthy();
    expect(screen.getByText('Créditos Open Source')).toBeTruthy();
    expect(screen.getByText('JROB774')).toBeTruthy();
    expect(screen.getByText('CC-BY 3.0')).toBeTruthy();
    expect(screen.getByText('ColdOneK')).toBeTruthy();
    expect(screen.getByText('CC-BY 4.0')).toBeTruthy();
    expect(screen.getByText('CptDrunkBear')).toBeTruthy();
    expect(screen.getByText('Soluna Software')).toBeTruthy();
    expect(screen.getByText('jellyfizh')).toBeTruthy();
    expect(screen.getByText('Umplix')).toBeTruthy();
    expect(screen.getAllByText('CC0 1.0').length).toBeGreaterThanOrEqual(6);
    expect(screen.getByText('Hinoki Planks')).toBeTruthy();
    expect(screen.getByText('Charlotte Baglioni')).toBeTruthy();
    expect(screen.getByText('Raw Plank Wall')).toBeTruthy();
    expect(screen.getByText('Dimitrios Savva')).toBeTruthy();
    const polyHavenLinks = screen.getAllByRole('link', { name: 'Poly Haven' });
    expect(
      polyHavenLinks.some(
        (link) =>
          link.getAttribute('href') === 'https://polyhaven.com/a/hinoki_planks',
      ),
    ).toBe(true);
    expect(
      polyHavenLinks.some(
        (link) =>
          link.getAttribute('href') === 'https://polyhaven.com/a/raw_plank_wall',
      ),
    ).toBe(true);

    const masterSwitch = screen.getByRole('switch', { name: /Ativar Efeitos Cinematográficos/i });
    expect(masterSwitch.getAttribute('aria-checked')).toBe('false');

    // Preview funciona mesmo com toggle desligado ({ force: true })
    fireEvent.click(screen.getByRole('button', { name: /Testar Explosão/i }));
    const layer = screen.getByTestId('cinematic-effects-layer');
    expect(layer.querySelector('[data-effect-category="explosion"]')).toBeTruthy();

    fireEvent.click(screen.getByRole('button', { name: /Testar Dia\/Noite/i }));
    expect(layer.querySelector('[data-effect-kind="celestial"]')).toBeTruthy();

    // Ativar e testar modos Michael Bay Total e Festa / Ano Novo Total
    fireEvent.click(masterSwitch);
    expect(masterSwitch.getAttribute('aria-checked')).toBe('true');

    const michaelBayBtn = screen.getByRole('button', { name: /Michael Bay Total/i });
    fireEvent.click(michaelBayBtn);
    expect(michaelBayBtn.getAttribute('aria-pressed')).toBe('true');

    const partyBtn = screen.getByRole('button', { name: /Festa \/ Ano Novo Total/i });
    fireEvent.click(partyBtn);
    expect(partyBtn.getAttribute('aria-pressed')).toBe('true');

    const saved = JSON.parse(
      window.localStorage.getItem(CINEMATIC_EFFECTS_STORAGE_KEY) || '{}',
    );
    expect(saved.enabled).toBe(true);
    expect(saved.mode).toBe('party_time');
  });
});
