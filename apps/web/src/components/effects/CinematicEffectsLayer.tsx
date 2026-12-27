import { useEffect, useRef, useState, type CSSProperties } from 'react';
import { createPortal } from 'react-dom';
import {
  useCinematicEffects,
  type ActiveCinematicEffect,
} from '../../contexts/CinematicEffectsContext';
import {
  EFFECT_CATALOG,
  isExplosionEffectType,
  type CelestialEffectSpec,
  type ParticleEffectSpec,
  type SpriteGridSpec,
  type SpriteStripSpec,
} from './effect-catalog';

const MAX_CURSOR_SPARKLES = 20;
const SPARKLE_THROTTLE_MS = 50;
const SPARKLE_MIN_DISTANCE_PX = 14;
const SPARKLE_LIFETIME_MS = 520;
const SHAKE_DURATION_MS = 420;

const SPARKLE_COLORS = ['#fbbf24', '#f59e0b', '#818cf8', '#34d399', '#fde68a'];

interface CursorSparkle {
  id: number;
  x: number;
  y: number;
  size: number;
  color: string;
}

function computeSpriteDimensions(
  spec: SpriteStripSpec | SpriteGridSpec,
  scale: number,
  prefersReducedMotion: boolean,
): { width: number; height: number; showFlash: boolean } {
  let baseHeight = spec.sizePx;

  if (spec.fullscreen) {
    const vw = typeof window !== 'undefined' ? window.innerWidth : 1024;
    const vh = typeof window !== 'undefined' ? window.innerHeight : 768;
    baseHeight = prefersReducedMotion
      ? Math.min(360, Math.round(Math.min(vw, vh) * 0.6))
      : Math.max(480, Math.round(Math.max(vw, vh) * 1.05));
  }

  const height = Math.round(baseHeight * scale);
  const width = Math.round(height * (spec.aspectRatio ?? 1));
  const showFlash = Boolean(spec.fullscreen && !prefersReducedMotion && scale >= 0.85);

  return { width, height, showFlash };
}

/**
 * Faixa horizontal de spritesheet renderizada via CSS puro `steps(frames, end)`
 * (zero loop JS de requestAnimationFrame).
 */
function StripSpriteEffect({
  effect,
  spec,
  prefersReducedMotion,
}: {
  effect: ActiveCinematicEffect;
  spec: SpriteStripSpec;
  prefersReducedMotion: boolean;
}) {
  const scale = effect.scale ?? 1;
  const { width, height, showFlash } = computeSpriteDimensions(
    spec,
    scale,
    prefersReducedMotion,
  );
  const category = isExplosionEffectType(effect.type) ? 'explosion' : effect.type;

  return (
    <>
      {showFlash && (
        <div
          data-testid="cinematic-explosion-flash"
          className="ht-explosion-flash fixed inset-0"
        />
      )}
      <div
        data-testid={`cinematic-effect-${effect.type}`}
        data-effect-kind="strip"
        data-effect-category={category}
        data-rotation={effect.rotationDeg ?? 0}
        style={{
          position: 'absolute',
          left: effect.x,
          top: effect.y,
          width,
          height,
          overflow: 'hidden',
          transform: effect.rotationDeg
            ? `translate(-50%, -50%) rotate(${effect.rotationDeg}deg)`
            : 'translate(-50%, -50%)',
          filter: effect.hueRotate ? `hue-rotate(${effect.hueRotate}deg)` : undefined,
        }}
      >
        <img
          src={spec.src}
          alt=""
          draggable={false}
          className={spec.pixelated ? 'pixelated select-none' : 'select-none'}
          style={{
            display: 'block',
            width: spec.frames * width,
            height,
            maxWidth: 'none',
            animation: `ht-sprite-strip ${spec.durationMs}ms steps(${spec.frames}, end) forwards`,
          }}
        />
      </div>
    </>
  );
}

/**
 * Spritesheet em grade 2D (confete, fogos e explosões em grid).
 */
