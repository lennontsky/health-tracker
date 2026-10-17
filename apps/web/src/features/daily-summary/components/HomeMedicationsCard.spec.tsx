// @vitest-environment jsdom
import { render, screen, fireEvent, cleanup, within } from '@testing-library/react';
import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { BrowserRouter } from 'react-router-dom';
import type { FamilyMedicationsOverviewResponse, PendingMedication } from '@health-tracker/shared';
import { HomeMedicationsCard } from './HomeMedicationsCard';
import * as overviewHook from '../../medications/hooks/useFamilyMedicationsOverview';

const mutate = vi.fn();

vi.mock('../../medications/hooks/useMedications', () => ({
  useCreateMedicationLog: vi.fn(() => ({ mutate, isPending: false })),
}));

vi.mock('../../medications/hooks/useFamilyMedicationsOverview', () => ({
  useFamilyMedicationsOverview: vi.fn(),
}));

const pendingMed: PendingMedication = {
  id: 'med-1',
  name: 'Sertralina',
  dosage: '50mg',
  scheduledTime: '08:00',
  dosesPerDay: 1,
  dosesTaken: 0,
  subjectId: 'user-1',
  subjectName: 'Eu Zinho',
  subjectType: 'member',
};

const completedMed: PendingMedication = {
  ...pendingMed,
  id: 'med-2',
  name: 'Vitamina D',
  dosesPerDay: 2,
  dosesTaken: 2,
};

const overview: FamilyMedicationsOverviewResponse = {
  date: '2026-10-06',
  members: [
    {
      subjectId: 'user-1',
      subjectName: 'Eu Zinho',
      subjectType: 'member',
      totalDosesExpected: 1,
      totalDosesTaken: 0,
      allCompleted: false,
      medications: [
        { id: 'med-1', name: 'Sertralina', dosage: '50mg', scheduledTime: '08:00', dosesPerDay: 1, dosesTaken: 0, isCompleted: false },
      ],
    },
    {
      subjectId: 'pet-1',
      subjectName: 'Pingado Zinho',
      subjectType: 'pet',
      totalDosesExpected: 1,
      totalDosesTaken: 1,
      allCompleted: true,
      medications: [
        { id: 'med-3', name: 'Vermífugo', dosage: '1 comp', scheduledTime: '10:00', dosesPerDay: 1, dosesTaken: 1, isCompleted: true },
      ],
    },
  ],
};

function renderCard(scope: 'mine' | 'family', onScopeChange = vi.fn()) {
  return render(
    <BrowserRouter>
      <HomeMedicationsCard
        summary={{ pendingMedications: [pendingMed], completedMedications: [completedMed] }}
        scope={scope}
        onScopeChange={onScopeChange}
      />
    </BrowserRouter>,
  );
}

