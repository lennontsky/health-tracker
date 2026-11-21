// @vitest-environment jsdom
import { render, screen, fireEvent, cleanup } from '@testing-library/react';
import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { BrowserRouter } from 'react-router-dom';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import * as dailySummaryHook from '../features/daily-summary/hooks/useDailySummary';
import { HomePage } from './HomePage';

vi.mock('../features/daily-summary/hooks/useDailySummary', () => ({
  useDailySummary: vi.fn(),
}));

vi.mock('../features/medications/hooks/useMedications', () => ({
  useCreateMedicationLog: vi.fn(() => ({
    mutate: vi.fn(),
    isPending: false,
  })),
}));

vi.mock('../features/lists/components/HomeListsWidget', () => ({
  HomeListsWidget: () => <div data-testid="mock-home-lists">Listas</div>,
}));

vi.mock('../components/home/PhysicalActivityWidget', () => ({
  PhysicalActivityWidget: () => <div data-testid="mock-physical-activity-widget">Mural</div>,
}));

vi.mock('../features/mood/components/MoodForm', () => ({
  MoodForm: () => <div data-testid="mock-mood-form">Form Humor</div>,
}));

vi.mock('../features/symptoms/components/SymptomLogForm', () => ({
  SymptomLogForm: () => <div data-testid="mock-symptom-form">Form Sintoma</div>,
}));

vi.mock('../features/meals/components/MealForm', () => ({
  MealForm: () => <div data-testid="mock-meal-form">Form Refeição</div>,
}));

vi.mock('../features/sleep/components/SleepForm', () => ({
  SleepForm: () => <div data-testid="mock-sleep-form">Form Sono</div>,
}));

vi.mock('../features/activities/components/ActivityFormModal', () => ({
  ActivityFormModal: ({ open }: { open: boolean }) =>
    open ? <div data-testid="mock-activity-modal">Modal Atividade</div> : null,
}));

vi.mock('../features/substances/components/SubstanceFormModal', () => ({
  SubstanceFormModal: ({ open }: { open: boolean }) =>
    open ? <div data-testid="mock-substance-modal">Modal Substância</div> : null,
}));

vi.mock('../features/medications/components/MedicationFormModal', () => ({
  MedicationFormModal: ({ open }: { open: boolean }) =>
    open ? <div data-testid="mock-medication-modal">Modal Medicamento</div> : null,
}));

vi.mock('../features/appointments/components/AppointmentFormModal', () => ({
  AppointmentFormModal: ({ open }: { open: boolean }) =>
    open ? <div data-testid="mock-appointment-modal">Modal Consulta</div> : null,
}));

vi.mock('../features/meals/components/TodayMealPlanCard', () => ({
  TodayMealPlanCard: () => <div data-testid="mock-today-meal-plan-card">Cardápio de Hoje</div>,
}));

vi.mock('../components/calendar/EventFormModal', () => ({
  EventFormModal: ({ open }: { open: boolean }) =>
    open ? <div data-testid="mock-event-modal">Modal Evento</div> : null,
}));

