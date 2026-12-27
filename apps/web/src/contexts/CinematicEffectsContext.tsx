import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
  type MouseEvent as ReactMouseEvent,
  type ReactNode,
} from 'react';
import {
  EFFECT_CATALOG,
  EXPLOSION_EFFECT_TYPES,
  isCelestialEffectType,
  isExplosionEffectType,
  type CinematicEffectMode,
  type CinematicEffectType,
  type ExplosionEffectType,
} from '../components/effects/effect-catalog';
import { playRetroSound } from '../lib/retro-sounds';

export const CINEMATIC_EFFECTS_STORAGE_KEY = 'ht:cinematic-effects:v1';

const MAX_ACTIVE_EFFECTS = 12;

export interface CinematicEffectsSettings {
  enabled: boolean;
  mode: CinematicEffectMode;
  soundEnabled: boolean;
  screenShake: boolean;
  cursorSparkles: boolean;
}

export const DEFAULT_CINEMATIC_SETTINGS: CinematicEffectsSettings = {
  enabled: false,
  mode: 'themed',
  soundEnabled: true,
  screenShake: true,
  cursorSparkles: true,
};

export interface ActiveCinematicEffect {
  id: string;
  type: CinematicEffectType;
  x: number;
  y: number;
  scale?: number;
  hueRotate?: number;
  rotationDeg?: number;
  label?: string;
}

export type EffectOrigin =
  | { x: number; y: number }
  | MouseEvent
  | ReactMouseEvent<HTMLElement>
  | HTMLElement
  | null
  | undefined;

export interface TriggerEffectOptions {
  force?: boolean;
  scale?: number;
  hueRotate?: number;
  rotationDeg?: number;
  label?: string;
}

export interface CinematicEffectsContextValue {
  settings: CinematicEffectsSettings;
  prefersReducedMotion: boolean;
  activeEffects: ActiveCinematicEffect[];
  shakeNonce: number;
  updateSettings: (patch: Partial<CinematicEffectsSettings>) => void;
  triggerEffect: (
    type: CinematicEffectType,
    origin?: EffectOrigin,
    options?: TriggerEffectOptions,
  ) => void;
  triggerCelebrationSalvo: (options?: { force?: boolean }) => void;
}

const DEFAULT_NOOP_CONTEXT: CinematicEffectsContextValue = {
  settings: DEFAULT_CINEMATIC_SETTINGS,
  prefersReducedMotion: false,
  activeEffects: [],
  shakeNonce: 0,
  updateSettings: () => undefined,
  triggerEffect: () => undefined,
  triggerCelebrationSalvo: () => undefined,
};

const CinematicEffectsContext =
  createContext<CinematicEffectsContextValue>(DEFAULT_NOOP_CONTEXT);

function isValidMode(value: unknown): value is CinematicEffectMode {
  return value === 'themed' || value === 'michael_bay' || value === 'party_time';
}

function loadSettingsFromStorage(): CinematicEffectsSettings {
  if (typeof window === 'undefined') return DEFAULT_CINEMATIC_SETTINGS;
  try {
    const raw = window.localStorage.getItem(CINEMATIC_EFFECTS_STORAGE_KEY);
    if (!raw) return DEFAULT_CINEMATIC_SETTINGS;
    const parsed = JSON.parse(raw) as Partial<CinematicEffectsSettings> | null;
    if (!parsed || typeof parsed !== 'object') return DEFAULT_CINEMATIC_SETTINGS;

    return {
      enabled:
        typeof parsed.enabled === 'boolean'
          ? parsed.enabled
          : DEFAULT_CINEMATIC_SETTINGS.enabled,
      mode: isValidMode(parsed.mode)
        ? parsed.mode
        : DEFAULT_CINEMATIC_SETTINGS.mode,
      soundEnabled:
        typeof parsed.soundEnabled === 'boolean'
          ? parsed.soundEnabled
          : DEFAULT_CINEMATIC_SETTINGS.soundEnabled,
      screenShake:
        typeof parsed.screenShake === 'boolean'
          ? parsed.screenShake
          : DEFAULT_CINEMATIC_SETTINGS.screenShake,
      cursorSparkles:
        typeof parsed.cursorSparkles === 'boolean'
          ? parsed.cursorSparkles
          : DEFAULT_CINEMATIC_SETTINGS.cursorSparkles,
    };
  } catch {
    return DEFAULT_CINEMATIC_SETTINGS;
  }
}

