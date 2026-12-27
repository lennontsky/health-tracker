// @vitest-environment jsdom
import { render, screen, cleanup, fireEvent, waitFor } from '@testing-library/react';
import { describe, it, expect, vi, afterEach } from 'vitest';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { EventDetailPopover } from './EventDetailPopover';
import type { CalendarFeedItem } from '@health-tracker/shared';
import * as financeApi from '../../features/finance/api/finance';

const mockNavigate = vi.fn();
vi.mock('react-router-dom', () => ({
  useNavigate: () => mockNavigate,
}));

const mockUpdateEventMutateAsync = vi.fn();
const mockUpdateAppointmentMutateAsync = vi.fn();

vi.mock('../../hooks/use-calendar', () => ({
  useDeleteEvent: () => ({ mutateAsync: vi.fn(), isPending: false }),
  useUpdateEvent: () => ({ mutateAsync: mockUpdateEventMutateAsync, isPending: false }),
}));

vi.mock('../../features/appointments/hooks/useAppointments', () => ({
  useDeleteAppointment: () => ({ mutateAsync: vi.fn(), isPending: false }),
  useUpdateAppointment: () => ({ mutateAsync: mockUpdateAppointmentMutateAsync, isPending: false }),
}));

vi.mock('../../features/family/hooks/useFamily', () => ({
  useFamily: () => ({
    data: {
      members: [{ id: 'm-1', name: 'Member B' }],
      dependents: [],
    },
    isLoading: false,
  }),
}));

vi.mock('../../features/finance/api/finance', () => ({
  payFinanceRecurringBill: vi.fn().mockResolvedValue({
    billId: 'b1',
    paidAmount: 12000,
    transaction: { id: 'tx-1' },
  }),
}));

export const mockUpdateListItem = vi.fn();
export const mockCreateList = vi.fn();
export const mockLinkedLists = [
  {
    id: 'list-123',
    userId: 'user-1',
    eventId: 'evt-normal-1',
    title: 'Mala de Praia',
    visibility: 'personal',
    notes: '',
    isFeatured: false,
    createdAt: '2026-10-01T00:00:00.000Z',
    updatedAt: '2026-10-01T00:00:00.000Z',
    items: [
      {
        id: 'item-1',
        listId: 'list-123',
        userId: 'user-1',
        body: 'Protetor Solar',
        checked: false,
        sortOrder: 1,
        createdAt: '2026-10-01T00:00:00.000Z',
        updatedAt: '2026-10-01T00:00:00.000Z',
      },
    ],
  },
];

vi.mock('../../features/lists/hooks/useLists', () => ({
  useEventLists: vi.fn(() => ({ data: mockLinkedLists, isLoading: false })),
  useUpdateListItem: () => ({ mutate: mockUpdateListItem, isPending: false }),
  useCreateList: () => ({ mutateAsync: mockCreateList, isPending: false }),
}));

function renderWithProviders(ui: React.ReactElement) {
  const queryClient = new QueryClient({
    defaultOptions: {
      queries: { retry: false },
      mutations: { retry: false },
    },
  });

  return render(
    <QueryClientProvider client={queryClient}>
      {ui}
    </QueryClientProvider>
  );
}

