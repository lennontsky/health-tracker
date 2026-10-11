// @vitest-environment jsdom
import { render, screen, cleanup, fireEvent, waitFor } from '@testing-library/react';
import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { DependentFormModal } from './DependentFormModal';
import * as familyHooks from '../hooks/useFamily';

vi.mock('../hooks/useFamily', () => ({
  useCreateDependent: vi.fn(),
  useUpdateDependent: vi.fn(),
  useUploadDependentAvatar: vi.fn(),
  useRemoveDependentAvatar: vi.fn(),
}));

describe('DependentFormModal', () => {
  let queryClient: QueryClient;
  const mockMutateAsyncCreate = vi.fn();
  const mockMutateAsyncUpdate = vi.fn();
  const mockMutateAsyncUploadAvatar = vi.fn();
  const mockMutateAsyncRemoveAvatar = vi.fn();
  const mockOnClose = vi.fn();

  beforeEach(() => {
    queryClient = new QueryClient({
      defaultOptions: { queries: { retry: false } },
    });
    vi.clearAllMocks();

    vi.mocked(familyHooks.useCreateDependent).mockReturnValue({
      mutateAsync: mockMutateAsyncCreate,
      isPending: false,
    } as any);

    vi.mocked(familyHooks.useUpdateDependent).mockReturnValue({
      mutateAsync: mockMutateAsyncUpdate,
      isPending: false,
    } as any);

    vi.mocked(familyHooks.useUploadDependentAvatar).mockReturnValue({
      mutateAsync: mockMutateAsyncUploadAvatar,
      isPending: false,
    } as any);

    vi.mocked(familyHooks.useRemoveDependentAvatar).mockReturnValue({
      mutateAsync: mockMutateAsyncRemoveAvatar,
      isPending: false,
    } as any);

    global.URL.createObjectURL = vi.fn(() => 'blob:mock-dep-url');
    global.URL.revokeObjectURL = vi.fn();
  });

  afterEach(() => {
    cleanup();
  });

  const renderComponent = (props: { open: boolean; onClose: () => void; dependent?: any }) => {
    return render(
      <QueryClientProvider client={queryClient}>
        <DependentFormModal {...props} />
      </QueryClientProvider>
    );
  };

  it('deve registrar os campos de entrada e submeter os dados corretamente na criação', async () => {
    mockMutateAsyncCreate.mockResolvedValueOnce({ id: 'dep-1', name: 'Rex', type: 'pet' });

    renderComponent({ open: true, onClose: mockOnClose });

    const nameInput = screen.getByLabelText('Nome');
    const typeSelect = screen.getByLabelText('Tipo');
    const submitButton = screen.getByRole('button', { name: /salvar/i });

    // Digita o nome e seleciona o tipo
    fireEvent.change(nameInput, { target: { value: 'Rex' } });
    fireEvent.change(typeSelect, { target: { value: 'pet' } });

    // Submete o formulário
    fireEvent.click(submitButton);

    await waitFor(() => {
      expect(mockMutateAsyncCreate).toHaveBeenCalledTimes(1);
      expect(mockMutateAsyncCreate).toHaveBeenCalledWith({
        name: 'Rex',
        type: 'pet',
      });
      expect(mockOnClose).toHaveBeenCalledTimes(1);
    });

    // Não deve exibir mensagens de erro de validação
    expect(screen.queryByText(/required/i)).toBeNull();
  });

  it('deve preencher os dados existentes e permitir edição de dependente', async () => {
    mockMutateAsyncUpdate.mockResolvedValueOnce({ id: 'dep-1', name: 'Rex Atualizado', type: 'pet' });

    const existingDependent = {
      id: 'dep-1',
      familyId: 'fam-1',
      name: 'Rex',
      type: 'pet' as const,
      createdAt: new Date().toISOString(),
    };

    renderComponent({ open: true, onClose: mockOnClose, dependent: existingDependent });

    const nameInput = screen.getByLabelText('Nome') as HTMLInputElement;
    expect(nameInput.value).toBe('Rex');

    fireEvent.change(nameInput, { target: { value: 'Rex Atualizado' } });
    fireEvent.click(screen.getByRole('button', { name: /salvar/i }));

    await waitFor(() => {
      expect(mockMutateAsyncUpdate).toHaveBeenCalledWith({
        id: 'dep-1',
        data: {
          name: 'Rex Atualizado',
          type: 'pet',
        },
      });
      expect(mockOnClose).toHaveBeenCalledTimes(1);
    });
  });

  it('deve fechar o modal ao clicar no botão Cancelar', () => {
    renderComponent({ open: true, onClose: mockOnClose });

    fireEvent.click(screen.getByRole('button', { name: /cancelar/i }));
    expect(mockOnClose).toHaveBeenCalledTimes(1);
  });
});
