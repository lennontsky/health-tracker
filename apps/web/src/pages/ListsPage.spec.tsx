// @vitest-environment jsdom
import { render, screen, cleanup, fireEvent } from '@testing-library/react';
import { describe, it, expect, vi, afterEach, beforeEach } from 'vitest';
import { ListsPage } from './ListsPage';
import type { ListResponse, CalendarEvent } from '@health-tracker/shared';

const mockUseLists = vi.fn();
const mockUseEvent = vi.fn();

vi.mock('../features/lists/hooks/useLists', () => ({
  useLists: () => mockUseLists(),
  useCreateList: () => ({ mutate: vi.fn(), isPending: false }),
  useUpdateList: () => ({ mutate: vi.fn(), isPending: false }),
  useDeleteList: () => ({ mutate: vi.fn(), isPending: false }),
  useCreateListItem: () => ({ mutate: vi.fn(), isPending: false }),
  useUpdateListItem: () => ({ mutate: vi.fn(), isPending: false }),
  useDeleteListItem: () => ({ mutate: vi.fn(), isPending: false }),
}));

vi.mock('../hooks/use-calendar', () => ({
  useEvent: (id: string | null) => mockUseEvent(id),
}));

vi.mock('../components/calendar/EventDetailPopover', () => ({
  EventDetailPopover: ({
    open,
    item,
    onClose,
    onEditEvent,
  }: {
    open: boolean;
    item: any;
    onClose: () => void;
    onEditEvent: (item: any) => void;
  }) => {
    if (!open || !item) return null;
    return (
      <div data-testid="mock-event-detail-popover">
        <span>Detalhe: {item.title}</span>
        <button type="button" onClick={onClose}>
          Fechar Popover
        </button>
        <button type="button" onClick={() => onEditEvent(item)}>
          Editar do Popover
        </button>
      </div>
    );
  },
}));

vi.mock('../components/calendar/EventFormModal', () => ({
  EventFormModal: ({ open, onClose, itemToEdit }: any) => {
    if (!open) return null;
    return (
      <div data-testid="mock-event-form-modal">
        <span>Editando Evento: {itemToEdit?.title}</span>
        <button type="button" onClick={onClose}>
          Fechar Modal Evento
        </button>
      </div>
    );
  },
}));

vi.mock('../features/lists/components/ListFormModal', () => ({
  ListFormModal: ({ isOpen }: any) => {
    if (!isOpen) return null;
    return <div data-testid="mock-list-form-modal">Modal Lista</div>;
  },
}));