describe('EventDetailPopover', () => {
  afterEach(() => {
    cleanup();
    vi.clearAllMocks();
  });

  const mockEvent: CalendarFeedItem = {
    id: 'evt-1',
    type: 'event',
    title: 'Treino de Corrida',
    description: '5km no parque',
    location: 'Parque Central',
    startTime: '2026-10-10T08:00:00.000Z',
    endTime: '2026-10-10T09:00:00.000Z',
    isAllDay: false,
  };

  const mockAppointment: CalendarFeedItem = {
    id: 'apt-1',
    type: 'appointment',
    title: 'Cardiologia - Dr. Roberto',
    description: 'Checkup anual de rotina',
    location: 'Consultório / Clínica',
    startTime: '2026-10-12T14:00:00.000Z',
    endTime: '2026-10-12T15:00:00.000Z',
    isAllDay: false,
    status: 'scheduled',
  };

  const mockRecurringBillPending: CalendarFeedItem = {
    id: 'bill_b1_2026-10',
    type: 'recurring_bill',
    title: 'Internet Fibra',
    startTime: '2026-10-15T00:00:00.000Z',
    endTime: '2026-10-15T23:59:59.999Z',
    isAllDay: true,
    tag: {
      id: 't-servicos',
      name: 'Serviços',
      color: '#0ea5e9',
      isSystem: true,
      userId: 'u1',
      createdAt: '2026-01-01',
    },
    billDetails: {
      billId: 'b1',
      expectedAmount: 12000,
      dueDay: 15,
      status: 'pending',
      monthYear: '2026-10',
    },
  };

  const mockRecurringBillPaid: CalendarFeedItem = {
    id: 'bill_b2_2026-10',
    type: 'recurring_bill',
    title: 'Aluguel',
    startTime: '2026-10-10T00:00:00.000Z',
    endTime: '2026-10-10T23:59:59.999Z',
    isAllDay: true,
    tag: {
      id: 't-moradia',
      name: 'Moradia',
      color: '#6366f1',
      isSystem: true,
      userId: 'u1',
      createdAt: '2026-01-01',
    },
    billDetails: {
      billId: 'b2',
      expectedAmount: 250000,
      paidAmount: 250000,
      paidAt: '2026-10-09T15:00:00.000Z',
      paidTransactionId: 'tx-1',
      dueDay: 10,
      status: 'paid',
      monthYear: '2026-10',
    },
  };

  it('não deve renderizar quando open for false ou item for nulo', () => {
    const { container } = renderWithProviders(
      <EventDetailPopover
        item={null}
        open={false}
        onClose={vi.fn()}
        onEditEvent={vi.fn()}
      />
    );
    expect(container.firstChild).toBeNull();
  });

  it('deve renderizar botão "Duplicar" ao lado de "Editar" para eventos comuns', () => {
    renderWithProviders(
      <EventDetailPopover
        item={mockEvent}
        open={true}
        onClose={vi.fn()}
        onEditEvent={vi.fn()}
        onDuplicate={vi.fn()}
      />
    );

    expect(screen.getByText(/Treino de Corrida/)).toBeTruthy();
    expect(screen.getByRole('button', { name: /duplicar/i })).toBeTruthy();
    expect(screen.getByRole('button', { name: /editar/i })).toBeTruthy();
  });

  it('deve renderizar botão "Duplicar" ao lado de "Ver em Consultas" para consultas médicas', () => {
    renderWithProviders(
      <EventDetailPopover
        item={mockAppointment}
        open={true}
        onClose={vi.fn()}
        onEditEvent={vi.fn()}
        onDuplicate={vi.fn()}
      />
    );

    expect(screen.getByText(/Cardiologia - Dr. Roberto/)).toBeTruthy();
    expect(screen.getByRole('button', { name: /duplicar/i })).toBeTruthy();
    expect(screen.getByRole('button', { name: /ver em consultas/i })).toBeTruthy();
  });

  it('deve chamar onClose e onDuplicate com o item correto ao clicar em "Duplicar"', () => {
    const onClose = vi.fn();
    const onDuplicate = vi.fn();

    renderWithProviders(
      <EventDetailPopover
        item={mockEvent}
        open={true}
        onClose={onClose}
        onEditEvent={vi.fn()}
        onDuplicate={onDuplicate}
      />
    );

    const duplicateBtn = screen.getByRole('button', { name: /duplicar/i });
    fireEvent.click(duplicateBtn);

    expect(onClose).toHaveBeenCalledTimes(1);
    expect(onDuplicate).toHaveBeenCalledTimes(1);
    expect(onDuplicate).toHaveBeenCalledWith(mockEvent);
  });

  it('deve renderizar detalhes de exercício quando presentes', () => {
    const mockExerciseEvent: CalendarFeedItem = {
      id: 'evt-ex-1',
      type: 'event',
      title: 'Pilates Reformer',
      startTime: '2026-10-15T09:00:00.000Z',
      endTime: '2026-10-15T10:00:00.000Z',
      isAllDay: false,
      activityCategoryId: 'pilates',
      durationMinutes: 50,
      photoUrl: '/uploads/events/reformer.jpg',
    };

    renderWithProviders(
      <EventDetailPopover
        item={mockExerciseEvent}
        open={true}
        onClose={vi.fn()}
        onEditEvent={vi.fn()}
      />
    );

    expect(screen.getByText('Treino / Atividade Física')).toBeTruthy();
    expect(screen.getByText('Pilates')).toBeTruthy();
    expect(screen.getByText(/50 minutos/)).toBeTruthy();
    const img = screen.getByRole('img', { name: /foto do treino/i }) as HTMLImageElement;
    expect(img.getAttribute('src')).toBe('/uploads/events/reformer.jpg');
  });

  it('deve renderizar conta fixa com status Pendente e permitir ação rápida de quitação', async () => {
    renderWithProviders(
      <EventDetailPopover
        item={mockRecurringBillPending}
        open={true}
        onClose={vi.fn()}
        onEditEvent={vi.fn()}
      />
    );

    expect(screen.getByText('Internet Fibra')).toBeTruthy();
    expect(screen.getByText('Conta Fixa Recorrente')).toBeTruthy();
    expect(screen.getByText('Pendente')).toBeTruthy();
    expect(screen.getByText(/R\$\s*120,00/)).toBeTruthy();
    expect(screen.getByText('Quitação Rápida')).toBeTruthy();

    // Não deve exibir botão Duplicar nem Editar de evento
    expect(screen.queryByRole('button', { name: /duplicar/i })).toBeNull();
    expect(screen.queryByRole('button', { name: /editar/i })).toBeNull();

    // Botão de navegação para o financeiro
    expect(screen.getByRole('button', { name: /ver no módulo financeiro/i })).toBeTruthy();

    // Seletor de pagador deve ser um dropdown (<select>) com os membros da família
    const authorSelect = screen.getByTestId('bill-pay-author-select') as HTMLSelectElement;
    expect(authorSelect.tagName).toBe('SELECT');
    expect(authorSelect.value).toBe('Member B');

    // Confirmar quitação
    const payBtn = screen.getByRole('button', { name: /confirmar quitação/i });
    fireEvent.click(payBtn);

    await waitFor(() => {
      expect(financeApi.payFinanceRecurringBill).toHaveBeenCalledWith('b1', {
        actualAmount: 12000,
        authorName: 'Member B',
        paymentMethod: 'pix',
      });
      expect(screen.getByText('Conta quitada com sucesso!')).toBeTruthy();
    });
  });

  it('deve renderizar conta fixa Paga com detalhes do valor efetivo pago e link para financeiro', () => {
    const onClose = vi.fn();
    renderWithProviders(
      <EventDetailPopover
        item={mockRecurringBillPaid}
        open={true}
        onClose={onClose}
        onEditEvent={vi.fn()}
      />
    );

    expect(screen.getByText('Aluguel')).toBeTruthy();
    expect(screen.getByText('Pago')).toBeTruthy();
    expect(screen.getByText('Valor Efetivo Pago')).toBeTruthy();
    expect(screen.getAllByText(/R\$\s*2\.500,00/)).toHaveLength(2);
    expect(screen.getByText(/Quitado em:\s*09\/10\/2026/)).toBeTruthy();

    // Formulário de quitação não deve aparecer
    expect(screen.queryByText('Quitação Rápida')).toBeNull();

    // Clicar no botão para ir para o financeiro
    const finBtn = screen.getByRole('button', { name: /ver no módulo financeiro/i });
    fireEvent.click(finBtn);

    expect(onClose).toHaveBeenCalled();
    expect(mockNavigate).toHaveBeenCalledWith('/financeiro');
  });

  it('deve exibir o emoji no cabeçalho do popover de detalhes do evento', () => {
    const mockEventWithEmoji: CalendarFeedItem = {
      id: 'evt-popover-emoji',
      type: 'event',
      title: 'Tomar Antibiótico',
      emoji: '💊',
      startTime: '2026-10-15T09:00:00.000Z',
      endTime: '2026-10-15T09:15:00.000Z',
      isAllDay: false,
    };

    renderWithProviders(
      <EventDetailPopover
        item={mockEventWithEmoji}
        open={true}
        onClose={vi.fn()}
        onEditEvent={vi.fn()}
      />
    );

    const emojiElement = screen.getByTestId('event-detail-emoji');
    expect(emojiElement).toBeTruthy();
    expect(emojiElement.textContent).toBe('💊');
    expect(screen.getByText('Tomar Antibiótico')).toBeTruthy();
  });

  it('deve renderizar a seção de checklist vinculada com itens e permitir alternar checked', () => {
    renderWithProviders(
      <EventDetailPopover
        item={mockEvent}
        open={true}
        onClose={vi.fn()}
        onEditEvent={vi.fn()}
      />
    );

    expect(screen.getByText('Lista / Checklist Vinculada')).toBeTruthy();
    expect(screen.getByText('Mala de Praia')).toBeTruthy();
    expect(screen.getByText('Protetor Solar')).toBeTruthy();

    const checkbox = screen.getByRole('checkbox');
    expect((checkbox as HTMLInputElement).checked).toBe(false);

    fireEvent.click(checkbox);
    expect(mockUpdateListItem).toHaveBeenCalledWith({
      listId: 'list-123',
      itemId: 'item-1',
      input: { checked: true },
    });
  });

  it('deve navegar para /listas ao clicar em Abrir Lista', () => {
    const onClose = vi.fn();
    renderWithProviders(
      <EventDetailPopover
        item={mockEvent}
        open={true}
        onClose={onClose}
        onEditEvent={vi.fn()}
      />
    );

    const openListBtn = screen.getByRole('button', { name: /abrir lista/i });
    fireEvent.click(openListBtn);

    expect(onClose).toHaveBeenCalled();
    expect(mockNavigate).toHaveBeenCalledWith('/listas');
  });

  it('deve usar updateAppointmentMutation ao editar horário de consulta médica recorrente com escopo', async () => {
    mockUpdateAppointmentMutateAsync.mockResolvedValueOnce({});
    const onClose = vi.fn();
    const recurringAppointment: CalendarFeedItem = {
      ...mockAppointment,
      id: 'apt-rec-1_occ_2',
      isRecurring: true,
    };

    renderWithProviders(
      <EventDetailPopover
        item={recurringAppointment}
        open={true}
        onClose={onClose}
        onEditEvent={vi.fn()}
      />
    );

    fireEvent.click(screen.getByRole('button', { name: /ajustar horário/i }));
    fireEvent.click(screen.getByRole('button', { name: /^salvar$/i }));

    expect(screen.getByText('Ajustar horário da consulta recorrente')).toBeTruthy();

    fireEvent.click(screen.getByText('Este e todos os seguintes'));
    const saveButtons = screen.getAllByRole('button', { name: /^salvar$/i });
    fireEvent.click(saveButtons[saveButtons.length - 1]);

    await waitFor(() => {
      expect(mockUpdateAppointmentMutateAsync).toHaveBeenCalledTimes(1);
    });

    expect(mockUpdateAppointmentMutateAsync).toHaveBeenCalledWith({
      id: 'apt-rec-1',
      input: {
        appointmentAt: expect.any(String),
        endTime: expect.any(String),
      },
      scope: 'future',
    });
    expect(mockUpdateEventMutateAsync).not.toHaveBeenCalled();
    expect(onClose).toHaveBeenCalledTimes(1);
  });

  it('deve continuar usando updateEventMutation ao editar horário de evento recorrente com escopo', async () => {
    mockUpdateEventMutateAsync.mockResolvedValueOnce({});
    const onClose = vi.fn();
    const recurringEvent: CalendarFeedItem = {
      ...mockEvent,
      id: 'evt-rec-1_occ_3',
      isRecurring: true,
    };

    renderWithProviders(
      <EventDetailPopover
        item={recurringEvent}
        open={true}
        onClose={onClose}
        onEditEvent={vi.fn()}
      />
    );

    fireEvent.click(screen.getByRole('button', { name: /ajustar horário/i }));
    fireEvent.click(screen.getByRole('button', { name: /^salvar$/i }));

    expect(screen.getByText('Ajustar horário do evento recorrente')).toBeTruthy();

    fireEvent.click(screen.getByText('Este e todos os seguintes'));
    const saveButtons = screen.getAllByRole('button', { name: /^salvar$/i });
    fireEvent.click(saveButtons[saveButtons.length - 1]);

    await waitFor(() => {
      expect(mockUpdateEventMutateAsync).toHaveBeenCalledTimes(1);
    });

    expect(mockUpdateEventMutateAsync).toHaveBeenCalledWith({
      id: 'evt-rec-1',
      input: {
        startTime: expect.any(String),
        endTime: expect.any(String),
      },
      scope: 'future',
    });
    expect(mockUpdateAppointmentMutateAsync).not.toHaveBeenCalled();
    expect(onClose).toHaveBeenCalledTimes(1);
  });
});
