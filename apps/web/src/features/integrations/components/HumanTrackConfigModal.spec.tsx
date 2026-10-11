// @vitest-environment jsdom
import { render, screen, cleanup, fireEvent } from '@testing-library/react';
import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { HumanTrackConfigModal } from './HumanTrackConfigModal';
import * as htHooks from '../hooks/useHumanTrack';

vi.mock('../hooks/useHumanTrack', () => ({
  useHumanTrackConfig: vi.fn(),
  useSaveHumanTrackConfig: vi.fn(),
  useTestHumanTrack: vi.fn(),
}));

describe('HumanTrackConfigModal', () => {
  const mockSave = vi.fn();
  const mockTest = vi.fn();
  const mockClose = vi.fn();

  beforeEach(() => {
    vi.clearAllMocks();
    vi.mocked(htHooks.useHumanTrackConfig).mockReturnValue({
      data: {
        enabled: true,
        formToken: 'token-123',
        scoreQuestionId: 269,
        notesQuestionId: 270,
      },
      isLoading: false,
    } as any);

    vi.mocked(htHooks.useSaveHumanTrackConfig).mockReturnValue({
      mutate: mockSave,
      isPending: false,
      isError: false,
    } as any);

    vi.mocked(htHooks.useTestHumanTrack).mockReturnValue({
      mutate: mockTest,
      isPending: false,
      isError: false,
    } as any);
  });

  afterEach(() => {
    cleanup();
  });

  it('deve renderizar campos de configuração com valores iniciais', () => {
    render(<HumanTrackConfigModal open={true} onClose={mockClose} />);

    expect(screen.getByText('Integração HumanTrack (Psicóloga)')).toBeTruthy();
    expect(screen.getByDisplayValue('token-123')).toBeTruthy();
    expect(screen.getByDisplayValue('269')).toBeTruthy();
    expect(screen.getByDisplayValue('270')).toBeTruthy();
  });

  it('deve chamar mutação ao salvar alterações', () => {
    render(<HumanTrackConfigModal open={true} onClose={mockClose} />);

    const saveButton = screen.getByRole('button', { name: /salvar alterações/i });
    fireEvent.click(saveButton);

    expect(mockSave).toHaveBeenCalledWith(
      {
        enabled: true,
        formToken: 'token-123',
        scoreQuestionId: 269,
        notesQuestionId: 270,
      },
      expect.any(Object),
    );
  });

  it('deve chamar teste de conectividade', () => {
    render(<HumanTrackConfigModal open={true} onClose={mockClose} />);

    const testButton = screen.getByRole('button', { name: /testar conexão/i });
    fireEvent.click(testButton);

    expect(mockTest).toHaveBeenCalledWith(
      {
        formToken: 'token-123',
        scoreQuestionId: 269,
        notesQuestionId: 270,
      },
      expect.any(Object),
    );
  });
});
