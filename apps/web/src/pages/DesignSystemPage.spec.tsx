// @vitest-environment jsdom
import { render, screen, fireEvent, cleanup } from '@testing-library/react';
import { describe, it, expect, afterEach } from 'vitest';
import { DesignSystemPage } from './DesignSystemPage';

describe('DesignSystemPage', () => {
  afterEach(() => {
    cleanup();
  });

  it('renderiza todas as seções principais do catálogo do Design System', () => {
    render(<DesignSystemPage />);

    expect(
      screen.getByText('Design System & Catálogo de Componentes'),
    ).toBeTruthy();
    expect(screen.getByText('Paleta de Cores & Tokens')).toBeTruthy();
    expect(screen.getByText('Escala Tipográfica')).toBeTruthy();
    expect(screen.getByText('Superfícies & Containers')).toBeTruthy();
    expect(screen.getByText('Feedback & Status')).toBeTruthy();
    expect(screen.getByText('Botões & Controles de Formulário')).toBeTruthy();
    expect(screen.getByText('Identidade & Modais')).toBeTruthy();
  });

  it('permite abrir e confirmar interativamente o ConfirmDialog de demonstração', () => {
    render(<DesignSystemPage />);

    const openDangerDialogBtn = screen.getByRole('button', {
      name: /Testar ConfirmDialog \(Danger\)/i,
    });
    fireEvent.click(openDangerDialogBtn);

    expect(screen.getByText('Confirmar Exclusão de Registro')).toBeTruthy();

    const confirmBtn = screen.getByRole('button', { name: /Sim, excluir/i });
    fireEvent.click(confirmBtn);

    expect(
      screen.getByText('Exclusão confirmada no ConfirmDialog (Danger)'),
    ).toBeTruthy();
  });

  it('permite abrir e fechar o Modal padrão de demonstração', () => {
    render(<DesignSystemPage />);

    fireEvent.click(
      screen.getByRole('button', { name: /Abrir Modal Padrão/i }),
    );
    expect(screen.getByText('Modal Padrão do Design System')).toBeTruthy();

    fireEvent.click(screen.getByRole('button', { name: /Fechar Modal/i }));
    expect(screen.queryByText('Modal Padrão do Design System')).toBeNull();
  });
});
