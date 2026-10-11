// @vitest-environment jsdom
import { render, screen, cleanup, fireEvent } from '@testing-library/react';
import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { FamilySettingsPage } from './FamilySettingsPage';
import { BrowserRouter } from 'react-router-dom';
import * as familyHooks from '../features/family/hooks/useFamily';

vi.mock('../features/family/hooks/useFamily', () => {
  return {
    useFamily: vi.fn(),
    useDeleteMember: vi.fn(() => ({ mutate: vi.fn() })),
    useDeleteDependent: vi.fn(() => ({ mutate: vi.fn() })),
    useCreateMember: vi.fn(() => ({ mutateAsync: vi.fn(), isPending: false })),
    useUpdateMember: vi.fn(() => ({ mutateAsync: vi.fn(), isPending: false })),
    useUploadMemberAvatar: vi.fn(() => ({ mutateAsync: vi.fn(), isPending: false })),
    useRemoveMemberAvatar: vi.fn(() => ({ mutateAsync: vi.fn(), isPending: false })),
    useCreateDependent: vi.fn(() => ({ mutateAsync: vi.fn(), isPending: false })),
    useUpdateDependent: vi.fn(() => ({ mutateAsync: vi.fn(), isPending: false })),
    useUploadDependentAvatar: vi.fn(() => ({ mutateAsync: vi.fn(), isPending: false })),
    useRemoveDependentAvatar: vi.fn(() => ({ mutateAsync: vi.fn(), isPending: false })),
  };
});

vi.mock('../features/integrations/hooks/useHumanTrack', () => ({
  useHumanTrackConfig: vi.fn(() => ({ data: { enabled: false }, isLoading: false })),
  useSaveHumanTrackConfig: vi.fn(() => ({ mutate: vi.fn(), isPending: false })),
  useTestHumanTrack: vi.fn(() => ({ mutate: vi.fn(), isPending: false })),
}));


describe('FamilySettingsPage', () => {
  let queryClient: QueryClient;

  beforeEach(() => {
    queryClient = new QueryClient({
      defaultOptions: { queries: { retry: false } },
    });
  });

  afterEach(() => {
    cleanup();
  });

  const renderComponent = () => {
    return render(
      <QueryClientProvider client={queryClient}>
        <BrowserRouter>
          <FamilySettingsPage />
        </BrowserRouter>
      </QueryClientProvider>
    );
  };

  it('deve renderizar o cabeçalho e a lista corretamente (estado de carregamento)', () => {
    vi.mocked(familyHooks.useFamily).mockReturnValue({
      data: undefined,
      isLoading: true,
      isError: false,
    } as any);

    renderComponent();

    expect(screen.getByText('Configurações da Família')).toBeTruthy();
    expect(screen.getByText('Carregando...')).toBeTruthy();
  });

  it('deve renderizar membros quando a API retorna dados', () => {
    vi.mocked(familyHooks.useFamily).mockReturnValue({
      data: {
        members: [{ id: '1', name: 'John Doe', role: 'admin' }],
        dependents: [],
      },
      isLoading: false,
      isError: false,
    } as any);

    renderComponent();

    expect(screen.getByText('John Doe')).toBeTruthy();
    expect(screen.getByText('Admin')).toBeTruthy();
  });

  it('deve renderizar dependentes quando a aba for trocada para Dependentes', () => {
    vi.mocked(familyHooks.useFamily).mockReturnValue({
      data: {
        members: [],
        dependents: [{ id: '2', name: 'Little Timmy', type: 'child' }],
      },
      isLoading: false,
      isError: false,
    } as any);

    renderComponent();
    
    // Simular o clique na aba de dependentes
    const dependentsTab = screen.getAllByRole('button', { name: /dependentes/i })[0];
    fireEvent.click(dependentsTab);

    expect(screen.getByText('Little Timmy')).toBeTruthy();
    expect(screen.getByText('Criança')).toBeTruthy();
  });
});
