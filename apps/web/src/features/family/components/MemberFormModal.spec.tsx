// @vitest-environment jsdom
import { render, screen, cleanup, fireEvent, waitFor } from '@testing-library/react';
import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { MemberFormModal } from './MemberFormModal';
import * as familyHooks from '../hooks/useFamily';

vi.mock('../hooks/useFamily', () => ({
  useCreateMember: vi.fn(),
  useUpdateMember: vi.fn(),
  useUploadMemberAvatar: vi.fn(),
  useRemoveMemberAvatar: vi.fn(),
}));

describe('MemberFormModal', () => {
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

    vi.mocked(familyHooks.useCreateMember).mockReturnValue({
      mutateAsync: mockMutateAsyncCreate,
      isPending: false,
    } as any);

    vi.mocked(familyHooks.useUpdateMember).mockReturnValue({
      mutateAsync: mockMutateAsyncUpdate,
      isPending: false,
    } as any);

    vi.mocked(familyHooks.useUploadMemberAvatar).mockReturnValue({
      mutateAsync: mockMutateAsyncUploadAvatar,
      isPending: false,
    } as any);

    vi.mocked(familyHooks.useRemoveMemberAvatar).mockReturnValue({
      mutateAsync: mockMutateAsyncRemoveAvatar,
      isPending: false,
    } as any);

    // Mock URL.createObjectURL and URL.revokeObjectURL
    global.URL.createObjectURL = vi.fn(() => 'blob:mock-url');
    global.URL.revokeObjectURL = vi.fn();
  });

  afterEach(() => {
    cleanup();
  });

  const renderComponent = (props: { open: boolean; onClose: () => void; member?: any }) => {
    return render(
      <QueryClientProvider client={queryClient}>
        <MemberFormModal {...props} />
      </QueryClientProvider>
    );
  };

  it('deve registrar os campos de entrada e submeter os dados corretamente na criação', async () => {
    mockMutateAsyncCreate.mockResolvedValueOnce({ id: '1', name: 'Maria', role: 'admin' });

    renderComponent({ open: true, onClose: mockOnClose });

    const nameInput = screen.getByLabelText('Nome');
    const roleSelect = screen.getByLabelText('Papel');
    const submitButton = screen.getByRole('button', { name: /salvar/i });

    // Digita o nome e seleciona o papel
    fireEvent.change(nameInput, { target: { value: 'Maria Silva' } });
    fireEvent.change(roleSelect, { target: { value: 'admin' } });

    // Submete o formulário
    fireEvent.click(submitButton);

    await waitFor(() => {
      expect(mockMutateAsyncCreate).toHaveBeenCalledTimes(1);
      expect(mockMutateAsyncCreate).toHaveBeenCalledWith({
        name: 'Maria Silva',
        role: 'admin',
      });
      expect(mockOnClose).toHaveBeenCalledTimes(1);
    });

    // Não deve exibir mensagens de erro de validação
    expect(screen.queryByText(/required/i)).toBeNull();
  });

  it('deve permitir selecionar foto e fazer upload ao criar membro', async () => {
    mockMutateAsyncCreate.mockResolvedValueOnce({ id: 'member-10', name: 'Lucas', role: 'member' });
    mockMutateAsyncUploadAvatar.mockResolvedValueOnce({ id: 'member-10', avatarUrl: '/uploads/avatars/lucas.png' });

    renderComponent({ open: true, onClose: mockOnClose });

    const nameInput = screen.getByLabelText('Nome');
    fireEvent.change(nameInput, { target: { value: 'Lucas' } });

    const fileInput = screen.getByTestId('avatar-file-input');
    const testFile = new File(['fake image content'], 'lucas.png', { type: 'image/png' });

    fireEvent.change(fileInput, { target: { files: [testFile] } });

    fireEvent.click(screen.getByRole('button', { name: /salvar/i }));

    await waitFor(() => {
      expect(mockMutateAsyncCreate).toHaveBeenCalledTimes(1);
      expect(mockMutateAsyncUploadAvatar).toHaveBeenCalledWith({
        id: 'member-10',
        file: testFile,
      });
      expect(mockOnClose).toHaveBeenCalledTimes(1);
    });
  });

  it('deve exibir mensagem de erro se o arquivo selecionado não for imagem suportada', () => {
    renderComponent({ open: true, onClose: mockOnClose });

    const fileInput = screen.getByTestId('avatar-file-input');
    const textFile = new File(['fake doc'], 'doc.pdf', { type: 'application/pdf' });

    fireEvent.change(fileInput, { target: { files: [textFile] } });

    expect(screen.getByText(/Formato inválido/i)).toBeDefined();
  });

  it('deve preencher os dados existentes e permitir edição de membro', async () => {
    mockMutateAsyncUpdate.mockResolvedValueOnce({ id: 'member-1', name: 'João Atualizado', role: 'member' });

    const existingMember = {
      id: 'member-1',
      familyId: 'fam-1',
      name: 'João',
      role: 'member' as const,
      avatarUrl: '/uploads/avatars/old.jpg',
      createdAt: new Date().toISOString(),
    };

    renderComponent({ open: true, onClose: mockOnClose, member: existingMember });

    const nameInput = screen.getByLabelText('Nome') as HTMLInputElement;
    expect(nameInput.value).toBe('João');

    fireEvent.change(nameInput, { target: { value: 'João Atualizado' } });
    fireEvent.click(screen.getByRole('button', { name: /salvar/i }));

    await waitFor(() => {
      expect(mockMutateAsyncUpdate).toHaveBeenCalledWith({
        id: 'member-1',
        data: {
          name: 'João Atualizado',
          role: 'member',
        },
      });
      expect(mockOnClose).toHaveBeenCalledTimes(1);
    });
  });

  it('deve permitir remover o avatar existente ao editar membro', async () => {
    mockMutateAsyncUpdate.mockResolvedValueOnce({ id: 'member-1', name: 'João', role: 'member' });
    mockMutateAsyncRemoveAvatar.mockResolvedValueOnce({ id: 'member-1', avatarUrl: null });

    const existingMember = {
      id: 'member-1',
      familyId: 'fam-1',
      name: 'João',
      role: 'member' as const,
      avatarUrl: '/uploads/avatars/old.jpg',
      createdAt: new Date().toISOString(),
    };

    renderComponent({ open: true, onClose: mockOnClose, member: existingMember });

    // Clica no botão remover avatar
    const removeBtn = screen.getByRole('button', { name: /remover/i });
    fireEvent.click(removeBtn);

    // Salva o formulário
    fireEvent.click(screen.getByRole('button', { name: /salvar/i }));

    await waitFor(() => {
      expect(mockMutateAsyncUpdate).toHaveBeenCalledTimes(1);
      expect(mockMutateAsyncRemoveAvatar).toHaveBeenCalledWith('member-1');
      expect(mockOnClose).toHaveBeenCalledTimes(1);
    });
  });

  it('deve fechar o modal ao clicar no botão Cancelar', () => {
    renderComponent({ open: true, onClose: mockOnClose });

    fireEvent.click(screen.getByRole('button', { name: /cancelar/i }));
    expect(mockOnClose).toHaveBeenCalledTimes(1);
  });
});
