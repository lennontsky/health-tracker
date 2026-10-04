// @vitest-environment jsdom
import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { MedicationsPage } from './MedicationsPage';

vi.mock('../features/medications/components/MedicationList', () => ({
  MedicationList: () => <div data-testid="mock-medication-list">Lista Individual</div>,
}));

vi.mock('../features/medications/components/MedicationLogHistory', () => ({
  MedicationLogHistory: () => <div data-testid="mock-medication-log-history">Histórico Individual</div>,
}));

vi.mock('../features/medications/components/FamilyMedicationOverview', () => ({
  FamilyMedicationOverview: () => <div data-testid="mock-family-overview">Visão Familiar Mock</div>,
}));

describe('MedicationsPage', () => {
  let queryClient: QueryClient;

  beforeEach(() => {
    queryClient = new QueryClient({
      defaultOptions: { queries: { retry: false } },
    });
    vi.clearAllMocks();
  });

  afterEach(() => {
    cleanup();
  });

  const renderComponent = () => {
    return render(
      <QueryClientProvider client={queryClient}>
        <MedicationsPage />
      </QueryClientProvider>,
    );
  };

  it('deve renderizar a aba Meus Medicamentos por padrão e alternar para Visão Familiar', () => {
    renderComponent();

    expect(screen.getByText('Medicamentos')).toBeDefined();
    expect(screen.getByTestId('mock-medication-list')).toBeDefined();
    expect(screen.getByTestId('mock-medication-log-history')).toBeDefined();
    expect(screen.queryByTestId('mock-family-overview')).toBeNull();

    const familyTabButton = screen.getByRole('button', { name: /Visão Familiar/i });
    fireEvent.click(familyTabButton);

    expect(screen.getByTestId('mock-family-overview')).toBeDefined();
    expect(screen.queryByTestId('mock-medication-list')).toBeNull();
  });
});