function GridSpriteEffect({
  effect,
  spec,
  prefersReducedMotion,
}: {
  effect: ActiveCinematicEffect;
  spec: SpriteGridSpec;
  prefersReducedMotion: boolean;
}) {
  const [frame, setFrame] = useState(0);

  useEffect(() => {
    let rafId = 0;
    const startTime = performance.now();

    const step = (now: number) => {
      const elapsed = now - startTime;
      const nextFrame = Math.min(
        spec.frames - 1,
        Math.floor((elapsed / spec.durationMs) * spec.frames),
      );
      setFrame(nextFrame);
      if (elapsed < spec.durationMs) {
        rafId = window.requestAnimationFrame(step);
      }
    };

    rafId = window.requestAnimationFrame(step);
    return () => window.cancelAnimationFrame(rafId);
  }, [spec.durationMs, spec.frames]);

  const col = frame % spec.cols;
  const row = Math.floor(frame / spec.cols);
  const scale = effect.scale ?? 1;
  const { width, height, showFlash } = computeSpriteDimensions(
    spec,
    scale,
    prefersReducedMotion,
  );
  const category = isExplosionEffectType(effect.type) ? 'explosion' : effect.type;

  return (
    <>
      {showFlash && (
        <div
          data-testid="cinematic-explosion-flash"
          className="ht-explosion-flash fixed inset-0"
        />
      )}
      <div
        data-testid={`cinematic-effect-${effect.type}`}
        data-effect-kind="grid"
        data-effect-category={category}
        data-rotation={effect.rotationDeg ?? 0}
        style={{
          position: 'absolute',
          left: effect.x,
          top: effect.y,
          width,
          height,
          overflow: 'hidden',
          transform: effect.rotationDeg
            ? `translate(-50%, -50%) rotate(${effect.rotationDeg}deg)`
            : 'translate(-50%, -50%)',
          filter: effect.hueRotate ? `hue-rotate(${effect.hueRotate}deg)` : undefined,
        }}
      >
        <img
          src={spec.src}
          alt=""
          draggable={false}
          className={spec.pixelated ? 'pixelated select-none' : 'select-none'}
          style={{
            display: 'block',
            width: spec.cols * width,
            height: spec.rows * height,
            maxWidth: 'none',
            transform: `translate3d(-${col * width}px, -${row * height}px, 0)`,
          }}
        />
      </div>
    </>
  );
}

interface BurstParticleConfig {
  tx: number;
  ty: number;
  color: string;
  size: number;
  shape: 'square' | 'drop' | 'leaf';
}

const PARTICLE_CONFIGS: Record<ParticleEffectSpec['variant'], BurstParticleConfig[]> = {
  sparkle_burst: [
    { tx: -34, ty: -26, color: '#fbbf24', size: 8, shape: 'square' },
    { tx: 0, ty: -42, color: '#fde68a', size: 8, shape: 'square' },
    { tx: 34, ty: -24, color: '#818cf8', size: 8, shape: 'square' },
    { tx: 42, ty: 6, color: '#34d399', size: 6, shape: 'square' },
    { tx: 26, ty: 32, color: '#fbbf24', size: 8, shape: 'square' },
    { tx: -4, ty: 36, color: '#a5b4fc', size: 6, shape: 'square' },
    { tx: -32, ty: 26, color: '#34d399', size: 8, shape: 'square' },
    { tx: -42, ty: -2, color: '#fde68a', size: 6, shape: 'square' },
  ],
  led_flash: [
    { tx: 0, ty: -44, color: '#fde047', size: 8, shape: 'square' },
    { tx: 32, ty: -32, color: '#fbbf24', size: 8, shape: 'square' },
    { tx: 44, ty: 0, color: '#facc15', size: 8, shape: 'square' },
    { tx: 32, ty: 32, color: '#f59e0b', size: 6, shape: 'square' },
    { tx: 0, ty: 44, color: '#fde047', size: 8, shape: 'square' },
    { tx: -32, ty: 32, color: '#fbbf24', size: 6, shape: 'square' },
    { tx: -44, ty: 0, color: '#facc15', size: 8, shape: 'square' },
    { tx: -32, ty: -32, color: '#f59e0b', size: 8, shape: 'square' },
  ],
  plant_care: [
    { tx: -28, ty: -38, color: '#38bdf8', size: 8, shape: 'drop' },
    { tx: -8, ty: -52, color: '#34d399', size: 9, shape: 'leaf' },
    { tx: 14, ty: -46, color: '#0ea5e9', size: 8, shape: 'drop' },
    { tx: 32, ty: -32, color: '#10b981', size: 9, shape: 'leaf' },
    { tx: -38, ty: -16, color: '#7dd3fc', size: 7, shape: 'drop' },
    { tx: 36, ty: -12, color: '#6ee7b7', size: 8, shape: 'leaf' },
    { tx: -14, ty: -28, color: '#22c55e', size: 7, shape: 'leaf' },
    { tx: 18, ty: -26, color: '#38bdf8', size: 7, shape: 'drop' },
  ],
};

