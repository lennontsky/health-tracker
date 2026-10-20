// @vitest-environment jsdom
import { render, screen, cleanup, fireEvent } from '@testing-library/react';
import { describe, it, expect, afterEach, vi } from 'vitest';
import { ConnectionStatusBadge, ConnectionStatusAlert } from './ConnectionStatusBadge';
import * as networkHealthModule from '../hooks/useNetworkHealth';

describe('ConnectionStatusBadge & ConnectionStatusAlert', () => {
  afterEach(() => {
    cleanup();
    vi.restoreAllMocks();
  });

  it('exibe badge "Servidor Online" quando conectado', () => {
    vi.spyOn(networkHealthModule, 'useNetworkHealth').mockReturnValue({
      status: 'connected',
      isConnected: true,
      isError: false,
      isChecking: false,
      error: null,
      data: { status: 'ok', timestamp: new Date().toISOString(), uptime: 100 },
      lastCheckedAt: new Date(),
      refetch: vi.fn(),
    });

    render(<ConnectionStatusBadge />);

    expect(screen.getByText(/Online/i)).toBeDefined();
    expect(screen.getByTitle(/API local conectada/i)).toBeDefined();
  });

  it('exibe badge "Verificando..." quando em checagem', () => {
    vi.spyOn(networkHealthModule, 'useNetworkHealth').mockReturnValue({
      status: 'checking',
      isConnected: false,
      isError: false,
      isChecking: true,
      error: null,
      data: undefined,
      lastCheckedAt: null,
      refetch: vi.fn(),
    });

    render(<ConnectionStatusBadge />);

    expect(screen.getByText(/Verificando.../i)).toBeDefined();
  });

  it('exibe badge "Offline" e permite clicar para reconectar quando desconectado', () => {
    const mockRefetch = vi.fn();
    vi.spyOn(networkHealthModule, 'useNetworkHealth').mockReturnValue({
      status: 'disconnected',
      isConnected: false,
      isError: true,
      isChecking: false,
      error: new Error('Network error'),
      data: undefined,
      lastCheckedAt: null,
      refetch: mockRefetch,
    });

    render(<ConnectionStatusBadge />);

    const button = screen.getByRole('button');
    expect(button.textContent).toContain('Offline');

    fireEvent.click(button);
    expect(mockRefetch).toHaveBeenCalledTimes(1);
  });

  it('não renderiza ConnectionStatusAlert quando conectado', () => {
    vi.spyOn(networkHealthModule, 'useNetworkHealth').mockReturnValue({
      status: 'connected',
      isConnected: true,
      isError: false,
      isChecking: false,
      error: null,
      data: { status: 'ok', timestamp: new Date().toISOString(), uptime: 100 },
      lastCheckedAt: new Date(),
      refetch: vi.fn(),
    });

    const { container } = render(<ConnectionStatusAlert />);
    expect(container.firstChild).toBeNull();
  });

  it('renderiza ConnectionStatusAlert com aviso e botão de reconectar quando desconectado', () => {
    const mockRefetch = vi.fn();
    vi.spyOn(networkHealthModule, 'useNetworkHealth').mockReturnValue({
      status: 'disconnected',
      isConnected: false,
      isError: true,
      isChecking: false,
      error: new Error('Network error'),
      data: undefined,
      lastCheckedAt: null,
      refetch: mockRefetch,
    });

    render(<ConnectionStatusAlert />);

    expect(screen.getByRole('alert')).toBeDefined();
    expect(screen.getByText(/Sem conexão com o servidor local/i)).toBeDefined();

    const retryBtn = screen.getByRole('button', { name: /Tentar reconectar/i });
    expect(retryBtn).toBeDefined();

    fireEvent.click(retryBtn);
    expect(mockRefetch).toHaveBeenCalledTimes(1);
  });
});