describe('HomeMedicationsCard', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    vi.mocked(overviewHook.useFamilyMedicationsOverview).mockReturnValue({
      data: overview,
      isLoading: false,
      isError: false,
    } as any);
  });

  afterEach(() => cleanup());

  describe('escopo "Apenas meus"', () => {
    it('mostra o pendente com botão "Tomei agora" e registra a tomada', () => {
      renderCard('mine');
      fireEvent.click(screen.getByRole('button', { name: /Tomei agora/ }));
      expect(mutate).toHaveBeenCalledWith(
        { medicationId: 'med-1', subjectId: 'user-1' },
        expect.any(Object),
      );
    });

    it('mostra o concluído tachado, com opacidade reduzida, badge e sem botão', () => {
      renderCard('mine');
      const row = screen.getByTestId('completed-medication');

      expect(row.className).toContain('opacity-60');
      expect(within(row).getByText('Vitamina D').className).toContain('line-through');
      expect(within(row).getByText('Concluído')).toBeTruthy();
      expect(within(row).queryByRole('button')).toBeNull();
    });

    it('não consulta a visão familiar', () => {
      renderCard('mine');
      expect(overviewHook.useFamilyMedicationsOverview).not.toHaveBeenCalled();
    });

    it('mostra medicamentos de crise na seção SOS e permite tomada', () => {
      const sosMed: PendingMedication = {
        id: 'med-sos',
        name: 'Dipirona',
        dosage: '500mg',
        scheduledTime: '',
        dosesPerDay: 1,
        dosesTaken: 0,
        isAsNeeded: true,
      };

      render(
        <BrowserRouter>
          <HomeMedicationsCard
            summary={{
              pendingMedications: [],
              completedMedications: [],
              asNeededMedications: [sosMed],
            }}
            scope="mine"
            onScopeChange={vi.fn()}
          />
        </BrowserRouter>,
      );

      expect(screen.getByText(/Medicamentos de Crise \/ SOS/i)).toBeTruthy();
      expect(screen.getByText('Dipirona')).toBeTruthy();
      fireEvent.click(screen.getByRole('button', { name: /Tomei agora/ }));
      expect(mutate).toHaveBeenCalledWith(
        { medicationId: 'med-sos', subjectId: undefined },
        expect.any(Object),
      );
    });
  });

  describe('escopo "Toda a família"', () => {
    it('começa pelo primeiro familiar e mostra apenas os remédios dele', () => {
      renderCard('family');
      expect(screen.getByTestId('active-subject-name').textContent).toBe('Eu Zinho');
      expect(screen.getByText('Sertralina')).toBeTruthy();
      expect(screen.queryByText('Vermífugo')).toBeNull();
    });

    it('troca a lista ao navegar para o próximo familiar', () => {
      renderCard('family');
      fireEvent.click(screen.getByLabelText('Próximo familiar'));

      expect(screen.getByTestId('active-subject-name').textContent).toBe('Pingado Zinho');
      expect(screen.getByText('Vermífugo')).toBeTruthy();
      expect(screen.queryByText('Sertralina')).toBeNull();
    });

    it('exibe doses, badge "Concluído" e fica em modo somente leitura', () => {
      renderCard('family');
      fireEvent.click(screen.getByLabelText('Próximo familiar'));

      const row = screen.getByTestId('family-medication');
      expect(within(row).getByText('1/1 doses')).toBeTruthy();
      expect(within(row).getByText('Concluído')).toBeTruthy();
      expect(screen.queryByRole('button', { name: /Tomei agora/ })).toBeNull();
    });

    it('mostra estado de carregamento', () => {
      vi.mocked(overviewHook.useFamilyMedicationsOverview).mockReturnValue({
        data: undefined,
        isLoading: true,
        isError: false,
      } as any);
      renderCard('family');
      expect(screen.getByText('Carregando medicamentos da família...')).toBeTruthy();
    });

    it('renderiza medicamentos de crise sem status pendente no familiar ativo', () => {
      const overviewWithSos: FamilyMedicationsOverviewResponse = {
        date: '2026-10-06',
        members: [
          {
            subjectId: 'user-1',
            subjectName: 'Eu Zinho',
            subjectType: 'member',
            totalDosesExpected: 0,
            totalDosesTaken: 0,
            allCompleted: true,
            medications: [
              {
                id: 'med-sos-fam',
                name: 'Salbutamol SOS',
                dosage: '100mcg',
                scheduledTime: '',
                dosesPerDay: 1,
                dosesTaken: 0,
                isCompleted: false,
                isAsNeeded: true,
              },
            ],
          },
        ],
      };

      vi.mocked(overviewHook.useFamilyMedicationsOverview).mockReturnValue({
        data: overviewWithSos,
        isLoading: false,
        isError: false,
      } as any);

      renderCard('family');

      expect(screen.getByText('Medicamentos de Crise / SOS')).toBeTruthy();
      expect(screen.getByText('Salbutamol SOS')).toBeTruthy();
      expect(screen.getByText('Nenhuma tomada hoje')).toBeTruthy();
      // Não deve exibir "Pendente" nem botões
      expect(screen.queryByText('Pendente')).toBeNull();
      expect(screen.queryByRole('button', { name: /Tomei agora/ })).toBeNull();
    });
  });

  it('alterna o escopo pelos botões do cabeçalho', () => {
    const onScopeChange = vi.fn();
    renderCard('mine', onScopeChange);
    fireEvent.click(screen.getByText('Toda a família'));
    expect(onScopeChange).toHaveBeenCalledWith('family');
  });
});