function ParticleBurstEffect({
  effect,
  spec,
}: {
  effect: ActiveCinematicEffect;
  spec: ParticleEffectSpec;
}) {
  const particles = PARTICLE_CONFIGS[spec.variant];

  return (
    <div
      data-testid={`cinematic-effect-${effect.type}`}
      data-effect-kind="particles"
      style={{
        position: 'absolute',
        left: effect.x,
        top: effect.y,
        width: 0,
        height: 0,
      }}
    >
      {spec.variant === 'led_flash' && (
        <div
          className="ht-led-halo"
          style={{
            position: 'absolute',
            left: -28,
            top: -28,
            width: 56,
            height: 56,
            borderRadius: '9999px',
            background:
              'radial-gradient(circle, rgba(254,240,138,0.85) 0%, rgba(251,191,36,0.35) 55%, rgba(251,191,36,0) 75%)',
          }}
        />
      )}

      {particles.map((particle, idx) => {
        const style = {
          position: 'absolute',
          left: -particle.size / 2,
          top: -particle.size / 2,
          width: particle.size,
          height: particle.size,
          backgroundColor: particle.color,
          borderRadius:
            particle.shape === 'drop'
              ? '0 50% 50% 50%'
              : particle.shape === 'leaf'
              ? '50% 0 50% 0'
              : '1px',
          '--tx': `${particle.tx}px`,
          '--ty': `${particle.ty}px`,
          animationDuration: `${spec.durationMs}ms`,
        } as CSSProperties;

        return (
          <span
            key={idx}
            className="ht-particle-burst pixelated"
            style={style}
          />
        );
      })}
    </div>
  );
}

const LEVELUP_SPARKS: Array<{ tx: number; ty: number; color: string; size: number }> = [
  { tx: -46, ty: -22, color: '#fbbf24', size: 8 },
  { tx: -34, ty: -48, color: '#34d399', size: 7 },
  { tx: -12, ty: -58, color: '#fde047', size: 8 },
  { tx: 16, ty: -56, color: '#f97316', size: 7 },
  { tx: 38, ty: -44, color: '#34d399', size: 8 },
  { tx: 48, ty: -18, color: '#fbbf24', size: 7 },
  { tx: 40, ty: 16, color: '#fde047', size: 6 },
  { tx: 18, ty: 32, color: '#10b981', size: 7 },
  { tx: -20, ty: 30, color: '#f59e0b', size: 7 },
  { tx: -42, ty: 14, color: '#34d399', size: 6 },
];

/**
 * Efeito retrô estilo RPG "Level Up" para check-in individual de hábitos:
 * anel de energia expansivo, faíscas pixel art e callout flutuante (+1 🔥 / UP! ✨ / NICE! ⚡ / GG! ⭐).
 */