describe('HomePage - Atalhos Rápidos Personalizáveis', () => {
  let queryClient: QueryClient;

  beforeEach(() => {
    queryClient = new QueryClient({
      defaultOptions: { queries: { retry: false } },
    });
    localStorage.clear();
    vi.clearAllMocks();

    vi.mocked(dailySummaryHook.useDailySummary).mockReturnValue({
      data: {
        date: '2026-10-11',
        totalLogs: 5,
        pendingMedications: [],
        completedMedications: [],
        timeline: [],
        upcomingAppointment: null,
      },
      isLoading: false,
      isError: false,
    } as any);
  });

  afterEach(() => {
    cleanup();
  });

  const renderComponent = () => {
    return render(
      <QueryClientProvider client={queryClient}>
        <BrowserRouter>
          <HomePage />
        </BrowserRouter>
      </QueryClientProvider>,
    );
  };

  it('deve renderizar o card de Atalhos Rápidos com botão de edição de lápis', () => {
    renderComponent();

    expect(screen.getByText('Atalhos Rápidos')).toBeTruthy();
    const editBtn = screen.getByLabelText('Personalizar atalhos rápidos');
    expect(editBtn).toBeTruthy();
  });

  it('deve abrir o modal de personalização ao clicar no botão de lápis', () => {
    renderComponent();

    const editBtn = screen.getByLabelText('Personalizar atalhos rápidos');
    fireEvent.click(editBtn);

    expect(screen.getByText('Personalizar Atalhos Rápidos')).toBeTruthy();
    expect(
      screen.getByText(
        'Escolha até 6 atalhos rápidos para exibir na tela inicial e organize a ordem que preferir.',
      ),
    ).toBeTruthy();
  });

  it('deve abrir o modal correspondente ao clicar em um atalho ativo', () => {
    renderComponent();

    const moodBtn = screen.getByText('+ Humor');
    fireEvent.click(moodBtn);

    expect(screen.getByTestId('mock-mood-form')).toBeTruthy();
  });

  it('deve renderizar novos atalhos configurados no localStorage e abrir seus respectivos modais', () => {
    localStorage.setItem(
      'health-tracker:quick-shortcuts',
      JSON.stringify(['medication', 'appointment', 'event']),
    );

    renderComponent();

    expect(screen.getByText('+ Medicamento')).toBeTruthy();
    expect(screen.getByText('+ Consulta')).toBeTruthy();
    expect(screen.getByText('+ Evento')).toBeTruthy();

    // Clica em + Medicamento
    fireEvent.click(screen.getByText('+ Medicamento'));
    expect(screen.getByTestId('mock-medication-modal')).toBeTruthy();
  });

  it('deve abrir modal de evento ao clicar no atalho + Atividade Física', () => {
    localStorage.setItem(
      'health-tracker:quick-shortcuts',
      JSON.stringify(['physicalActivity']),
    );

    renderComponent();

    expect(screen.getByText('+ Atividade Física')).toBeTruthy();
    fireEvent.click(screen.getByText('+ Atividade Física'));
    expect(screen.getByTestId('mock-event-modal')).toBeTruthy();
  });
  describe('Linha do Tempo de Hoje - Eventos Planejados / Futuros', () => {
    it('deve renderizar evento passado sem badge de Planejado e sem estilo atenuado', () => {
      const pastTime = new Date(Date.now() - 2 * 60 * 60 * 1000).toISOString();
      vi.mocked(dailySummaryHook.useDailySummary).mockReturnValue({
        data: {
          date: '2026-10-11',
          totalLogs: 1,
          pendingMedications: [],
          completedMedications: [],
          timeline: [
            {
              id: 'log-1',
              type: 'mood',
              title: 'Humor Positivo',
              timestamp: pastTime,
              description: 'Dia produtivo',
              badge: '+2',
              badgeColor: '#10b981',
            },
          ],
          upcomingAppointment: null,
        },
        isLoading: false,
        isError: false,
      } as any);

      renderComponent();

      expect(screen.getByText('Humor Positivo')).toBeTruthy();
      expect(screen.queryByTestId('timeline-planned-badge')).toBeNull();
    });

    it('deve renderizar evento futuro com badge "Planejado" e opacidade atenuada', () => {
      const futureTime = new Date(Date.now() + 2 * 60 * 60 * 1000).toISOString();
      vi.mocked(dailySummaryHook.useDailySummary).mockReturnValue({
        data: {
          date: '2026-10-11',
          totalLogs: 1,
          pendingMedications: [],
          completedMedications: [],
          timeline: [
            {
              id: 'planned-1',
              type: 'activity',
              title: 'Academia / Treino',
              timestamp: futureTime,
              description: 'Treino de pernas planejado',
              badge: 'Positivo',
              badgeColor: '#10b981',
            },
          ],
          upcomingAppointment: null,
        },
        isLoading: false,
        isError: false,
      } as any);

      renderComponent();

      expect(screen.getByText('Academia / Treino')).toBeTruthy();
      const badge = screen.getByTestId('timeline-planned-badge');
      expect(badge).toBeTruthy();
      expect(badge.textContent).toBe('Planejado');
    });

    it('deve respeitar isPlanned vindo explicitamente true mesmo com timestamp customizado', () => {
      vi.mocked(dailySummaryHook.useDailySummary).mockReturnValue({
        data: {
          date: '2026-10-11',
          totalLogs: 1,
          pendingMedications: [],
          completedMedications: [],
          timeline: [
            {
              id: 'explicit-planned',
              type: 'activity',
              title: 'Caminhada no Parque',
              timestamp: new Date().toISOString(),
              isPlanned: true,
            },
          ],
          upcomingAppointment: null,
        },
        isLoading: false,
        isError: false,
      } as any);

      renderComponent();

      expect(screen.getByText('Caminhada no Parque')).toBeTruthy();
      const badge = screen.getByTestId('timeline-planned-badge');
      expect(badge).toBeTruthy();
      expect(badge.textContent).toBe('Planejado');
    });
  });

  describe('Personalização de Blocos da Home', () => {
    it('deve renderizar o botão Personalizar Home', () => {
      renderComponent();

      const btns = screen.getAllByLabelText('Personalizar blocos da Home');
      expect(btns.length).toBeGreaterThanOrEqual(1);
    });

    it('deve abrir o modal de personalização da tela inicial ao clicar no botão', () => {
      renderComponent();

      const btns = screen.getAllByLabelText('Personalizar blocos da Home');
      fireEvent.click(btns[0]);

      expect(screen.getByText('Personalizar Tela Inicial')).toBeTruthy();
      expect(screen.getAllByText('Medicamentos do Dia').length).toBeGreaterThanOrEqual(1);
      expect(screen.getAllByText('Cardápio de Hoje').length).toBeGreaterThanOrEqual(1);
    });
  });
});
