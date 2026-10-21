// @vitest-environment jsdom
import { render, screen, fireEvent, cleanup } from '@testing-library/react';
import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { CustomizeShortcutsModal } from './CustomizeShortcutsModal';
import { DEFAULT_SHORTCUT_IDS, type ShortcutId } from '../../features/dashboard/hooks/useQuickShortcuts';

describe('CustomizeShortcutsModal', () => {
  const defaultProps = {
    open: true,
    onClose: vi.fn(),
    currentShortcuts: [...DEFAULT_SHORTCUT_IDS] as ShortcutId[],
    onSave: vi.fn(),
  };

  beforeEach(() => {
    vi.clearAllMocks();
  });

  afterEach(() => {
    cleanup();
  });

  it('deve renderizar título e texto orientador informando a regra', () => {
    render(<CustomizeShortcutsModal {...defaultProps} />);

    expect(screen.getByText('Personalizar Atalhos Rápidos')).toBeTruthy();
    expect(
      screen.getByText(
        'Escolha até 6 atalhos rápidos para exibir na tela inicial e organize a ordem que preferir.',
      ),
    ).toBeTruthy();
    expect(screen.getByText(/6 de 6/i)).toBeTruthy();
  });

  it('deve exibir o catálogo com os 10 atalhos suportados', () => {
    render(<CustomizeShortcutsModal {...defaultProps} />);

    expect(screen.getAllByText('+ Humor').length).toBeGreaterThan(0);
    expect(screen.getAllByText('+ Sintoma').length).toBeGreaterThan(0);
    expect(screen.getAllByText('+ Refeição').length).toBeGreaterThan(0);
    expect(screen.getAllByText('+ Atividade').length).toBeGreaterThan(0);
    expect(screen.getAllByText('+ Sono').length).toBeGreaterThan(0);
    expect(screen.getAllByText('+ Substância').length).toBeGreaterThan(0);
    expect(screen.getAllByText('+ Medicamento').length).toBeGreaterThan(0);
    expect(screen.getAllByText('+ Consulta').length).toBeGreaterThan(0);
    expect(screen.getAllByText('+ Evento').length).toBeGreaterThan(0);
    expect(screen.getAllByText('+ Atividade Física').length).toBeGreaterThan(0);
  });

  it('deve reordenar os atalhos selecionados ao clicar nos botões de mover para cima/baixo', () => {
    const onSave = vi.fn();
    render(
      <CustomizeShortcutsModal
        {...defaultProps}
        currentShortcuts={['mood', 'symptom', 'meal']}
        onSave={onSave}
      />,
    );

    // Mover symptom para cima (trocando com mood)
    const moveSymptomUp = screen.getByLabelText('Mover + Sintoma para cima');
    fireEvent.click(moveSymptomUp);

    // Salvar e verificar nova ordem
    fireEvent.click(screen.getByRole('button', { name: /Salvar Alterações/i }));
    expect(onSave).toHaveBeenCalledWith(['symptom', 'mood', 'meal']);
  });

  it('deve desabilitar novos atalhos e exibir alerta visual ao atingir o limite de 6', () => {
    render(
      <CustomizeShortcutsModal
        {...defaultProps}
        currentShortcuts={['mood', 'symptom', 'meal', 'activity', 'sleep', 'substance']}
      />,
    );

    expect(
      screen.getByText(/Limite de até 6 atalhos atingido/i),
    ).toBeTruthy();

    // + Consulta não está selecionado, deve estar desabilitado
    const consultaBtn = screen.getByRole('button', { name: /\+ Consulta/i });
    expect(consultaBtn.getAttribute('disabled')).not.toBeNull();
  });

  it('deve permitir desmarcar um atalho e selecionar outro mantendo o limite', () => {
    const onSave = vi.fn();
    render(
      <CustomizeShortcutsModal
        {...defaultProps}
        currentShortcuts={['mood', 'symptom', 'meal', 'activity', 'sleep', 'substance']}
        onSave={onSave}
      />,
    );

    // Remove substance clicando no botão remover
    const removeSubstance = screen.getByLabelText('Remover + Substância');
    fireEvent.click(removeSubstance);

    // Agora há 5 itens, o botão + Consulta deve estar habilitado
    const consultaBtn = screen.getByRole('button', { name: /\+ Consulta/i });
    expect(consultaBtn.getAttribute('disabled')).toBeNull();

    // Clica para adicionar + Consulta
    fireEvent.click(consultaBtn);

    fireEvent.click(screen.getByRole('button', { name: /Salvar Alterações/i }));
    expect(onSave).toHaveBeenCalledWith([
      'mood',
      'symptom',
      'meal',
      'activity',
      'sleep',
      'appointment',
    ]);
  });

  it('deve restaurar lista original de 6 atalhos ao clicar em Restaurar Padrão', () => {
    const onSave = vi.fn();
    render(
      <CustomizeShortcutsModal
        {...defaultProps}
        currentShortcuts={['medication', 'appointment']}
        onSave={onSave}
      />,
    );

    fireEvent.click(screen.getByRole('button', { name: /Restaurar Padrão/i }));
    fireEvent.click(screen.getByRole('button', { name: /Salvar Alterações/i }));

    expect(onSave).toHaveBeenCalledWith(DEFAULT_SHORTCUT_IDS);
  });
});
