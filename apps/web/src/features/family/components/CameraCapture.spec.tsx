// @vitest-environment jsdom
import { render, screen, cleanup, fireEvent, waitFor } from '@testing-library/react';
import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { CameraCapture } from './CameraCapture';

describe('CameraCapture', () => {
  const mockOnCapture = vi.fn();
  const mockOnClose = vi.fn();
  let mockStop: any;
  let mockGetUserMedia: any;

  beforeEach(() => {
    vi.clearAllMocks();
    mockStop = vi.fn();

    const mockStream = {
      getTracks: vi.fn(() => [{ stop: mockStop }]),
    };

    mockGetUserMedia = vi.fn().mockResolvedValue(mockStream);

    Object.defineProperty(global.navigator, 'mediaDevices', {
      writable: true,
      value: {
        getUserMedia: mockGetUserMedia,
      },
    });

    // Mock HTMLMediaElement play
    window.HTMLMediaElement.prototype.play = vi.fn().mockResolvedValue(undefined);
  });

  afterEach(() => {
    cleanup();
  });

  it('inicia o streaming da câmera com sucesso', async () => {
    render(<CameraCapture onCapture={mockOnCapture} onClose={mockOnClose} />);

    await waitFor(() => {
      expect(mockGetUserMedia).toHaveBeenCalledWith(
        expect.objectContaining({
          video: expect.objectContaining({ facingMode: 'user' }),
        })
      );
    });

    expect(screen.getByRole('button', { name: /capturar foto/i })).toBeDefined();
  });

  it('exibe mensagem amigável quando permissão da câmera for negada', async () => {
    const permError = new Error('Permission denied');
    permError.name = 'NotAllowedError';
    mockGetUserMedia.mockRejectedValueOnce(permError);

    render(<CameraCapture onCapture={mockOnCapture} onClose={mockOnClose} />);

    await waitFor(() => {
      expect(
        screen.getByText(/Permissão de acesso à câmera negada/i)
      ).toBeDefined();
    });
  });

  it('chama onClose e interrompe tracks ao clicar no botão fechar ou cancelar', async () => {
    render(<CameraCapture onCapture={mockOnCapture} onClose={mockOnClose} />);

    await waitFor(() => {
      expect(mockGetUserMedia).toHaveBeenCalled();
    });

    fireEvent.click(screen.getByRole('button', { name: /cancelar/i }));
    expect(mockOnClose).toHaveBeenCalledTimes(1);
    expect(mockStop).toHaveBeenCalled();
  });

  it('suporta defaultFacingMode environment e shape rounded mantendo compatibilidade', async () => {
    render(
      <CameraCapture
        onCapture={mockOnCapture}
        onClose={mockOnClose}
        defaultFacingMode="environment"
        shape="rounded"
      />,
    );

    await waitFor(() => {
      expect(mockGetUserMedia).toHaveBeenCalledWith(
        expect.objectContaining({
          video: expect.objectContaining({ facingMode: 'environment' }),
        }),
      );
    });

    const frame = screen.getByTestId('camera-preview-frame');
    expect(frame.className).toContain('rounded-2xl');
    expect(frame.className).not.toContain('rounded-full');
  });
});
