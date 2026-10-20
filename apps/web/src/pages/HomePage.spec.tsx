// @vitest-environment jsdom
import { render, screen, fireEvent, cleanup } from '@testing-library/react';
import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { BrowserRouter } from 'react-router-dom';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { HomePage } from './HomePage';

vi.mock('../features/daily-summary/hooks/useDailySummary', () => ({
  useDailySummary: vi.fn(() => ({
    data: {
      totalLogs: 5,
      pendingMedications: [],
      timeline: [],
      upcomingAppointment: null,
    },
    isLoading: false,
    isError: false,
  })),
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
});
