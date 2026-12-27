// @vitest-environment jsdom
import { act, cleanup, renderHook } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import type { ReactNode } from 'react';
import {
  CINEMATIC_EFFECTS_STORAGE_KEY,
  CinematicEffectsProvider,
  DEFAULT_CINEMATIC_SETTINGS,
  useCinematicEffects,
} from './CinematicEffectsContext';
import {
  EXPLOSION_EFFECT_TYPES,
  isExplosionEffectType,
} from '../components/effects/effect-catalog';
import * as retroSounds from '../lib/retro-sounds';

vi.mock('../lib/retro-sounds', () => ({
  playRetroSound: vi.fn(),
  __resetRetroSoundContextForTests: vi.fn(),
}));

function mockMatchMedia(prefersReduced: boolean) {
  const listeners = new Set<(event: MediaQueryListEvent) => void>();
  Object.defineProperty(window, 'matchMedia', {
    writable: true,
    value: vi.fn().mockImplementation((query: string) => ({
      matches: query === '(prefers-reduced-motion: reduce)' ? prefersReduced : false,
      media: query,
      onchange: null,
      addEventListener: (_: string, cb: (event: MediaQueryListEvent) => void) => {
        listeners.add(cb);
      },
      removeEventListener: (_: string, cb: (event: MediaQueryListEvent) => void) => {
        listeners.delete(cb);
      },
      addListener: () => undefined,
      removeListener: () => undefined,
      dispatchEvent: () => false,
    })),
  });
  return listeners;
}

const wrapper = ({ children }: { children: ReactNode }) => (
  <CinematicEffectsProvider>{children}</CinematicEffectsProvider>
);