function HabitLevelUpEffect({
  effect,
  prefersReducedMotion,
}: {
  effect: ActiveCinematicEffect;
  prefersReducedMotion: boolean;
}) {
  const label = effect.label ?? '+1 🔥';

  return (
    <div
      data-testid="cinematic-effect-habit_check"
      data-effect-kind="habit_levelup"
      style={{
        position: 'absolute',
        left: effect.x,
        top: effect.y,
        width: 0,
        height: 0,
      }}
    >
      {!prefersReducedMotion && (
        <>
          <span
            data-testid="habit-levelup-ring"
            className="ht-levelup-ring"
            style={{
              position: 'absolute',
              left: -26,
              top: -26,
              width: 52,
              height: 52,
              borderRadius: '9999px',
              border: '3px solid #fbbf24',
              boxShadow: '0 0 12px rgba(16, 185, 129, 0.65)',
            }}
          />

          {LEVELUP_SPARKS.map((spark, idx) => (
            <span
              key={idx}
              className="ht-particle-burst pixelated"
              style={
                {
                  position: 'absolute',
                  left: -spark.size / 2,
                  top: -spark.size / 2,
                  width: spark.size,
                  height: spark.size,
                  backgroundColor: spark.color,
                  borderRadius: '1px',
                  '--tx': `${spark.tx}px`,
                  '--ty': `${spark.ty}px`,
                  animationDuration: '680ms',
                } as CSSProperties
              }
            />
          ))}
        </>
      )}

      <span
        data-testid="habit-levelup-label"
        className={
          prefersReducedMotion
            ? 'ht-gentle-fade font-mono text-sm font-extrabold tracking-wide whitespace-nowrap select-none'
            : 'ht-levelup-float font-mono text-base font-extrabold tracking-wide whitespace-nowrap select-none'
        }
        style={{
          position: 'absolute',
          left: 0,
          top: -16,
          color: '#fef08a',
          textShadow:
            '-2px -2px 0 #0f172a, 2px -2px 0 #0f172a, -2px 2px 0 #0f172a, 2px 2px 0 #0f172a, 0 3px 0 #059669',
        }}
      >
        {label}
      </span>
    </div>
  );
}

const CELESTIAL_SPARKLES: Array<{
  top: string;
  left: string;
  size: number;
  delayMs: number;
  nightColor: string;
  dayColor: string;
}> = [
  { top: '14%', left: '18%', size: 6, delayMs: 80, nightColor: '#e0e7ff', dayColor: '#fde047' },
  { top: '20%', left: '78%', size: 8, delayMs: 140, nightColor: '#fde68a', dayColor: '#fbbf24' },
  { top: '10%', left: '42%', size: 5, delayMs: 220, nightColor: '#ffffff', dayColor: '#fef08a' },
  { top: '34%', left: '26%', size: 7, delayMs: 180, nightColor: '#a5b4fc', dayColor: '#f59e0b' },
  { top: '30%', left: '68%', size: 6, delayMs: 60, nightColor: '#ffffff', dayColor: '#fde047' },
  { top: '16%', left: '62%', size: 5, delayMs: 260, nightColor: '#c7d2fe', dayColor: '#fb923c' },
  { top: '42%', left: '44%', size: 8, delayMs: 120, nightColor: '#fde68a', dayColor: '#fef08a' },
  { top: '24%', left: '34%', size: 4, delayMs: 300, nightColor: '#e0e7ff', dayColor: '#fbbf24' },
  { top: '38%', left: '82%', size: 5, delayMs: 200, nightColor: '#a5b4fc', dayColor: '#fde047' },
  { top: '12%', left: '86%', size: 6, delayMs: 100, nightColor: '#ffffff', dayColor: '#f59e0b' },
];

/**
 * Transição celestial dia/noite em pixel art usando sprites CC0 de Sol e Lua
 * (`pixel-sun.png` e `pixel-moon.png` por Umplix), véu de céu e estrelas/faíscas solares.
 */
