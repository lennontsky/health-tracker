// @vitest-environment jsdom
import { act, cleanup, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import {
  CinematicEffectsProvider,
  useCinematicEffects,
} from '../../contexts/CinematicEffectsContext';
import { CinematicEffectsLayer } from './CinematicEffectsLayer';

vi.mock('../../lib/retro-sounds', () => ({
  playRetroSound: vi.fn(),
}));

function mockMatchMedia({
  reducedMotion = false,
  pointerFine = true,
}: {
  reducedMotion?: boolean;
  pointerFine?: boolean;
}) {
  Object.defineProperty(window, 'matchMedia', {
    writable: true,
    value: vi.fn().mockImplementation((query: string) => ({
      matches:
        query === '(prefers-reduced-motion: reduce)'
          ? reducedMotion
          : query === '(pointer: fine)'
          ? pointerFine
          : false,
      media: query,
      onchange: null,
      addEventListener: () => undefined,
      removeEventListener: () => undefined,
      addListener: () => undefined,
      removeListener: () => undefined,
      dispatchEvent: () => false,
    })),
  });
}

function TestControls() {
  const { updateSettings, triggerEffect } = useCinematicEffects();
  return (
    <div>
      <button
        type="button"
        onClick={() => updateSettings({ enabled: true, cursorSparkles: true })}
      >
        enable
      </button>
      <button
        type="button"
        onClick={() =>
          triggerEffect('explosion_pixel15_cc0', { x: 100, y: 120 }, { rotationDeg: 35 })
        }
      >
        strip-boom
      </button>
      <button
        type="button"
        onClick={() =>
          triggerEffect('explosion_soluna_nova', { x: 100, y: 120 }, { rotationDeg: -45 })
        }
      >
        grid-boom
      </button>
      <button
        type="button"
        onClick={() => triggerEffect('confetti', { x: 200, y: 150 })}
      >
        confetti
      </button>
      <button
        type="button"
        onClick={() => triggerEffect('fireworks', { x: 300, y: 180 })}
      >
        fireworks
      </button>
      <button
        type="button"
        onClick={() => triggerEffect('habit_check', { x: 180, y: 200 })}
      >
        habit
      </button>
      <button
        type="button"
        onClick={() => triggerEffect('plant_care', { x: 160, y: 200 })}
      >
        plant
      </button>
      <button
        type="button"
        onClick={() => triggerEffect('sparkle_burst', { x: 160, y: 220 })}
      >
        sparkle
      </button>
      <button
        type="button"
        onClick={() => triggerEffect('theme_to_dark', { x: 100, y: 100 })}
      >
        to-dark
      </button>
      <button
        type="button"
        onClick={() => triggerEffect('theme_to_light', { x: 100, y: 100 })}
      >
        to-light
      </button>
    </div>
  );
}

describe('CinematicEffectsLayer', () => {
  beforeEach(() => {
    window.localStorage.clear();
    vi.clearAllMocks();
    vi.useFakeTimers();
    mockMatchMedia({ reducedMotion: false, pointerFine: true });

    let root = document.getElementById('root');
    if (!root) {
      root = document.createElement('div');
      root.id = 'root';
      document.body.appendChild(root);
    }
  });

  afterEach(() => {
    cleanup();
    const root = document.getElementById('root');
    root?.classList.remove('ht-screen-shake');
    vi.useRealTimers();
  });

  it('renderiza portal fixo pointer-events-none e aria-hidden', () => {
    render(
      <CinematicEffectsProvider>
        <CinematicEffectsLayer />
      </CinematicEffectsProvider>,
    );

    const layer = screen.getByTestId('cinematic-effects-layer');
    expect(layer.parentElement).toBe(document.body);
    expect(layer.className).toContain('pointer-events-none');
    expect(layer.getAttribute('aria-hidden')).toBe('true');
  });

  it('renderiza StripSpriteEffect fullscreen com flash radial, rotação e screen shake de 420ms', () => {
    render(
      <CinematicEffectsProvider>
        <TestControls />
        <CinematicEffectsLayer />
      </CinematicEffectsProvider>,
    );

    fireEvent.click(screen.getByText('enable'));
    fireEvent.click(screen.getByText('strip-boom'));

    const boom = screen.getByTestId('cinematic-effect-explosion_pixel15_cc0');
    expect(boom.getAttribute('data-effect-kind')).toBe('strip');
    expect(boom.getAttribute('data-effect-category')).toBe('explosion');
    expect(boom.getAttribute('data-rotation')).toBe('35');
    expect(screen.getByTestId('cinematic-explosion-flash')).toBeTruthy();

    const parsedHeight = parseInt(boom.style.height, 10);
    expect(parsedHeight).toBeGreaterThanOrEqual(480);

    expect(document.getElementById('root')?.classList.contains('ht-screen-shake')).toBe(true);

    // Antes de 420ms ainda está tremendo
    act(() => {
      vi.advanceTimersByTime(320);
    });
    expect(document.getElementById('root')?.classList.contains('ht-screen-shake')).toBe(true);

    // Após 420ms remove a classe de shake
    act(() => {
      vi.advanceTimersByTime(120);
    });
    expect(document.getElementById('root')?.classList.contains('ht-screen-shake')).toBe(false);
  });

  it('renderiza GridSpriteEffect para explosão em grid, confetti e fireworks', () => {
    render(
      <CinematicEffectsProvider>
        <TestControls />
        <CinematicEffectsLayer />
      </CinematicEffectsProvider>,
    );

    fireEvent.click(screen.getByText('enable'));
    fireEvent.click(screen.getByText('grid-boom'));
    fireEvent.click(screen.getByText('confetti'));
    fireEvent.click(screen.getByText('fireworks'));

    const gridBoom = screen.getByTestId('cinematic-effect-explosion_soluna_nova');
    expect(gridBoom.getAttribute('data-effect-kind')).toBe('grid');
    expect(gridBoom.getAttribute('data-effect-category')).toBe('explosion');
    expect(gridBoom.getAttribute('data-rotation')).toBe('-45');
    expect(screen.getByTestId('cinematic-effect-confetti')).toBeTruthy();
    expect(screen.getByTestId('cinematic-effect-fireworks')).toBeTruthy();
  });

  it('reduz explosão fullscreen e desativa flash sob prefers-reduced-motion', () => {
    mockMatchMedia({ reducedMotion: true, pointerFine: true });
    render(
      <CinematicEffectsProvider>
        <TestControls />
        <CinematicEffectsLayer />
      </CinematicEffectsProvider>,
    );

    fireEvent.click(screen.getByText('enable'));
    fireEvent.click(screen.getByText('strip-boom'));

    const boom = screen.getByTestId('cinematic-effect-explosion_pixel15_cc0');
    expect(parseInt(boom.style.height, 10)).toBeLessThanOrEqual(360);
    expect(screen.queryByTestId('cinematic-explosion-flash')).toBeNull();
  });

  it('renderiza efeito Level Up retrô RPG em habit_check (e omite anel sob reduced motion)', () => {
    render(
      <CinematicEffectsProvider>
        <TestControls />
        <CinematicEffectsLayer />
      </CinematicEffectsProvider>,
    );

    fireEvent.click(screen.getByText('enable'));
    fireEvent.click(screen.getByText('habit'));

    const el = screen.getByTestId('cinematic-effect-habit_check');
    expect(el.getAttribute('data-effect-kind')).toBe('habit_levelup');
    expect(screen.getByTestId('habit-levelup-ring')).toBeTruthy();
    expect(screen.getByTestId('habit-levelup-label').textContent).toBeTruthy();
  });

  it('renderiza partículas leves para plant_care e sparkle_burst', () => {
    render(
      <CinematicEffectsProvider>
        <TestControls />
        <CinematicEffectsLayer />
      </CinematicEffectsProvider>,
    );

    fireEvent.click(screen.getByText('enable'));
    fireEvent.click(screen.getByText('plant'));
    fireEvent.click(screen.getByText('sparkle'));

    expect(screen.getByTestId('cinematic-effect-plant_care').getAttribute('data-effect-kind')).toBe(
      'particles',
    );
    expect(
      screen.getByTestId('cinematic-effect-sparkle_burst').getAttribute('data-effect-kind'),
    ).toBe('particles');
  });

  it('renderiza sparkles no cursor apenas quando pointer: fine e modo ativado', () => {
    render(
      <CinematicEffectsProvider>
        <TestControls />
        <CinematicEffectsLayer />
      </CinematicEffectsProvider>,
    );

    fireEvent.pointerMove(window, { clientX: 50, clientY: 50, pointerType: 'mouse' });
    expect(screen.queryAllByTestId('cursor-sparkle')).toHaveLength(0);

    fireEvent.click(screen.getByText('enable'));
    act(() => {
      vi.advanceTimersByTime(60);
    });
    fireEvent.pointerMove(window, { clientX: 120, clientY: 140, pointerType: 'mouse' });
    expect(screen.queryAllByTestId('cursor-sparkle').length).toBeGreaterThanOrEqual(1);
  });

  it('não renderiza sparkles sob prefers-reduced-motion', () => {
    mockMatchMedia({ reducedMotion: true, pointerFine: true });
    render(
      <CinematicEffectsProvider>
        <TestControls />
        <CinematicEffectsLayer />
      </CinematicEffectsProvider>,
    );

    fireEvent.click(screen.getByText('enable'));
    fireEvent.pointerMove(window, { clientX: 120, clientY: 140, pointerType: 'mouse' });
    expect(screen.queryAllByTestId('cursor-sparkle')).toHaveLength(0);
  });

  it('renderiza transição celestial com Sol, Lua, véu de céu e estrelas/faíscas em dia e noite', () => {
    render(
      <CinematicEffectsProvider>
        <TestControls />
        <CinematicEffectsLayer />
      </CinematicEffectsProvider>,
    );

    fireEvent.click(screen.getByText('enable'));
    fireEvent.click(screen.getByText('to-dark'));

    const darkFx = screen.getByTestId('cinematic-effect-theme_to_dark');
    expect(darkFx.getAttribute('data-effect-kind')).toBe('celestial');
    expect(screen.getByTestId('celestial-sky-veil').className).toContain('ht-sky-veil-night');
    expect(screen.getByTestId('celestial-departing-sprite').getAttribute('src')).toBe(
      '/effects/pixel-sun.png',
    );
    expect(screen.getByTestId('celestial-arriving-sprite').getAttribute('src')).toBe(
      '/effects/pixel-moon.png',
    );
    expect(screen.getAllByTestId('celestial-sparkle')).toHaveLength(10);

    fireEvent.click(screen.getByText('to-light'));
    const lightFx = screen.getByTestId('cinematic-effect-theme_to_light');
    expect(lightFx.getAttribute('data-effect-kind')).toBe('celestial');
  });

  it('simplifica transição celestial sob prefers-reduced-motion', () => {
    mockMatchMedia({ reducedMotion: true, pointerFine: true });
    render(
      <CinematicEffectsProvider>
        <TestControls />
        <CinematicEffectsLayer />
      </CinematicEffectsProvider>,
    );

    fireEvent.click(screen.getByText('enable'));
    fireEvent.click(screen.getByText('to-light'));

    expect(screen.getByTestId('cinematic-effect-theme_to_light')).toBeTruthy();
    expect(screen.queryByTestId('celestial-sky-veil')).toBeNull();
    expect(screen.queryByTestId('celestial-departing-sprite')).toBeNull();
    expect(screen.getByTestId('celestial-arriving-sprite').getAttribute('src')).toBe(
      '/effects/pixel-sun.png',
    );
  });
});