describe('CinematicEffectsContext', () => {
  beforeEach(() => {
    window.localStorage.clear();
    vi.clearAllMocks();
    vi.useFakeTimers();
    mockMatchMedia(false);
  });

  afterEach(() => {
    cleanup();
    vi.useRealTimers();
  });

  it('usa defaults seguros quando não há nada salvo no localStorage', () => {
    const { result } = renderHook(() => useCinematicEffects(), { wrapper });
    expect(result.current.settings).toEqual(DEFAULT_CINEMATIC_SETTINGS);
    expect(result.current.settings.enabled).toBe(false);
    expect(result.current.settings.mode).toBe('themed');
  });

  it('retorna no-op seguro fora do Provider (retrocompatibilidade com testes isolados)', () => {
    const { result } = renderHook(() => useCinematicEffects());
    expect(result.current.settings.enabled).toBe(false);
    expect(() => result.current.triggerEffect('confetti')).not.toThrow();
    expect(() => result.current.triggerCelebrationSalvo()).not.toThrow();
    expect(() => result.current.updateSettings({ enabled: true })).not.toThrow();
  });

  it('recupera de JSON corrompido no localStorage e persiste atualizações', () => {
    window.localStorage.setItem(CINEMATIC_EFFECTS_STORAGE_KEY, '{invalid-json');
    const { result } = renderHook(() => useCinematicEffects(), { wrapper });

    expect(result.current.settings).toEqual(DEFAULT_CINEMATIC_SETTINGS);

    act(() => {
      result.current.updateSettings({ enabled: true, mode: 'michael_bay', soundEnabled: false });
    });

    const saved = JSON.parse(
      window.localStorage.getItem(CINEMATIC_EFFECTS_STORAGE_KEY) || '{}',
    );
    expect(saved).toEqual({
      enabled: true,
      mode: 'michael_bay',
      soundEnabled: false,
      screenShake: true,
      cursorSparkles: true,
    });
  });

  it('ignora triggerEffect quando desativado, exceto com { force: true }, e centraliza explosão fullscreen com rotação', () => {
    const { result } = renderHook(() => useCinematicEffects(), { wrapper });

    act(() => {
      result.current.triggerEffect('confetti', { x: 100, y: 200 });
    });
    expect(result.current.activeEffects).toHaveLength(0);
    expect(retroSounds.playRetroSound).not.toHaveBeenCalled();

    act(() => {
      result.current.triggerEffect('explosion', { x: 120, y: 240 }, { force: true });
    });
    expect(result.current.activeEffects).toHaveLength(1);
    const fx = result.current.activeEffects[0];
    expect(isExplosionEffectType(fx.type)).toBe(true);
    expect(fx.x).toBe(window.innerWidth / 2);
    expect(fx.y).toBe(window.innerHeight / 2);
    expect(typeof fx.rotationDeg).toBe('number');
    expect(fx.rotationDeg).toBeGreaterThanOrEqual(-180);
    expect(fx.rotationDeg).toBeLessThanOrEqual(180);
    expect(retroSounds.playRetroSound).toHaveBeenCalledWith('explosion');

    // Auto-limpeza após duração máxima + margem
    act(() => {
      vi.advanceTimersByTime(1100);
    });
    expect(result.current.activeEffects).toHaveLength(0);
  });

  it('sorteia explosões entre os 6 estilos sem repetir os últimos 2 disparos', () => {
    const { result } = renderHook(() => useCinematicEffects(), { wrapper });

    act(() => {
      result.current.updateSettings({ enabled: true, mode: 'themed' });
    });

    const picked: string[] = [];
    for (let i = 0; i < 8; i++) {
      act(() => {
        result.current.triggerEffect('explosion', { x: 100, y: 100 });
      });
      const last = result.current.activeEffects[result.current.activeEffects.length - 1];
      picked.push(last.type);
    }

    for (let i = 0; i < picked.length; i++) {
      expect(EXPLOSION_EFFECT_TYPES).toContain(picked[i]);
      if (i >= 1) expect(picked[i]).not.toBe(picked[i - 1]);
      if (i >= 2) expect(picked[i]).not.toBe(picked[i - 2]);
    }
  });

  it('no modo michael_bay transforma qualquer efeito em explosão aleatória com rotação', () => {
    const { result } = renderHook(() => useCinematicEffects(), { wrapper });

    act(() => {
      result.current.updateSettings({ enabled: true, mode: 'michael_bay' });
    });

    act(() => {
      result.current.triggerEffect('confetti', { x: 50, y: 80 });
      result.current.triggerEffect('plant_care', { x: 150, y: 180 });
    });

    expect(result.current.activeEffects).toHaveLength(2);
    expect(isExplosionEffectType(result.current.activeEffects[0].type)).toBe(true);
    expect(isExplosionEffectType(result.current.activeEffects[1].type)).toBe(true);
    expect(result.current.activeEffects[1].type).not.toBe(result.current.activeEffects[0].type);
    expect(typeof result.current.activeEffects[0].rotationDeg).toBe('number');
    expect(result.current.shakeNonce).toBe(2);
  });

  it('no modo party_time alterna confetti e fireworks e adiciona confete extra na salva', () => {
    const { result } = renderHook(() => useCinematicEffects(), { wrapper });

    act(() => {
      result.current.updateSettings({ enabled: true, mode: 'party_time' });
    });

    act(() => {
      result.current.triggerEffect('plant_care', { x: 80, y: 90 });
      result.current.triggerEffect('sparkle_burst', { x: 120, y: 150 });
    });

    expect(result.current.activeEffects[0].type).toBe('confetti');
    expect(result.current.activeEffects[1].type).toBe('fireworks');

    act(() => {
      result.current.triggerCelebrationSalvo();
      vi.advanceTimersByTime(200);
    });
    const confettiCount = result.current.activeEffects.filter((fx) => fx.type === 'confetti').length;
    expect(confettiCount).toBeGreaterThanOrEqual(2);
  });

  it('anexa label retrô RPG ao efeito habit_check', () => {
    const { result } = renderHook(() => useCinematicEffects(), { wrapper });

    act(() => {
      result.current.updateSettings({ enabled: true, mode: 'themed' });
    });

    act(() => {
      result.current.triggerEffect('habit_check', { x: 140, y: 180 });
      result.current.triggerEffect('habit_check', { x: 180, y: 200 });
    });

    expect(result.current.activeEffects[0].type).toBe('habit_check');
    expect(result.current.activeEffects[0].label).toBeTruthy();
    expect(result.current.activeEffects[1].label).not.toBe(
      result.current.activeEffects[0].label,
    );
  });

  it('dispara salva de fogos escalonada e limpa timers ao desmontar', () => {
    const { result, unmount } = renderHook(() => useCinematicEffects(), { wrapper });

    act(() => {
      result.current.updateSettings({ enabled: true, mode: 'themed' });
    });

    act(() => {
      result.current.triggerCelebrationSalvo();
    });

    expect(result.current.activeEffects).toHaveLength(1);
    expect(result.current.activeEffects[0].type).toBe('fireworks');

    act(() => {
      vi.advanceTimersByTime(450);
    });
    expect(result.current.activeEffects.length).toBeGreaterThanOrEqual(3);

    unmount();
    expect(() => vi.runAllTimers()).not.toThrow();
  });

  it('em modo michael_bay a salva vira chuva de explosões aleatórias', () => {
    const { result } = renderHook(() => useCinematicEffects(), { wrapper });

    act(() => {
      result.current.updateSettings({ enabled: true, mode: 'michael_bay' });
    });

    act(() => {
      result.current.triggerCelebrationSalvo();
    });

    expect(result.current.activeEffects).toHaveLength(1);
    expect(isExplosionEffectType(result.current.activeEffects[0].type)).toBe(true);
  });

  it('respeita prefers-reduced-motion: reduz salva para 1 fogo e desativa screen shake', () => {
    mockMatchMedia(true);
    const { result } = renderHook(() => useCinematicEffects(), { wrapper });

    expect(result.current.prefersReducedMotion).toBe(true);

    act(() => {
      result.current.updateSettings({ enabled: true, screenShake: true });
    });

    act(() => {
      result.current.triggerEffect('explosion', { x: 100, y: 100 });
    });
    expect(result.current.shakeNonce).toBe(0);

    act(() => {
      result.current.triggerCelebrationSalvo();
    });
    act(() => {
      vi.advanceTimersByTime(500);
    });

    const fireworks = result.current.activeEffects.filter((fx) => fx.type === 'fireworks');
    expect(fireworks).toHaveLength(1);
  });

  it('preserva transição celestial dia/noite em qualquer modo e toca chimes específicos', () => {
    const { result } = renderHook(() => useCinematicEffects(), { wrapper });

    act(() => {
      result.current.updateSettings({ enabled: true, mode: 'michael_bay' });
    });

    act(() => {
      result.current.triggerEffect('theme_to_dark', { x: 10, y: 10 });
    });
    expect(result.current.activeEffects[0].type).toBe('theme_to_dark');
    expect(result.current.activeEffects[0].x).toBe(window.innerWidth / 2);
    expect(retroSounds.playRetroSound).toHaveBeenCalledWith('night_chime');
    expect(result.current.shakeNonce).toBe(0);

    act(() => {
      result.current.updateSettings({ mode: 'party_time' });
    });

    act(() => {
      result.current.triggerEffect('theme_to_light', { x: 20, y: 20 });
    });
    expect(result.current.activeEffects[1].type).toBe('theme_to_light');
    expect(retroSounds.playRetroSound).toHaveBeenCalledWith('dawn_chime');
  });
});