function CelestialTransitionEffect({
  effect,
  spec,
  prefersReducedMotion,
}: {
  effect: ActiveCinematicEffect;
  spec: CelestialEffectSpec;
  prefersReducedMotion: boolean;
}) {
  const isToDark = spec.variant === 'to_dark';
  const departingSrc = isToDark ? spec.sunSrc : spec.moonSrc;
  const arrivingSrc = isToDark ? spec.moonSrc : spec.sunSrc;

  return (
    <div
      data-testid={`cinematic-effect-${effect.type}`}
      data-effect-kind="celestial"
      className="fixed inset-0"
    >
      {prefersReducedMotion ? (
        <div
          style={{
            position: 'absolute',
            top: '28%',
            left: '50%',
            width: 96,
            height: 96,
            transform: 'translate(-50%, -50%)',
          }}
        >
          <img
            src={arrivingSrc}
            alt=""
            draggable={false}
            data-testid="celestial-arriving-sprite"
            className="pixelated ht-gentle-fade select-none h-24 w-24"
          />
        </div>
      ) : (
        <>
          <div
            data-testid="celestial-sky-veil"
            className={`fixed inset-0 ${
              isToDark ? 'ht-sky-veil-night' : 'ht-sky-veil-day'
            }`}
          />

          {CELESTIAL_SPARKLES.map((item, idx) => (
            <span
              key={idx}
              data-testid="celestial-sparkle"
              className="ht-star-twinkle pixelated"
              style={{
                position: 'absolute',
                top: item.top,
                left: item.left,
                width: item.size,
                height: item.size,
                backgroundColor: isToDark ? item.nightColor : item.dayColor,
                animationDelay: `${item.delayMs}ms`,
              }}
            />
          ))}

          <div
            style={{
              position: 'absolute',
              top: '28%',
              left: '50%',
              width: 0,
              height: 0,
            }}
          >
            <img
              src={departingSrc}
              alt=""
              draggable={false}
              data-testid="celestial-departing-sprite"
              className="pixelated ht-celestial-set select-none"
              style={{
                position: 'absolute',
                left: 0,
                top: 0,
                width: 88,
                height: 88,
                maxWidth: 'none',
                filter: isToDark
                  ? 'drop-shadow(0 0 18px rgba(251, 191, 36, 0.7))'
                  : 'drop-shadow(0 0 18px rgba(165, 180, 252, 0.75))',
              }}
            />
            <img
              src={arrivingSrc}
              alt=""
              draggable={false}
              data-testid="celestial-arriving-sprite"
              className="pixelated ht-celestial-rise select-none"
              style={{
                position: 'absolute',
                left: 0,
                top: 0,
                width: 112,
                height: 112,
                maxWidth: 'none',
                filter: isToDark
                  ? 'drop-shadow(0 0 26px rgba(129, 140, 248, 0.85))'
                  : 'drop-shadow(0 0 28px rgba(253, 224, 71, 0.9))',
              }}
            />
          </div>
        </>
      )}
    </div>
  );
}

/**
 * Camada fixa renderizada via portal em document.body que exibe explosões fullscreen
 * aleatórias, confetes, fogos de artifício, Level Up retrô em hábitos, partículas temáticas,
 * screen shake temporário e rastro opcional de sparkles pixel art no cursor (pointer: fine).
 */
