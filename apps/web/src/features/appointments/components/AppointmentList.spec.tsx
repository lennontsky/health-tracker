// @vitest-environment jsdom
import { cleanup, render, screen } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { MemoryRouter } from 'react-router-dom';
import { AppointmentList } from './AppointmentList';
import * as appointmentHooks from '../hooks/useAppointments';

vi.mock('../hooks/useAppointments', () => ({
  useAppointments: vi.fn(),
  useDeleteAppointment: vi.fn(),
  useDeleteAppointmentAttachment: vi.fn(),
  useAppointmentSpecialties: vi.fn(() => ({ data: [] })),
  useCreateAppointment: vi.fn(() => ({ mutateAsync: vi.fn() })),
  useUpdateAppointment: vi.fn(() => ({ mutateAsync: vi.fn() })),
  useUploadAppointmentAttachment: vi.fn(() => ({ mutateAsync: vi.fn() })),
}));

describe('AppointmentList', () => {
  let queryClient: QueryClient;

  beforeEach(() => {
    queryClient = new QueryClient({
      defaultOptions: { queries: { retry: false } },
    });
    vi.clearAllMocks();

    vi.mocked(appointmentHooks.useDeleteAppointment).mockReturnValue({
      mutate: vi.fn(),
    } as any);

    vi.mocked(appointmentHooks.useDeleteAppointmentAttachment).mockReturnValue({
      mutate: vi.fn(),
    } as any);
  });

  afterEach(() => {
    cleanup();
  });

  const renderComponent = () => {
    return render(
      <MemoryRouter>
        <QueryClientProvider client={queryClient}>
          <AppointmentList />
        </QueryClientProvider>
      </MemoryRouter>,
    );
  };

  it('deve exibir data, intervalo e duração nos cards quando endTime estiver presente', () => {
    const mockAppointments = [
      {
        id: 'apt-1',
        userId: 'u-1',
        specialty: 'Psiquiatria',
        professionalName: 'Dr. Lucas',
        appointmentAt: '2026-10-04T13:30:00.000Z',
        endTime: '2026-10-04T14:30:00.000Z',
        status: 'scheduled' as const,
        preNotes: null,
        postNotes: null,
        returnDate: null,
        attachments: [],
        createdAt: '2026-10-01T00:00:00.000Z',
      },
    ];

    vi.mocked(appointmentHooks.useAppointments).mockReturnValue({
      data: mockAppointments,
      isLoading: false,
      isError: false,
    } as any);

    renderComponent();

    expect(screen.getByText('Psiquiatria')).toBeDefined();
    expect(screen.getByText('Dr. Lucas')).toBeDefined();
    // Verifica intervalo com (1h)
    expect(screen.getByText(/04\/10\/2026 das \d{2}:\d{2} às \d{2}:\d{2} \(1h\)/)).toBeDefined();
  });

  it('deve exibir formato padrão de data/hora quando endTime não estiver presente', () => {
    const mockAppointments = [
      {
        id: 'apt-2',
        userId: 'u-1',
        specialty: 'Nutrição',
        professionalName: 'Dra. Beatriz',
        appointmentAt: '2026-10-04T13:30:00.000Z',
        endTime: null,
        status: 'scheduled' as const,
        preNotes: null,
        postNotes: null,
        returnDate: null,
        attachments: [],
        createdAt: '2026-10-01T00:00:00.000Z',
      },
    ];

    vi.mocked(appointmentHooks.useAppointments).mockReturnValue({
      data: mockAppointments,
      isLoading: false,
      isError: false,
    } as any);

    renderComponent();

    expect(screen.getByText('Nutrição')).toBeDefined();
    expect(screen.getByText(/04\/10\/2026 às \d{2}:\d{2}/)).toBeDefined();
  });

  it('deve exibir badges de visibilidade Pessoal e Pública corretamente', () => {
    const mockAppointments = [
      {
        id: 'apt-personal',
        userId: 'u-1',
        specialty: 'Psicologia',
        professionalName: 'Dra. Ana',
        appointmentAt: '2026-10-04T13:30:00.000Z',
        endTime: null,
        status: 'scheduled' as const,
        visibility: 'personal' as const,
        preNotes: null,
        postNotes: null,
        returnDate: null,
        attachments: [],
        createdAt: '2026-10-01T00:00:00.000Z',
      },
      {
        id: 'apt-public',
        userId: 'u-1',
        specialty: 'Pediatria',
        professionalName: 'Dr. Pedro',
        appointmentAt: '2026-10-05T15:00:00.000Z',
        endTime: null,
        status: 'scheduled' as const,
        visibility: 'public' as const,
        preNotes: null,
        postNotes: null,
        returnDate: null,
        attachments: [],
        createdAt: '2026-10-01T00:00:00.000Z',
      },
    ];

    vi.mocked(appointmentHooks.useAppointments).mockReturnValue({
      data: mockAppointments,
      isLoading: false,
      isError: false,
    } as any);

    renderComponent();

    expect(screen.getByTestId('visibility-badge-personal')).toBeDefined();
    expect(screen.getByTestId('visibility-badge-public')).toBeDefined();
    expect(screen.getByText('Pessoal')).toBeDefined();
    expect(screen.getByText('Pública')).toBeDefined();
  });

  it('deve exibir badge de progresso do roteiro e link para o Hub da consulta (/consultas/:id)', () => {
    const mockAppointments = [
      {
        id: 'apt-roteiro',
        userId: 'u-1',
        specialty: 'Psiquiatria',
        professionalName: 'Dr. Lucas',
        appointmentAt: '2026-10-04T13:30:00.000Z',
        endTime: null,
        status: 'scheduled' as const,
        preNotes: null,
        postNotes: null,
        returnDate: null,
        attachments: [],
        prepSummary: { sectionCount: 2, totalItems: 5, checkedItems: 2 },
        createdAt: '2026-10-01T00:00:00.000Z',
      },
    ];

    vi.mocked(appointmentHooks.useAppointments).mockReturnValue({
      data: mockAppointments,
      isLoading: false,
      isError: false,
    } as any);

    renderComponent();

    expect(screen.getByText('Roteiro: 2/5')).toBeDefined();
    const hubLink = screen.getByRole('link', { name: /Abrir roteiro/i });
    expect(hubLink.getAttribute('href')).toBe('/consultas/apt-roteiro');
  });
});