function getViewportCenter(): { x: number; y: number } {
  if (typeof window === 'undefined') return { x: 0, y: 0 };
  return {
    x: window.innerWidth / 2,
    y: window.innerHeight / 2,
  };
}

/**
 * Resolve as coordenadas de origem do efeito a partir de um clique, elemento DOM
 * ou ponto explícito. Faz fallback para o centro da viewport em envios via teclado/modal.
 */
export function resolveEffectOrigin(origin?: EffectOrigin): { x: number; y: number } {
  if (!origin) return getViewportCenter();

  if (
    'x' in origin &&
    'y' in origin &&
    typeof origin.x === 'number' &&
    typeof origin.y === 'number'
  ) {
    return { x: origin.x, y: origin.y };
  }

  if (typeof HTMLElement !== 'undefined' && origin instanceof HTMLElement) {
    const rect = origin.getBoundingClientRect();
    if (rect.width > 0 || rect.height > 0) {
      return {
        x: rect.left + rect.width / 2,
        y: rect.top + rect.height / 2,
      };
    }
    return getViewportCenter();
  }

  if ('clientX' in origin && 'clientY' in origin) {
    if (origin.clientX > 0 || origin.clientY > 0) {
      return { x: origin.clientX, y: origin.clientY };
    }
    const target = origin.currentTarget;
    if (typeof HTMLElement !== 'undefined' && target instanceof HTMLElement) {
      const rect = target.getBoundingClientRect();
      if (rect.width > 0 || rect.height > 0) {
        return {
          x: rect.left + rect.width / 2,
          y: rect.top + rect.height / 2,
        };
      }
    }
  }

  return getViewportCenter();
}

function usePrefersReducedMotion(): boolean {
  const [prefersReducedMotion, setPrefersReducedMotion] = useState<boolean>(() => {
    if (typeof window === 'undefined' || typeof window.matchMedia !== 'function') {
      return false;
    }
    return window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  });

  useEffect(() => {
    if (typeof window === 'undefined' || typeof window.matchMedia !== 'function') {
      return;
    }
    const mediaQuery = window.matchMedia('(prefers-reduced-motion: reduce)');
    const handleChange = (event: MediaQueryListEvent) => {
      setPrefersReducedMotion(event.matches);
    };

    setPrefersReducedMotion(mediaQuery.matches);

    if (typeof mediaQuery.addEventListener === 'function') {
      mediaQuery.addEventListener('change', handleChange);
      return () => mediaQuery.removeEventListener('change', handleChange);
    }

    if (typeof mediaQuery.addListener === 'function') {
      mediaQuery.addListener(handleChange);
      return () => mediaQuery.removeListener(handleChange);
    }

    return undefined;
  }, []);

  return prefersReducedMotion;
}

const SALVO_POSITIONS = [
  { rx: 0.22, ry: 0.3, scale: 1.0, hue: 0 },
  { rx: 0.76, ry: 0.26, scale: 1.12, hue: 45 },
  { rx: 0.48, ry: 0.22, scale: 1.18, hue: 110 },
  { rx: 0.3, ry: 0.56, scale: 0.92, hue: 190 },
  { rx: 0.7, ry: 0.52, scale: 1.05, hue: 270 },
  { rx: 0.52, ry: 0.42, scale: 1.2, hue: 320 },
];

const PARTY_HUES = [0, 45, 110, 190, 270, 320];

const HABIT_CALLOUTS = ['+1 🔥', 'UP! ✨', 'NICE! ⚡', 'GG! ⭐'] as const;

function randomExplosionRotation(): number {
  return Math.round(Math.random() * 360 - 180);
}