export function CinematicEffectsLayer() {
  const { settings, prefersReducedMotion, activeEffects, shakeNonce } =
    useCinematicEffects();
  const [sparkles, setSparkles] = useState<CursorSparkle[]>([]);
  const sparkleIdRef = useRef(0);
  const lastSparkleRef = useRef({ time: 0, x: -999, y: -999 });
  const sparkleTimersRef = useRef<Set<number>>(new Set());

  // Screen shake temporário no #root (sem deixar transform persistente)
  useEffect(() => {
    if (shakeNonce === 0) return;
    if (!settings.screenShake || prefersReducedMotion) return;
    if (typeof document === 'undefined') return;

    const rootEl = document.getElementById('root');
    if (!rootEl) return;

    rootEl.classList.remove('ht-screen-shake');
    void rootEl.offsetWidth;
    rootEl.classList.add('ht-screen-shake');

    const timerId = window.setTimeout(() => {
      rootEl.classList.remove('ht-screen-shake');
    }, SHAKE_DURATION_MS);

    return () => {
      window.clearTimeout(timerId);
      rootEl.classList.remove('ht-screen-shake');
    };
  }, [shakeNonce, settings.screenShake, prefersReducedMotion]);

  // Rastro de sparkles pixel art no cursor (apenas desktop pointer: fine)
  useEffect(() => {
    if (
      !settings.enabled ||
      !settings.cursorSparkles ||
      prefersReducedMotion ||
      typeof window === 'undefined' ||
      typeof window.matchMedia !== 'function'
    ) {
      return;
    }

    if (!window.matchMedia('(pointer: fine)').matches) {
      return;
    }

    const handlePointerMove = (event: PointerEvent) => {
      if (event.pointerType && event.pointerType !== 'mouse') return;
      if (!Number.isFinite(event.clientX) || !Number.isFinite(event.clientY)) return;

      const now = Date.now();
      const last = lastSparkleRef.current;
      if (now - last.time < SPARKLE_THROTTLE_MS) return;

      const dx = event.clientX - last.x;
      const dy = event.clientY - last.y;
      if (Math.hypot(dx, dy) < SPARKLE_MIN_DISTANCE_PX) return;

      lastSparkleRef.current = { time: now, x: event.clientX, y: event.clientY };

      const id = ++sparkleIdRef.current;
      const color = SPARKLE_COLORS[id % SPARKLE_COLORS.length];
      const size = id % 2 === 0 ? 6 : 8;

      setSparkles((prev) => {
        const next = [
          ...prev,
          { id, x: event.clientX, y: event.clientY, size, color },
        ];
        return next.length > MAX_CURSOR_SPARKLES
          ? next.slice(next.length - MAX_CURSOR_SPARKLES)
          : next;
      });

      const timerId = window.setTimeout(() => {
        sparkleTimersRef.current.delete(timerId);
        setSparkles((prev) => prev.filter((item) => item.id !== id));
      }, SPARKLE_LIFETIME_MS);

      sparkleTimersRef.current.add(timerId);
    };

    window.addEventListener('pointermove', handlePointerMove, { passive: true });
    return () => {
      window.removeEventListener('pointermove', handlePointerMove);
      sparkleTimersRef.current.forEach((timerId) => window.clearTimeout(timerId));
      sparkleTimersRef.current.clear();
      setSparkles([]);
    };
  }, [settings.enabled, settings.cursorSparkles, prefersReducedMotion]);

  if (typeof document === 'undefined') return null;

  return createPortal(
    <div
      data-testid="cinematic-effects-layer"
      aria-hidden="true"
      className="pointer-events-none fixed inset-0 z-[9999] overflow-hidden"
    >
      {sparkles.map((sparkle) => (
        <span
          key={sparkle.id}
          data-testid="cursor-sparkle"
          className="ht-cursor-sparkle pixelated"
          style={{
            position: 'absolute',
            left: sparkle.x - sparkle.size / 2,
            top: sparkle.y - sparkle.size / 2,
            width: sparkle.size,
            height: sparkle.size,
            backgroundColor: sparkle.color,
          }}
        />
      ))}

      {activeEffects.map((effect) => {
        const spec = EFFECT_CATALOG[effect.type];
        if (spec.kind === 'strip') {
          return (
            <StripSpriteEffect
              key={effect.id}
              effect={effect}
              spec={spec}
              prefersReducedMotion={prefersReducedMotion}
            />
          );
        }
        if (spec.kind === 'grid') {
          return (
            <GridSpriteEffect
              key={effect.id}
              effect={effect}
              spec={spec}
              prefersReducedMotion={prefersReducedMotion}
            />
          );
        }
        if (spec.kind === 'habit_levelup') {
          return (
            <HabitLevelUpEffect
              key={effect.id}
              effect={effect}
              prefersReducedMotion={prefersReducedMotion}
            />
          );
        }
        if (spec.kind === 'celestial') {
          return (
            <CelestialTransitionEffect
              key={effect.id}
              effect={effect}
              spec={spec}
              prefersReducedMotion={prefersReducedMotion}
            />
          );
        }
        return <ParticleBurstEffect key={effect.id} effect={effect} spec={spec} />;
      })}
    </div>,
    document.body,
  );
}
