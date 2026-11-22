// @vitest-environment jsdom
import { render, screen, cleanup, fireEvent, waitFor } from '@testing-library/react';
import { describe, it, expect, vi, afterEach } from 'vitest';
import { TagSelector } from './TagSelector';
import type { Tag } from '@health-tracker/shared';

const mockTags: Tag[] = [
  {
    id: 'tag-1',
    userId: 'user-1',
    name: 'Trabalho',
    color: '#3b82f6',
    emoji: '💼',
    isSystem: false,
    createdAt: '2026-10-01T00:00:00.000Z',
  },
  {
    id: 'tag-2',
    userId: 'user-1',
    name: 'Saúde',
    color: '#10b981',
    emoji: '🩺',
    isSystem: true,
    createdAt: '2026-10-01T00:00:00.000Z',
  },
];

const mockCreateTag = vi.fn();

vi.mock('../../hooks/use-calendar', () => ({
  useTags: () => ({ data: mockTags, isLoading: false }),
  useCreateTag: () => ({ mutateAsync: mockCreateTag, isPending: false }),
}));

describe('TagSelector', () => {
  afterEach(() => {
    cleanup();
    vi.clearAllMocks();
  });

  it('deve renderizar as tags existentes com primeira letra maiúscula e restante minúsculo', () => {
    render(<TagSelector selectedTagId={null} onSelectTag={vi.fn()} />);

    expect(screen.getByText('Trabalho')).toBeTruthy();
    expect(screen.getByText('Saúde')).toBeTruthy();
  });

  it('deve validar duplicidade case-insensitive e com trim, exibindo mensagem inline e bloqueando o botão Criar', () => {
    render(<TagSelector selectedTagId={null} onSelectTag={vi.fn()} />);

    // Clica para abrir o formulário de criação
    const newTagButton = screen.getByRole('button', { name: /nova tag/i });
    fireEvent.click(newTagButton);

    const input = screen.getByPlaceholderText('Nome da nova tag...');
    const submitBtn = screen.getByRole('button', { name: /^criar$/i });

    // Botão inicialmente desabilitado porque input está vazio
    expect((submitBtn as HTMLButtonElement).disabled).toBe(true);

    // Digita um nome que já existe variando maiúsculas e espaços
    fireEvent.change(input, { target: { value: '  trabalho  ' } });

    // Deve exibir feedback inline
    expect(screen.getByText('Esta tag já existe')).toBeTruthy();
    expect((submitBtn as HTMLButtonElement).disabled).toBe(true);

    // Tentar pressionar Enter não deve disparar mutação
    fireEvent.keyDown(input, { key: 'Enter', code: 'Enter' });
    expect(mockCreateTag).not.toHaveBeenCalled();
  });

  it('deve permitir submeter quando o nome for inédito', async () => {
    mockCreateTag.mockResolvedValueOnce({
      id: 'tag-3',
      name: 'Estudos',
      color: '#10b981',
      isSystem: false,
    });
    const onSelectTag = vi.fn();

    render(<TagSelector selectedTagId={null} onSelectTag={onSelectTag} />);

    fireEvent.click(screen.getByRole('button', { name: /nova tag/i }));

    const input = screen.getByPlaceholderText('Nome da nova tag...');
    const submitBtn = screen.getByRole('button', { name: /^criar$/i });

    fireEvent.change(input, { target: { value: 'Estudos' } });

    expect(screen.queryByText('Esta tag já existe')).toBeNull();
    expect((submitBtn as HTMLButtonElement).disabled).toBe(false);

    fireEvent.click(submitBtn);

    await waitFor(() => {
      expect(mockCreateTag).toHaveBeenCalledWith({
        name: 'Estudos',
        color: expect.any(String),
        emoji: null,
        isSystem: false,
      });
      expect(onSelectTag).toHaveBeenCalledWith('tag-3');
    });
  });

  it('deve permitir associar emoji preset ao criar uma nova tag', async () => {
    mockCreateTag.mockResolvedValueOnce({
      id: 'tag-run',
      name: 'Corrida',
      color: '#f97316',
      emoji: '🏃',
      isSystem: false,
    });
    const onSelectTag = vi.fn();

    render(<TagSelector selectedTagId={null} onSelectTag={onSelectTag} />);

    fireEvent.click(screen.getByRole('button', { name: /nova tag/i }));

    const input = screen.getByPlaceholderText('Nome da nova tag...');
    fireEvent.change(input, { target: { value: 'Corrida' } });

    // Seleciona o preset de emoji 🏃
    const emojiPreset = screen.getByTestId('new-tag-emoji-🏃');
    fireEvent.click(emojiPreset);

    const submitBtn = screen.getByRole('button', { name: /^criar$/i });
    fireEvent.click(submitBtn);

    await waitFor(() => {
      expect(mockCreateTag).toHaveBeenCalledWith({
        name: 'Corrida',
        color: expect.any(String),
        emoji: '🏃',
        isSystem: false,
      });
      expect(onSelectTag).toHaveBeenCalledWith('tag-run');
    });
  });

  it('deve abrir o popover de emojis ao clicar em "Outro...", selecionar um emoji, fechar o popover e destacar o botão ativo', async () => {
    mockCreateTag.mockResolvedValueOnce({
      id: 'tag-yoga',
      name: 'Meditação',
      color: '#10b981',
      emoji: '🧘',
      isSystem: false,
    });
    const onSelectTag = vi.fn();

    render(<TagSelector selectedTagId={null} onSelectTag={onSelectTag} />);

    fireEvent.click(screen.getByRole('button', { name: /nova tag/i }));

    const customButton = screen.getByTestId('new-tag-custom-emoji');
    expect(customButton.tagName).toBe('BUTTON');
    expect(customButton.textContent).toBe('Outro...');
    expect(customButton.getAttribute('data-active')).toBe('false');
    expect(screen.queryByTestId('emoji-picker-popover')).toBeNull();

    // Abre o popover
    fireEvent.click(customButton);
    const popover = screen.getByTestId('emoji-picker-popover');
    expect(popover).toBeTruthy();

    // Seleciona um emoji da grade
    const yogaOption = screen.getByTestId('emoji-option-🧘');
    fireEvent.click(yogaOption);

    // Popover fecha, botão exibe o emoji e recebe outline/ring ativo
    expect(screen.queryByTestId('emoji-picker-popover')).toBeNull();
    expect(customButton.textContent).toBe('🧘');
    expect(customButton.getAttribute('data-active')).toBe('true');
    expect(customButton.className).toContain('ring-2');

    // Submete a tag com o emoji selecionado
    fireEvent.change(screen.getByPlaceholderText('Nome da nova tag...'), {
      target: { value: 'Meditação' },
    });
    fireEvent.click(screen.getByRole('button', { name: /^criar$/i }));

    await waitFor(() => {
      expect(mockCreateTag).toHaveBeenCalledWith({
        name: 'Meditação',
        color: expect.any(String),
        emoji: '🧘',
        isSystem: false,
      });
      expect(onSelectTag).toHaveBeenCalledWith('tag-yoga');
    });
  });

  it('deve restaurar o rótulo "Outro..." quando um emoji preset for selecionado e fechar o popover ao pressionar Escape ou clicar fora', () => {
    render(<TagSelector selectedTagId={null} onSelectTag={vi.fn()} />);

    fireEvent.click(screen.getByRole('button', { name: /nova tag/i }));

    const customButton = screen.getByTestId('new-tag-custom-emoji');

    // Abre e seleciona emoji custom
    fireEvent.click(customButton);
    fireEvent.click(screen.getByTestId('emoji-option-🎯'));
    expect(customButton.textContent).toBe('🎯');
    expect(customButton.getAttribute('data-active')).toBe('true');

    // Seleciona um preset -> botão custom volta para "Outro..." inativo
    fireEvent.click(screen.getByTestId('new-tag-emoji-💊'));
    expect(customButton.textContent).toBe('Outro...');
    expect(customButton.getAttribute('data-active')).toBe('false');

    // Abre novamente e fecha com Escape
    fireEvent.click(customButton);
    expect(screen.getByTestId('emoji-picker-popover')).toBeTruthy();
    fireEvent.keyDown(document, { key: 'Escape' });
    expect(screen.queryByTestId('emoji-picker-popover')).toBeNull();

    // Abre novamente e fecha clicando fora
    fireEvent.click(customButton);
    expect(screen.getByTestId('emoji-picker-popover')).toBeTruthy();
    fireEvent.mouseDown(document.body);
    expect(screen.queryByTestId('emoji-picker-popover')).toBeNull();
  });
});