describe('ListsPage', () => {
  afterEach(() => {
    cleanup();
    vi.clearAllMocks();
  });

  const mockListWithEvent: ListResponse = {
    id: 'list-1',
    userId: 'user-1',
    title: 'Mala de Viagem',
    visibility: 'personal',
    notes: 'Documentos e roupas',
    isFeatured: false,
    isArchived: false,
    createdAt: '2026-10-01T00:00:00.000Z',
    updatedAt: '2026-10-01T00:00:00.000Z',
    eventId: 'evt-123',
    event: {
      id: 'evt-123',
      title: 'Viagem Florianópolis',
      startTime: '2026-12-01T08:00:00.000Z',
      endTime: '2026-12-05T18:00:00.000Z',
      isAllDay: true,
    },
    items: [],
  };

  const mockLoadedEvent: CalendarEvent = {
    id: 'evt-123',
    userId: 'user-1',
    title: 'Viagem Florianópolis',
    description: 'Voo saindo de Confins',
    location: 'Florianópolis, SC',
    startTime: '2026-12-01T08:00:00.000Z',
    endTime: '2026-12-05T18:00:00.000Z',
    isAllDay: true,
    tagId: null,
    createdAt: '2026-10-01T00:00:00.000Z',
  };

  beforeEach(() => {
    mockUseLists.mockReturnValue({
      data: [mockListWithEvent],
      isLoading: false,
    });
    mockUseEvent.mockImplementation((id: string | null) => {
      if (id === 'evt-123') {
        return { data: mockLoadedEvent, isLoading: false };
      }
      return { data: undefined, isLoading: false };
    });
  });

  it('deve renderizar a página de listas com o card e badge do evento vinculado', () => {
    render(<ListsPage />);

    expect(screen.getByText('Listas Personalizadas')).toBeTruthy();
    expect(screen.getByText('Mala de Viagem')).toBeTruthy();

    const badge = screen.getByTestId('linked-event-badge');
    expect(badge).toBeTruthy();
    expect(badge.textContent).toContain('Viagem Florianópolis');
    expect(screen.queryByTestId('mock-event-detail-popover')).toBeNull();
  });

  it('deve abrir o EventDetailPopover ao clicar na badge do evento vinculado', () => {
    render(<ListsPage />);

    const badge = screen.getByTestId('linked-event-badge');
    fireEvent.click(badge);

    expect(screen.getByTestId('mock-event-detail-popover')).toBeTruthy();
    expect(screen.getByText('Detalhe: Viagem Florianópolis')).toBeTruthy();
  });

  it('deve fechar o EventDetailPopover ao acionar onClose', () => {
    render(<ListsPage />);

    const badge = screen.getByTestId('linked-event-badge');
    fireEvent.click(badge);
    expect(screen.getByTestId('mock-event-detail-popover')).toBeTruthy();

    const closeBtn = screen.getByText('Fechar Popover');
    fireEvent.click(closeBtn);

    expect(screen.queryByTestId('mock-event-detail-popover')).toBeNull();
  });

  it('deve abrir o EventFormModal quando o usuário clica em editar no popover', () => {
    render(<ListsPage />);

    const badge = screen.getByTestId('linked-event-badge');
    fireEvent.click(badge);

    const editBtn = screen.getByText('Editar do Popover');
    fireEvent.click(editBtn);

    expect(screen.queryByTestId('mock-event-detail-popover')).toBeNull();
    expect(screen.getByTestId('mock-event-form-modal')).toBeTruthy();
    expect(screen.getByText('Editando Evento: Viagem Florianópolis')).toBeTruthy();

    const closeModalBtn = screen.getByText('Fechar Modal Evento');
    fireEvent.click(closeModalBtn);

    expect(screen.queryByTestId('mock-event-form-modal')).toBeNull();
  });

  it('deve filtrar as listas ao clicar nos chips de categoria', () => {
    const listWithCatA: ListResponse = {
      ...mockListWithEvent,
      id: 'list-cat-a',
      title: 'Lista de Viagem',
      category: 'Viagem',
    };
    const listWithCatB: ListResponse = {
      ...mockListWithEvent,
      id: 'list-cat-b',
      title: 'Lista de Supermercado',
      category: 'Compras',
    };
    const listUncategorized: ListResponse = {
      ...mockListWithEvent,
      id: 'list-no-cat',
      title: 'Ideias Aleatórias',
      category: null,
    };

    mockUseLists.mockReturnValue({
      data: [listWithCatA, listWithCatB, listUncategorized],
      isLoading: false,
    });

    render(<ListsPage />);

    expect(screen.getByText('Lista de Viagem')).toBeTruthy();
    expect(screen.getByText('Lista de Supermercado')).toBeTruthy();
    expect(screen.getByText('Ideias Aleatórias')).toBeTruthy();

    const categoryBar = screen.getByTestId('category-filter-bar');
    expect(categoryBar).toBeTruthy();

    // Filtrar por Compras
    const comprasChip = screen.getByRole('button', { name: 'Compras' });
    fireEvent.click(comprasChip);

    expect(screen.queryByText('Lista de Viagem')).toBeNull();
    expect(screen.getByText('Lista de Supermercado')).toBeTruthy();
    expect(screen.queryByText('Ideias Aleatórias')).toBeNull();

    // Filtrar por Sem categoria
    const uncategorizedChip = screen.getByRole('button', { name: 'Sem categoria' });
    fireEvent.click(uncategorizedChip);

    expect(screen.queryByText('Lista de Viagem')).toBeNull();
    expect(screen.queryByText('Lista de Supermercado')).toBeNull();
    expect(screen.getByText('Ideias Aleatórias')).toBeTruthy();

    // Voltar para Todas
    const todasChip = screen.getByRole('button', { name: 'Todas' });
    fireEvent.click(todasChip);

    expect(screen.getByText('Lista de Viagem')).toBeTruthy();
    expect(screen.getByText('Lista de Supermercado')).toBeTruthy();
    expect(screen.getByText('Ideias Aleatórias')).toBeTruthy();
  });
});
