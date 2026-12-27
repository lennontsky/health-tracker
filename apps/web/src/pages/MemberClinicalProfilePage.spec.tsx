// @vitest-environment jsdom
import { render, screen, cleanup, fireEvent } from '@testing-library/react';
import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { MemoryRouter, Route, Routes } from 'react-router-dom';
import { MemberClinicalProfilePage } from './MemberClinicalProfilePage';
import * as familyHooks from '../features/family/hooks/useFamily';
import * as biometricsHooks from '../features/biometrics/hooks/useBiometrics';
import * as medicationsHooks from '../features/medications/hooks/useMedications';
import * as appointmentsHooks from '../features/appointments/hooks/useAppointments';

vi.mock('../features/family/hooks/useFamily', () => ({
  useFamily: vi.fn(),
}));

vi.mock('../features/biometrics/hooks/useBiometrics', () => ({
  useBiometrics: vi.fn(),
  useCreateBiometricLog: vi.fn(() => ({ mutate: vi.fn(), isPending: false })),
  useDeleteBiometricLog: vi.fn(() => ({ mutate: vi.fn(), isPending: false })),
}));

vi.mock('../features/medications/hooks/useMedications', () => ({
  useMedications: vi.fn(),
}));

vi.mock('../features/appointments/hooks/useAppointments', () => ({
  useAppointments: vi.fn(),
}));

describe('MemberClinicalProfilePage', () => {
  let queryClient: QueryClient;
  const memberId = '00000000-0000-4000-b000-000000000001';

  beforeEach(() => {
    queryClient = new QueryClient({
      defaultOptions: { queries: { retry: false } },
    });

    vi.mocked(familyHooks.useFamily).mockReturnValue({
      data: {
        members: [{ id: memberId, name: 'Member A', role: 'admin', familyId: 'fam-1', createdAt: '2026-10-01T00:00:00.000Z' }],
        dependents: [],
      },
      isLoading: false,
    } as any);

    vi.mocked(biometricsHooks.useBiometrics).mockReturnValue({
      data: [
        {
          id: 'bio-1',
          userId: memberId,
          subjectId: memberId,
          weight: 68.5,
          height: 165,
          loggedAt: '2026-10-17T10:00:00.000Z',
          notes: 'Checkup matinal',
          createdAt: '2026-10-17T10:00:00.000Z',
        },
      ],
      isLoading: false,
    } as any);

    vi.mocked(medicationsHooks.useMedications).mockReturnValue({
      data: [
        {
          id: 'med-1',
          userId: memberId,
          subjectId: memberId,
          name: 'Lamotrigina',
          dosage: '100mg',
          scheduledTime: '08:00',
          dosesPerDay: 1,
          createdAt: '2026-10-01T00:00:00.000Z',
        },
      ],
      isLoading: false,
    } as any);

    vi.mocked(appointmentsHooks.useAppointments).mockReturnValue({
      data: [
        {
          id: 'app-1',
          userId: memberId,
          subjectId: memberId,
          specialty: 'Psiquiatria',
          professionalName: 'Dr. Roberto',
          appointmentAt: '2026-10-25T14:00:00.000Z',
          status: 'scheduled',
          preNotes: null,
          postNotes: null,
          returnDate: null,
          createdAt: '2026-10-01T00:00:00.000Z',
        },
      ],
      isLoading: false,
    } as any);
  });

  afterEach(() => {
    cleanup();
    vi.clearAllMocks();
  });

  const renderPage = () =>
    render(
      <QueryClientProvider client={queryClient}>
        <MemoryRouter initialEntries={[`/familia/perfil/${memberId}`]}>
          <Routes>
            <Route path="/familia/perfil/:id" element={<MemberClinicalProfilePage />} />
          </Routes>
        </MemoryRouter>
      </QueryClientProvider>,
    );

  it('deve exibir cabeçalho do membro, histórico biométrico e resumo médico filtrado por subjectId', () => {
    renderPage();

    expect(screen.getByText('Ficha Clínica — Member A')).toBeTruthy();
    expect(biometricsHooks.useBiometrics).toHaveBeenCalledWith(memberId);
    expect(medicationsHooks.useMedications).toHaveBeenCalledWith(memberId);
    expect(appointmentsHooks.useAppointments).toHaveBeenCalledWith(undefined, memberId);

    // Biometria (card e tabela)
    expect(screen.getAllByText('68.5 kg').length).toBeGreaterThanOrEqual(1);
    expect(screen.getAllByText('165 cm').length).toBeGreaterThanOrEqual(1);
    expect(screen.getByText('Checkup matinal')).toBeTruthy();

    // Resumo médico
    expect(screen.getByText('Lamotrigina')).toBeTruthy();
    expect(screen.getByText('Dr. Roberto')).toBeTruthy();
    expect(screen.getByText('Psiquiatria')).toBeTruthy();
  });

  it('deve abrir o modal de novo registro biométrico ao clicar em Registrar Biometria', () => {
    renderPage();

    const openBtn = screen.getByRole('button', { name: /registrar biometria/i });
    fireEvent.click(openBtn);

    expect(screen.getByText('Novo Registro Biométrico')).toBeTruthy();
    expect(screen.getByLabelText(/peso \(kg\)/i)).toBeTruthy();
    expect(screen.getByLabelText(/altura \(cm\)/i)).toBeTruthy();
  });
});
