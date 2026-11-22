// @vitest-environment jsdom
import { render, screen, fireEvent, cleanup } from '@testing-library/react';
import { describe, it, expect, vi, afterEach } from 'vitest';
import { CustomizeHomeModal } from './CustomizeHomeModal';
import { DEFAULT_HOME_WIDGETS, HomeWidgetConfig } from '@health-tracker/shared';

describe('CustomizeHomeModal', () => {
  afterEach(() => {
    cleanup();
    vi.clearAllMocks();
  });

  const mockOnClose = vi.fn();
  const mockOnSave = vi.fn();

  const renderModal = (props?: Partial<React.ComponentProps<typeof CustomizeHomeModal>>) => {
    return render(
      <CustomizeHomeModal
        open={true}
        onClose={mockOnClose}
        currentWidgets={DEFAULT_HOME_WIDGETS}
        onSave={mockOnSave}
        {...props}
      />,
    );
  };

  it('renderiza o título e todos os widgets disponíveis', () => {
    renderModal();

    expect(screen.getByText('Personalizar Tela Inicial')).toBeTruthy();
    expect(screen.getByText('Medicamentos do Dia')).toBeTruthy();
    expect(screen.getByText('Hábitos e Rituais')).toBeTruthy();
    expect(screen.getByText('Cardápio de Hoje')).toBeTruthy();
    expect(screen.getByText('Linha do Tempo Cronológica')).toBeTruthy();
    expect(screen.getByText('Mural de Atividades da Família')).toBeTruthy();
    expect(screen.getByText('Atalhos Rápidos')).toBeTruthy();
    expect(screen.getByText('Próxima Consulta')).toBeTruthy();
    expect(screen.getByText('Listas Rápidas')).toBeTruthy();
  });

  it('permite alternar a visibilidade de um bloco (ocultar / exibir)', () => {
    renderModal();

    const hideMedBtn = screen.getByLabelText('Ocultar Medicamentos do Dia');
    fireEvent.click(hideMedBtn);

    // Agora deve aparecer o botão para exibir e a badge "Oculto"
    expect(screen.getByLabelText('Exibir Medicamentos do Dia')).toBeTruthy();
    expect(screen.getByText('Oculto')).toBeTruthy();
  });

  it('permite reordenar blocos usando os botões de mover para cima e para baixo', () => {
    renderModal();

    const moveDownBtn = screen.getByLabelText('Mover Visão Diária para baixo');
    fireEvent.click(moveDownBtn);

    const saveBtn = screen.getByRole('button', { name: /Salvar Preferências/i });
    fireEvent.click(saveBtn);

    expect(mockOnSave).toHaveBeenCalledTimes(1);
    const saved = mockOnSave.mock.calls[0][0] as HomeWidgetConfig[];
    expect(saved[0].id).toBe('medications');
    expect(saved[1].id).toBe('dailyOverview');
  });

  it('restaura a ordem e visibilidade padrão ao clicar em Restaurar padrão', () => {
    const customWidgets: HomeWidgetConfig[] = [
      { id: 'lists', visible: false, order: 0 },
      { id: 'shortcuts', visible: true, order: 1 },
    ];

    renderModal({ currentWidgets: customWidgets });

    const restoreBtn = screen.getByRole('button', { name: /Restaurar padrão/i });
    fireEvent.click(restoreBtn);

    const saveBtn = screen.getByRole('button', { name: /Salvar Preferências/i });
    fireEvent.click(saveBtn);

    expect(mockOnSave).toHaveBeenCalledTimes(1);
    const saved = mockOnSave.mock.calls[0][0] as HomeWidgetConfig[];
    expect(saved[0].id).toBe('dailyOverview');
    expect(saved[0].visible).toBe(true);
    expect(saved[0].column).toBe('full');
  });

  it('permite alterar a posição do bloco entre Principal 2/3, Lateral 1/3 e Largura Total', () => {
    renderModal();

    const moveListsToMainBtn = screen.getByLabelText('Posição Principal 2/3 para Listas Rápidas');
    fireEvent.click(moveListsToMainBtn);

    const moveMedicationsToFullBtn = screen.getByLabelText(
      'Posição Largura Total para Medicamentos do Dia',
    );
    fireEvent.click(moveMedicationsToFullBtn);

    const saveBtn = screen.getByRole('button', { name: /Salvar Preferências/i });
    fireEvent.click(saveBtn);

    expect(mockOnSave).toHaveBeenCalledTimes(1);
    const saved = mockOnSave.mock.calls[0][0] as HomeWidgetConfig[];
    const listsWidget = saved.find((w) => w.id === 'lists');
    const medicationsWidget = saved.find((w) => w.id === 'medications');

    expect(listsWidget?.column).toBe('main');
    expect(medicationsWidget?.column).toBe('full');
  });
});
