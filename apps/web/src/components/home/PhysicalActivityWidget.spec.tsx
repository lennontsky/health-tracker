// @vitest-environment jsdom
import { render, screen, fireEvent, cleanup } from '@testing-library/react';
import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { PhysicalActivityWidget } from './PhysicalActivityWidget';
import * as calendarHooks from '../../hooks/use-calendar';

vi.mock('../../hooks/use-calendar', () => ({
  usePhysicalActivitiesFeed: vi.fn(),
  useWeeklyPhysicalActivityFrequency: vi.fn(),
  useAddActivityReaction: vi.fn(),
  useRemoveActivityReaction: vi.fn(),
}));

describe('PhysicalActivityWidget', () => {
  let queryClient: QueryClient;

  const mockAddReaction = vi.fn();
  const mockRemoveReaction = vi.fn();

  beforeEach(() => {
    queryClient = new QueryClient({
      defaultOptions: { queries: { retry: false } },
    });
    vi.clearAllMocks();

    vi.mocked(calendarHooks.useAddActivityReaction).mockReturnValue({
      mutate: mockAddReaction,
    } as any);

    vi.mocked(calendarHooks.useRemoveActivityReaction).mockReturnValue({
      mutate: mockRemoveReaction,
    } as any);
  });

  afterEach(() => {
    cleanup();
  });

  const renderWidget = (props = {}) => {
    return render(
      <QueryClientProvider client={queryClient}>
        <PhysicalActivityWidget {...props} />
      </QueryClientProvider>,
    );
  };

  it('deve renderizar estado vazio com botão de registro quando não houver treinos', () => {
    vi.mocked(calendarHooks.usePhysicalActivitiesFeed).mockReturnValue({
      data: [],
      isLoading: false,
    } as any);

    vi.mocked(calendarHooks.useWeeklyPhysicalActivityFrequency).mockReturnValue({
      data: null,
      isLoading: false,
    } as any);

    const onOpenNewActivity = vi.fn();
    renderWidget({ onOpenNewActivity });

    expect(screen.getByText('Mural de Atividades da Família')).toBeTruthy();
    expect(screen.getByText('Nenhuma atividade física registrada recentemente')).toBeTruthy();

    const regBtn = screen.getByText('Registrar Treino');
    fireEvent.click(regBtn);
    expect(onOpenNewActivity).toHaveBeenCalled();
  });

  it('deve renderizar posts polaroid e disparar reações com emoji', () => {
    const mockPost = {
      id: 'event-1',
      eventId: 'event-1',
      userId: 'user-1',
      userName: 'Member B',
      userAvatarUrl: null,
      title: 'Pilates no Estúdio',
      description: 'Treino de flexibilidade e core',
      activityCategoryId: 'pilates',
      activityCategoryLabel: 'Pilates',
      durationMinutes: 50,
      photoUrl: '/uploads/events/pilates.jpg',
      startTime: '2026-10-10T10:00:00.000Z',
      endTime: '2026-10-10T10:50:00.000Z',
      isAllDay: false,
      isRecurring: true,
      createdAt: '2026-10-10T09:00:00.000Z',
      reactions: [
        {
          id: 'react-1',
          eventId: 'event-1',
          userId: 'user-2',
          userName: 'Member C',
          userAvatarUrl: null,
          emoji: '🔥',
          createdAt: '2026-10-10T10:30:00.000Z',
        },
      ],
    };

    vi.mocked(calendarHooks.usePhysicalActivitiesFeed).mockReturnValue({
      data: [mockPost],
      isLoading: false,
    } as any);

    vi.mocked(calendarHooks.useWeeklyPhysicalActivityFrequency).mockReturnValue({
      data: {
        weekNumber: 41,
        weekLabel: 'Semana 41',
        startDate: '2026-10-04',
        endDate: '2026-10-10',
        days: [
          { date: '2026-10-04', dayOfWeek: 0, dayLabel: 'D', status: 'none' },
          { date: '2026-10-05', dayOfWeek: 1, dayLabel: 'S', status: 'completed', eventTitle: 'Pilates' },
          { date: '2026-10-06', dayOfWeek: 2, dayLabel: 'T', status: 'missed' },
        ],
      },
      isLoading: false,
    } as any);

    const onOpenRetroactiveRegister = vi.fn();
    renderWidget({ onOpenRetroactiveRegister });

    expect(screen.getByText('Pilates no Estúdio')).toBeTruthy();
    expect(screen.getByText('50 min')).toBeTruthy();
    expect(screen.getByText('Treino de flexibilidade e core')).toBeTruthy();

    // Reação de Member C exibida
    expect(screen.getByTestId('post-reactions-list')).toBeTruthy();
    expect(screen.getAllByText('🔥').length).toBeGreaterThan(0);

    // Hover no card polaroid
    const card = screen.getByTestId('polaroid-card-event-1');
    fireEvent.mouseEnter(card);

    // Clica para adicionar reação 💪
    const clapBtn = screen.getByTitle('Reagir com 💪');
    fireEvent.click(clapBtn);
    expect(mockAddReaction).toHaveBeenCalledWith({ eventId: 'event-1', emoji: '💪' });

    // Clica na bolinha de status "missed" da frequência semanal
    const missedBtn = screen.getByLabelText('Dia T - missed');
    fireEvent.click(missedBtn);
    expect(onOpenRetroactiveRegister).toHaveBeenCalledWith('2026-10-06');
  });

  it('deve disparar onEditActivity ao clicar no botão de editar do card polaroid', () => {
    const mockPost = {
      id: 'event-1',
      eventId: 'event-1',
      userId: 'user-1',
      userName: 'Member B',
      title: 'Pilates',
      activityCategoryLabel: 'Pilates',
      startTime: '2026-10-10T10:00:00.000Z',
      endTime: '2026-10-10T11:00:00.000Z',
      isAllDay: false,
      isRecurring: false,
      createdAt: '2026-10-10T09:00:00.000Z',
      reactions: [],
    };

    vi.mocked(calendarHooks.usePhysicalActivitiesFeed).mockReturnValue({
      data: [mockPost],
      isLoading: false,
    } as any);

    vi.mocked(calendarHooks.useWeeklyPhysicalActivityFrequency).mockReturnValue({
      data: null,
      isLoading: false,
    } as any);

    const onEditActivity = vi.fn();
    renderWidget({ onEditActivity });

    const editBtn = screen.getByRole('button', { name: 'Editar atividade' });
    fireEvent.click(editBtn);

    expect(onEditActivity).toHaveBeenCalledWith(mockPost);
  });

  it('deve exibir painel de confirmação ao clicar em excluir e disparar onDeleteActivity apenas após confirmar', () => {
    const mockPost = {
      id: 'event-1',
      eventId: 'event-1',
      userId: 'user-1',
      userName: 'Member B',
      title: 'Pilates',
      activityCategoryLabel: 'Pilates',
      startTime: '2026-10-10T10:00:00.000Z',
      endTime: '2026-10-10T11:00:00.000Z',
      isAllDay: false,
      isRecurring: false,
      createdAt: '2026-10-10T09:00:00.000Z',
      reactions: [],
    };

    vi.mocked(calendarHooks.usePhysicalActivitiesFeed).mockReturnValue({
      data: [mockPost],
      isLoading: false,
    } as any);

    vi.mocked(calendarHooks.useWeeklyPhysicalActivityFrequency).mockReturnValue({
      data: null,
      isLoading: false,
    } as any);

    const onDeleteActivity = vi.fn();
    renderWidget({ onDeleteActivity });

    const deleteBtn = screen.getByRole('button', { name: 'Excluir atividade' });
    fireEvent.click(deleteBtn);

    // Painel de confirmação deve aparecer antes de excluir
    expect(screen.getByTestId('delete-confirm-panel-event-1')).toBeTruthy();
    expect(onDeleteActivity).not.toHaveBeenCalled();

    // Testa cancelamento
    const cancelBtn = screen.getByRole('button', { name: 'Cancelar' });
    fireEvent.click(cancelBtn);
    expect(screen.queryByTestId('delete-confirm-panel-event-1')).toBeNull();

    // Reabre e confirma exclusão
    fireEvent.click(deleteBtn);
    const confirmBtn = screen.getByRole('button', { name: 'Confirmar exclusão' });
    fireEvent.click(confirmBtn);

    expect(onDeleteActivity).toHaveBeenCalledWith(mockPost);
  });

  it('deve exibir postagens de diferentes membros da família mantendo nome e avatar corretos de cada autor', () => {
    const familyPosts = [
      {
        id: 'event-member-a',
        eventId: 'event-member-a',
        userId: 'user-1',
        userName: 'Member A',
        userAvatarUrl: '/uploads/avatars/member-a.jpg',
        subjectId: null,
        subjectName: null,
        subjectAvatarUrl: null,
        title: 'Pilates',
        activityCategoryLabel: 'Pilates',
        photoUrl: '/uploads/events/member-a-pilates.jpg',
        startTime: '2026-10-10T10:00:00.000Z',
        endTime: '2026-10-10T11:00:00.000Z',
        isAllDay: false,
        isRecurring: false,
        createdAt: '2026-10-10T09:00:00.000Z',
        reactions: [],
      },
      {
        id: 'event-member-c',
        eventId: 'event-member-c',
        userId: 'user-1',
        userName: 'Member A',
        userAvatarUrl: '/uploads/avatars/member-a.jpg',
        subjectId: 'user-2',
        subjectName: 'Member C',
        subjectAvatarUrl: null,
        title: 'Musculação',
        activityCategoryLabel: 'Musculação',
        photoUrl: '/uploads/events/member-c-gym.jpg',
        startTime: '2026-10-10T12:00:00.000Z',
        endTime: '2026-10-10T13:00:00.000Z',
        isAllDay: false,
        isRecurring: false,
        createdAt: '2026-10-10T11:00:00.000Z',
        reactions: [],
      },
    ];

    vi.mocked(calendarHooks.usePhysicalActivitiesFeed).mockReturnValue({
      data: familyPosts,
      isLoading: false,
    } as any);

    vi.mocked(calendarHooks.useWeeklyPhysicalActivityFrequency).mockReturnValue({
      data: null,
      isLoading: false,
    } as any);

    renderWidget();

    expect(screen.getByText('Member A')).toBeTruthy();
    expect(screen.getByText('Member C')).toBeTruthy();

    // O avatar de Member A deve usar sua foto, mas o de Member C (sem foto própria) não deve herdar a foto de Member A
    const memberAAvatarImg = screen.getByAltText('Member A') as HTMLImageElement;
    expect(memberAAvatarImg.getAttribute('src')).toBe('/uploads/avatars/member-a.jpg');
    expect(screen.queryByAltText('Member C')).toBeNull();
  });

  it('deve renderizar layout Polaroid sem foto com proporção aspect-[4/3] e permitir navegar entre semanas indicando dias esperados (scheduled)', () => {
    const postWithoutPhoto = {
      id: 'event-no-photo',
      eventId: 'event-no-photo',
      userId: 'user-1',
      userName: 'Member A',
      title: 'Musculação',
      activityCategoryLabel: 'Musculação',
      durationMinutes: 45,
      photoUrl: null,
      startTime: '2026-10-12T10:00:00.000Z',
      endTime: '2026-10-12T10:45:00.000Z',
      isAllDay: false,
      isRecurring: false,
      createdAt: '2026-10-12T09:00:00.000Z',
      reactions: [],
    };

    vi.mocked(calendarHooks.usePhysicalActivitiesFeed).mockReturnValue({
      data: [postWithoutPhoto],
      isLoading: false,
    } as any);

    vi.mocked(calendarHooks.useWeeklyPhysicalActivityFrequency).mockReturnValue({
      data: {
        weekNumber: 42,
        weekLabel: 'Semana 42',
        startDate: '2026-10-11',
        endDate: '2026-10-17',
        days: [
          { date: '2026-10-11', dayOfWeek: 0, dayLabel: 'D', status: 'none' },
          { date: '2026-10-12', dayOfWeek: 1, dayLabel: 'S', status: 'completed', eventTitle: 'Musculação' },
          { date: '2026-10-14', dayOfWeek: 3, dayLabel: 'Q', status: 'scheduled', eventTitle: 'Pilates' },
        ],
      },
      isLoading: false,
    } as any);

    renderWidget();

    // Verifica placeholder Polaroid sem foto com aspect-[4/3] e badge de duração
    const placeholder = screen.getByTestId('polaroid-placeholder-event-no-photo');
    expect(placeholder).toBeTruthy();
    expect(placeholder.className).toContain('aspect-[4/3]');
    expect(screen.getByText('45 min')).toBeTruthy();

    // Verifica indicador de dia esperado (scheduled) com estilo distinto
    const scheduledDay = screen.getByLabelText('Dia Q - scheduled');
    expect(scheduledDay).toBeTruthy();
    expect(scheduledDay.getAttribute('title')).toContain('Exercício esperado (Pilates)');

    // Navega para semana anterior e próxima semana
    const prevWeekBtn = screen.getByRole('button', { name: 'Semana anterior' });
    fireEvent.click(prevWeekBtn);
    expect(calendarHooks.useWeeklyPhysicalActivityFrequency).toHaveBeenLastCalledWith(
      expect.stringMatching(/^\d{4}-\d{2}-\d{2}$/),
    );

    const nextWeekBtn = screen.getByRole('button', { name: 'Próxima semana' });
    fireEvent.click(nextWeekBtn);
    expect(calendarHooks.useWeeklyPhysicalActivityFrequency).toHaveBeenLastCalledWith(undefined);
  });
});
