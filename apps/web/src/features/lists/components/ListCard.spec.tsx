// @vitest-environment jsdom
import { render, screen, cleanup, fireEvent } from '@testing-library/react';
import { describe, it, expect, vi, afterEach } from 'vitest';
import { ListCard } from './ListCard';
import type { ListResponse } from '@health-tracker/shared';

const mockCreateItem = vi.fn();
const mockUpdateItem = vi.fn();
const mockDeleteItem = vi.fn();
const mockUpdateList = vi.fn();

vi.mock('../hooks/useLists', () => ({
  useCreateListItem: () => ({ mutate: mockCreateItem, isPending: false }),
  useUpdateListItem: () => ({ mutate: mockUpdateItem, isPending: false }),
  useDeleteListItem: () => ({ mutate: mockDeleteItem, isPending: false }),
  useUpdateList: () => ({ mutate: mockUpdateList, isPending: false }),
}));

describe('ListCard', () => {
  afterEach(() => {
    cleanup();
    vi.clearAllMocks();
  });

  const baseList: ListResponse = {
    id: 'list-1',
    userId: 'user-1',
    title: 'Lista de Compras',
    visibility: 'personal',
    notes: 'Anotações gerais',
    isFeatured: false,
    isArchived: false,
    createdAt: '2026-10-01T00:00:00.000Z',
    updatedAt: '2026-10-01T00:00:00.000Z',
    items: [
      {
        id: 'item-1',
        listId: 'list-1',
        userId: 'user-1',
        body: 'Café',
        checked: false,
        sortOrder: 1,
        createdAt: '2026-10-01T00:00:00.000Z',
        updatedAt: '2026-10-01T00:00:00.000Z',
      },
    ],
  };

  it('deve renderizar o título da lista e itens sem badge de evento quando não houver evento vinculado', () => {
    render(
      <ListCard
        list={baseList}
        onEdit={vi.fn()}
        onDelete={vi.fn()}
      />
    );

    expect(screen.getByText('Lista de Compras')).toBeTruthy();
    expect(screen.getByText('Café')).toBeTruthy();
    expect(screen.queryByTestId('linked-event-badge')).toBeNull();
    expect(screen.queryByTestId('category-badge')).toBeNull();
  });

  it('deve renderizar a tag de categoria quando a lista possuir categoria definida', () => {
    const listWithCategory: ListResponse = {
      ...baseList,
      category: 'Supermercado',
    };

    render(
      <ListCard
        list={listWithCategory}
        onEdit={vi.fn()}
        onDelete={vi.fn()}
      />
    );

    const categoryBadge = screen.getByTestId('category-badge');
    expect(categoryBadge).toBeTruthy();
    expect(categoryBadge.textContent).toBe('Supermercado');
  });

  it('deve renderizar a badge contextual interativa quando a lista estiver vinculada a um evento', () => {
    const listWithEvent: ListResponse = {
      ...baseList,
      eventId: 'evt-praia-1',
      event: {
        id: 'evt-praia-1',
        title: 'Viagem de Praia',
        startTime: '2026-11-15T10:00:00.000Z',
        endTime: '2026-11-20T18:00:00.000Z',
        isAllDay: true,
      },
    };

    const handleOpenEvent = vi.fn();

    render(
      <ListCard
        list={listWithEvent}
        onEdit={vi.fn()}
        onDelete={vi.fn()}
        onOpenEvent={handleOpenEvent}
      />
    );

    const badge = screen.getByTestId('linked-event-badge');
    expect(badge).toBeTruthy();
    expect(badge.tagName.toLowerCase()).toBe('button');
    expect(badge.textContent).toContain('Viagem de Praia');
    expect(badge.textContent).toContain('15/11/2026');

    fireEvent.click(badge);
    expect(handleOpenEvent).toHaveBeenCalledTimes(1);
    expect(handleOpenEvent).toHaveBeenCalledWith('evt-praia-1');
  });

  it('deve alternar status do item ao clicar no botão de toggle', () => {
    render(
      <ListCard
        list={baseList}
        onEdit={vi.fn()}
        onDelete={vi.fn()}
      />
    );

    const toggleBtn = screen.getByRole('button', { name: /café/i });
    fireEvent.click(toggleBtn);

    expect(mockUpdateItem).toHaveBeenCalledWith(
      {
        listId: 'list-1',
        itemId: 'item-1',
        input: { checked: true },
      },
      expect.objectContaining({ onSuccess: expect.any(Function) }),
    );
  });

  it('deve renderizar botão de arquivar lista ativa e disparar updateList ao clicar', () => {
    render(<ListCard list={baseList} onEdit={vi.fn()} onDelete={vi.fn()} />);

    const archiveBtn = screen.getByRole('button', { name: /arquivar lista/i });
    expect(archiveBtn).toBeTruthy();
    expect(screen.queryByTestId('archived-badge')).toBeNull();

    fireEvent.click(archiveBtn);
    expect(mockUpdateList).toHaveBeenCalledWith({
      id: 'list-1',
      input: { isArchived: true },
    });
  });

  it('deve renderizar badge de arquivada e botão de desarquivar quando a lista estiver arquivada', () => {
    const archivedList: ListResponse = {
      ...baseList,
      id: 'list-archived',
      title: 'Lista Concluída',
      isArchived: true,
    };

    render(<ListCard list={archivedList} onEdit={vi.fn()} onDelete={vi.fn()} />);

    expect(screen.getByTestId('archived-badge')).toBeTruthy();
    const unarchiveBtn = screen.getByRole('button', { name: /desarquivar lista/i });
    expect(unarchiveBtn).toBeTruthy();

    fireEvent.click(unarchiveBtn);
    expect(mockUpdateList).toHaveBeenCalledWith({
      id: 'list-archived',
      input: { isArchived: false },
    });
  });
});
