// @vitest-environment jsdom
import { describe, it, expect, beforeEach, vi } from 'vitest';
import { renderHook, act } from '@testing-library/react';
import {
  useQuickShortcuts,
  DEFAULT_SHORTCUT_IDS,
  QUICK_SHORTCUTS_STORAGE_KEY,
  ALL_SHORTCUTS,
  type ShortcutId,
} from './useQuickShortcuts';

describe('useQuickShortcuts', () => {
  beforeEach(() => {
    localStorage.clear();
    vi.restoreAllMocks();
  });

  it('deve inicializar com a lista padrão de 6 atalhos quando o localStorage estiver vazio', () => {
    const { result } = renderHook(() => useQuickShortcuts());

    expect(result.current.activeShortcutIds).toEqual(DEFAULT_SHORTCUT_IDS);
    expect(result.current.activeShortcuts.length).toBe(6);
    expect(result.current.activeShortcuts.map((s) => s.id)).toEqual(DEFAULT_SHORTCUT_IDS);
  });

  it('deve carregar atalhos personalizados salvos previamente no localStorage', () => {
    const saved: ShortcutId[] = ['appointment', 'medication', 'event'];
    localStorage.setItem(QUICK_SHORTCUTS_STORAGE_KEY, JSON.stringify(saved));

    const { result } = renderHook(() => useQuickShortcuts());

    expect(result.current.activeShortcutIds).toEqual(saved);
    expect(result.current.activeShortcuts.map((s) => s.id)).toEqual(saved);
  });

  it('deve ignorar valores inválidos ou corrompidos e aplicar o fallback padrão', () => {
    localStorage.setItem(QUICK_SHORTCUTS_STORAGE_KEY, '{ invalid json');
    const { result } = renderHook(() => useQuickShortcuts());

    expect(result.current.activeShortcutIds).toEqual(DEFAULT_SHORTCUT_IDS);
  });

  it('deve filtrar IDs desconhecidos e limitar ao máximo de 6 atalhos', () => {
    const mixed = ['medication', 'invalid_id', 'sleep', 'event', 'mood', 'symptom', 'meal', 'activity'];
    localStorage.setItem(QUICK_SHORTCUTS_STORAGE_KEY, JSON.stringify(mixed));

    const { result } = renderHook(() => useQuickShortcuts());

    expect(result.current.activeShortcutIds).toHaveLength(6);
    expect(result.current.activeShortcutIds).not.toContain('invalid_id');
    expect(result.current.activeShortcutIds).toEqual([
      'medication',
      'sleep',
      'event',
      'mood',
      'symptom',
      'meal',
    ]);
  });

  it('deve salvar nova lista no localStorage e atualizar o estado ativo', () => {
    const { result } = renderHook(() => useQuickShortcuts());

    const newOrder: ShortcutId[] = ['medication', 'appointment', 'event'];
    act(() => {
      result.current.saveShortcuts(newOrder);
    });

    expect(result.current.activeShortcutIds).toEqual(newOrder);
    expect(JSON.parse(localStorage.getItem(QUICK_SHORTCUTS_STORAGE_KEY)!)).toEqual(newOrder);
  });

  it('deve restaurar para o padrão ao acionar resetToDefault', () => {
    const { result } = renderHook(() => useQuickShortcuts());

    act(() => {
      result.current.saveShortcuts(['event', 'appointment']);
    });
    expect(result.current.activeShortcutIds).toEqual(['event', 'appointment']);

    act(() => {
      result.current.resetToDefault();
    });

    expect(result.current.activeShortcutIds).toEqual(DEFAULT_SHORTCUT_IDS);
    expect(localStorage.getItem(QUICK_SHORTCUTS_STORAGE_KEY)).toBeNull();
  });

  it('deve conter catálogo com 10 atalhos suportados', () => {
    expect(ALL_SHORTCUTS).toHaveLength(10);
    const expectedIds: ShortcutId[] = [
      'mood',
      'symptom',
      'meal',
      'activity',
      'sleep',
      'substance',
      'medication',
      'appointment',
      'event',
      'physicalActivity',
    ];
    expect(ALL_SHORTCUTS.map((s) => s.id)).toEqual(expectedIds);
  });
});
