// @vitest-environment jsdom
import { render, screen, fireEvent, cleanup } from '@testing-library/react';
import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { BrowserRouter } from 'react-router-dom';
import { HomeListsWidget } from './HomeListsWidget';
import * as useListsHooks from '../hooks/useLists';

vi.mock('../hooks/useLists', () => ({
  useLists: vi.fn(),
  useUpdateListItem: vi.fn(),
  useCreateListItem: vi.fn(),
  useUpdateList: vi.fn(),
}));

describe('HomeListsWidget', () => {
  const mockUpdateItemMutate = vi.fn();
  const mockCreateItemMutate = vi.fn();
  const mockUpdateListMutate = vi.fn();

  beforeEach(() => {
    vi.clearAllMocks();
    vi.mocked(useListsHooks.useUpdateListItem).mockReturnValue({
      mutate: mockUpdateItemMutate,
      isPending: false,
    } as any);
    vi.mocked(useListsHooks.useCreateListItem).mockReturnValue({
      mutate: mockCreateItemMutate,
      isPending: false,
    } as any);
    vi.mocked(useListsHooks.useUpdateList).mockReturnValue({
      mutate: mockUpdateListMutate,
      isPending: false,
    } as any);
  });

  afterEach(() => {
    cleanup();
  });

  it('renderiza múltiplas listas com isFeatured: true empilhadas', () => {
    vi.mocked(useListsHooks.useLists).mockReturnValue({
      isLoading: false,
      data: [
        {
          id: 'list-1',
          userId: 'u1',
          title: 'Mercado Semanal',
          category: 'Compras',
          visibility: 'personal',
          notes: '',
          isFeatured: true,
          isArchived: false,
          createdAt: '2026-10-01T00:00:00Z',
          updatedAt: '2026-10-01T00:00:00Z',
          items: [
            {
              id: 'item-1',
              listId: 'list-1',
              userId: 'u1',
              body: 'Azeite',
              checked: false,
              sortOrder: 1,
              createdAt: '2026-10-01T00:00:00Z',
              updatedAt: '2026-10-01T00:00:00Z',
            },
          ],
        },
        {
          id: 'list-2',
          userId: 'u1',
          title: 'Farmácia',
          category: 'Saúde',
          visibility: 'personal',
          notes: '',
          isFeatured: true,
          isArchived: false,
          createdAt: '2026-10-01T00:00:00Z',
          updatedAt: '2026-10-01T00:00:00Z',
          items: [
            {
              id: 'item-2',
              listId: 'list-2',
              userId: 'u1',
              body: 'Vitamina D',
              checked: false,
              sortOrder: 1,
              createdAt: '2026-10-01T00:00:00Z',
              updatedAt: '2026-10-01T00:00:00Z',
            },
          ],
        },
        {
          id: 'list-3',
          userId: 'u1',
          title: 'Não Fixada',
          visibility: 'personal',
          notes: '',
          isFeatured: false,
          isArchived: false,
          createdAt: '2026-10-01T00:00:00Z',
          updatedAt: '2026-10-01T00:00:00Z',
          items: [],
        },
      ],
    } as any);

    render(
      <BrowserRouter>
        <HomeListsWidget />
      </BrowserRouter>,
    );

    expect(screen.getByTestId('home-list-card-list-1')).toBeTruthy();
    expect(screen.getByTestId('home-list-card-list-2')).toBeTruthy();
    expect(screen.queryByTestId('home-list-card-list-3')).toBeNull();
    expect(screen.getByText('Mercado Semanal')).toBeTruthy();
    expect(screen.getByText('Farmácia')).toBeTruthy();
  });

  it('usa fallback para a primeira lista quando nenhuma está marcada como isFeatured', () => {
    vi.mocked(useListsHooks.useLists).mockReturnValue({
      isLoading: false,
      data: [
        {
          id: 'list-fallback',
          userId: 'u1',
          title: 'Lista Padrão',
          visibility: 'personal',
          notes: '',
          isFeatured: false,
          isArchived: false,
          createdAt: '2026-10-01T00:00:00Z',
          updatedAt: '2026-10-01T00:00:00Z',
          items: [],
        },
      ],
    } as any);

    render(
      <BrowserRouter>
        <HomeListsWidget />
      </BrowserRouter>,
    );

    expect(screen.getByTestId('home-list-card-list-fallback')).toBeTruthy();
    expect(screen.getByText('Lista Padrão')).toBeTruthy();
  });

  it('permite desafixar uma lista diretamente pelo card na Home', () => {
    vi.mocked(useListsHooks.useLists).mockReturnValue({
      isLoading: false,
      data: [
        {
          id: 'list-1',
          userId: 'u1',
          title: 'Mercado Semanal',
          visibility: 'personal',
          notes: '',
          isFeatured: true,
          isArchived: false,
          createdAt: '2026-10-01T00:00:00Z',
          updatedAt: '2026-10-01T00:00:00Z',
          items: [],
        },
      ],
    } as any);

    render(
      <BrowserRouter>
        <HomeListsWidget />
      </BrowserRouter>,
    );

    const unpinBtn = screen.getByLabelText('Desafixar Mercado Semanal da Home');
    fireEvent.click(unpinBtn);

    expect(mockUpdateListMutate).toHaveBeenCalledWith({
      id: 'list-1',
      input: { isFeatured: false },
    });
  });
});