export function CinematicEffectsProvider({ children }: { children: ReactNode }) {
  const [settings, setSettings] = useState<CinematicEffectsSettings>(() =>
    loadSettingsFromStorage(),
  );
  const [activeEffects, setActiveEffects] = useState<ActiveCinematicEffect[]>([]);
  const [shakeNonce, setShakeNonce] = useState(0);
  const prefersReducedMotion = usePrefersReducedMotion();

  const settingsRef = useRef(settings);
  const reducedMotionRef = useRef(prefersReducedMotion);
  const timeoutsRef = useRef<Set<number>>(new Set());
  const idCounterRef = useRef(0);
  const recentExplosionsRef = useRef<ExplosionEffectType[]>([]);
  const lastHabitCalloutRef = useRef<string | null>(null);
  const partyToggleRef = useRef(0);

  const pickRandomExplosionType = useCallback((): ExplosionEffectType => {
    const recent = recentExplosionsRef.current;
    const candidates = EXPLOSION_EFFECT_TYPES.filter((t) => !recent.includes(t));
    const pool = candidates.length > 0 ? candidates : EXPLOSION_EFFECT_TYPES;
    const picked = pool[Math.floor(Math.random() * pool.length)];
    recentExplosionsRef.current = [...recent.slice(-1), picked];
    return picked;
  }, []);

  const pickHabitCallout = useCallback((): string => {
    const previous = lastHabitCalloutRef.current;
    const candidates = HABIT_CALLOUTS.filter((label) => label !== previous);
    const pool = candidates.length > 0 ? candidates : HABIT_CALLOUTS;
    const picked = pool[Math.floor(Math.random() * pool.length)];
    lastHabitCalloutRef.current = picked;
    return picked;
  }, []);

  settingsRef.current = settings;
  reducedMotionRef.current = prefersReducedMotion;

  const clearAllTimeouts = useCallback(() => {
    timeoutsRef.current.forEach((timerId) => window.clearTimeout(timerId));
    timeoutsRef.current.clear();
  }, []);

  useEffect(() => {
    if (typeof window === 'undefined') return;
    try {
      window.localStorage.setItem(
        CINEMATIC_EFFECTS_STORAGE_KEY,
        JSON.stringify(settings),
      );
    } catch {
      // Ignora erro de quota ou modo privado restrito
    }
  }, [settings]);

  useEffect(() => {
    if (!settings.enabled) {
      clearAllTimeouts();
      setActiveEffects([]);
    }
  }, [settings.enabled, clearAllTimeouts]);

  useEffect(() => {
    return () => {
      clearAllTimeouts();
    };
  }, [clearAllTimeouts]);

  const updateSettings = useCallback((patch: Partial<CinematicEffectsSettings>) => {
    setSettings((prev) => ({ ...prev, ...patch }));
  }, []);

  const spawnEffect = useCallback(
    (
      type: CinematicEffectType,
      coords: { x: number; y: number },
      options?: {
        scale?: number;
        hueRotate?: number;
        rotationDeg?: number;
        label?: string;
      },
    ) => {
      const spec = EFFECT_CATALOG[type];
      const id = `fx-${++idCounterRef.current}`;

      const item: ActiveCinematicEffect = {
        id,
        type,
        x: coords.x,
        y: coords.y,
        scale: options?.scale,
        hueRotate: options?.hueRotate,
        rotationDeg: options?.rotationDeg,
        label: options?.label,
      };

      setActiveEffects((prev) => {
        const next = [...prev, item];
        return next.length > MAX_ACTIVE_EFFECTS
          ? next.slice(next.length - MAX_ACTIVE_EFFECTS)
          : next;
      });

      const current = settingsRef.current;
      if (current.soundEnabled) {
        playRetroSound(spec.sound);
      }

      if (spec.shake && current.screenShake && !reducedMotionRef.current) {
        setShakeNonce((n) => n + 1);
      }

      const timerId = window.setTimeout(() => {
        timeoutsRef.current.delete(timerId);
        setActiveEffects((prev) => prev.filter((fx) => fx.id !== id));
      }, spec.durationMs + 120);

      timeoutsRef.current.add(timerId);
    },
    [],
  );

  const triggerEffect = useCallback(
    (
      type: CinematicEffectType,
      origin?: EffectOrigin,
      options?: TriggerEffectOptions,
    ) => {
      const current = settingsRef.current;
      if (!current.enabled && !options?.force) return;

      let effectiveType: CinematicEffectType = type;
      let hueRotate = options?.hueRotate;

      if (isCelestialEffectType(type)) {
        effectiveType = type;
      } else if (options?.force) {
        effectiveType = type === 'explosion' ? pickRandomExplosionType() : type;
      } else {
        switch (current.mode) {
          case 'michael_bay':
            effectiveType = pickRandomExplosionType();
            break;
          case 'party_time':
            effectiveType =
              partyToggleRef.current % 2 === 0 ? 'confetti' : 'fireworks';
            hueRotate =
              hueRotate ?? PARTY_HUES[partyToggleRef.current % PARTY_HUES.length];
            partyToggleRef.current += 1;
            break;
          case 'themed':
          default:
            effectiveType = type === 'explosion' ? pickRandomExplosionType() : type;
            break;
        }
      }

      const spec = EFFECT_CATALOG[effectiveType];
      const isExplosion = isExplosionEffectType(effectiveType);
      const isFullscreenBlast =
        (spec.kind === 'strip' || spec.kind === 'grid') && Boolean(spec.fullscreen);
      const coords =
        spec.kind === 'celestial' || (isFullscreenBlast && options?.scale === undefined)
          ? getViewportCenter()
          : resolveEffectOrigin(origin);
      const rotationDeg =
        options?.rotationDeg ?? (isExplosion ? randomExplosionRotation() : undefined);
      const label =
        effectiveType === 'habit_check'
          ? options?.label ?? pickHabitCallout()
          : options?.label;

      spawnEffect(effectiveType, coords, {
        scale: options?.scale,
        hueRotate,
        rotationDeg,
        label,
      });
    },
    [pickHabitCallout, pickRandomExplosionType, spawnEffect],
  );

  const triggerCelebrationSalvo = useCallback(
    (options?: { force?: boolean }) => {
      const current = settingsRef.current;
      if (!current.enabled && !options?.force) return;

      const mode = options?.force ? 'themed' : current.mode;
      const useExplosions = mode === 'michael_bay';

      if (reducedMotionRef.current) {
        const singleType = useExplosions ? pickRandomExplosionType() : 'fireworks';
        spawnEffect(singleType, getViewportCenter(), {
          scale: 1,
          rotationDeg: useExplosions ? randomExplosionRotation() : undefined,
        });
        return;
      }

      const width = typeof window !== 'undefined' ? window.innerWidth : 1024;
      const height = typeof window !== 'undefined' ? window.innerHeight : 768;

      SALVO_POSITIONS.forEach((slot, index) => {
        const delayMs = index * 210;
        const launch = () => {
          const shotType = useExplosions ? pickRandomExplosionType() : 'fireworks';
          spawnEffect(
            shotType,
            {
              x: Math.round(width * slot.rx),
              y: Math.round(height * slot.ry),
            },
            {
              scale: useExplosions ? slot.scale * 0.55 : slot.scale,
              hueRotate: !useExplosions ? slot.hue : undefined,
              rotationDeg: useExplosions ? randomExplosionRotation() : undefined,
            },
          );
        };

        if (delayMs === 0) {
          launch();
        } else {
          const timerId = window.setTimeout(() => {
            timeoutsRef.current.delete(timerId);
            launch();
          }, delayMs);
          timeoutsRef.current.add(timerId);
        }
      });

      if (mode === 'party_time') {
        const timerId = window.setTimeout(() => {
          timeoutsRef.current.delete(timerId);
          spawnEffect('confetti', getViewportCenter(), { scale: 1.15 });
        }, 180);
        timeoutsRef.current.add(timerId);
      }
    },
    [pickRandomExplosionType, spawnEffect],
  );

  const value = useMemo<CinematicEffectsContextValue>(
    () => ({
      settings,
      prefersReducedMotion,
      activeEffects,
      shakeNonce,
      updateSettings,
      triggerEffect,
      triggerCelebrationSalvo,
    }),
    [
      settings,
      prefersReducedMotion,
      activeEffects,
      shakeNonce,
      updateSettings,
      triggerEffect,
      triggerCelebrationSalvo,
    ],
  );

  return (
    <CinematicEffectsContext.Provider value={value}>
      {children}
    </CinematicEffectsContext.Provider>
  );
}

export function useCinematicEffects(): CinematicEffectsContextValue {
  return useContext(CinematicEffectsContext);
}
