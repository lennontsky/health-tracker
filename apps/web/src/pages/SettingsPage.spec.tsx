// @vitest-environment jsdom
import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { BrowserRouter } from 'react-router-dom';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { SettingsPage } from './SettingsPage';
import * as backupApi from '../features/backup/api/backup';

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
    vi.clearAllMocks();
  });

  afterEach(() => {
    cleanup();
  });

  const renderComponent = () => {
    return render(
      <QueryClientProvider client={queryClient}>
        <BrowserRouter>
          <SettingsPage />
        </BrowserRouter>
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
});
