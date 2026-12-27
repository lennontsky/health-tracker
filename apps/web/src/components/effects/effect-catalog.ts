import type { RetroSoundProfile } from '../../lib/retro-sounds';

export type CinematicEffectMode = 'themed' | 'michael_bay' | 'party_time';

export type ExplosionEffectType =
  | 'explosion'
  | 'explosion_big9'
  | 'explosion_blast15'
  | 'explosion_pixel15_cc0'
  | 'explosion_soluna_fire'
  | 'explosion_soluna_nova';

export type CinematicEffectType =
  | ExplosionEffectType
  | 'habit_check'
  | 'confetti'
  | 'fireworks'
  | 'sparkle_burst'
  | 'led_flash'
  | 'plant_care'
  | 'theme_to_dark'
  | 'theme_to_light';

export function isCelestialEffectType(type: CinematicEffectType): boolean {
  return type === 'theme_to_dark' || type === 'theme_to_light';
}

export const EXPLOSION_EFFECT_TYPES: readonly ExplosionEffectType[] = [
  'explosion',
  'explosion_big9',
  'explosion_blast15',
  'explosion_pixel15_cc0',
  'explosion_soluna_fire',
  'explosion_soluna_nova',
] as const;

export function isExplosionEffectType(
  type: CinematicEffectType,
): type is ExplosionEffectType {
  return (EXPLOSION_EFFECT_TYPES as readonly string[]).includes(type);
}

export interface SpriteStripSpec {
  kind: 'strip';
  src: string;
  frames: number;
  durationMs: number;
  sizePx: number;
  fullscreen?: boolean;
  aspectRatio?: number;
  pixelated: boolean;
  sound: RetroSoundProfile;
  shake: boolean;
}

export interface SpriteGridSpec {
  kind: 'grid';
  src: string;
  cols: number;
  rows: number;
  frames: number;
  durationMs: number;
  sizePx: number;
  fullscreen?: boolean;
  aspectRatio?: number;
  pixelated: boolean;
  sound: RetroSoundProfile;
  shake: boolean;
}

export interface ParticleEffectSpec {
  kind: 'particles';
  variant: 'sparkle_burst' | 'led_flash' | 'plant_care';
  durationMs: number;
  sound: RetroSoundProfile;
  shake: boolean;
}

export interface HabitLevelUpSpec {
  kind: 'habit_levelup';
  durationMs: number;
  sound: RetroSoundProfile;
  shake: boolean;
}

export interface CelestialEffectSpec {
  kind: 'celestial';
  variant: 'to_dark' | 'to_light';
  sunSrc: string;
  moonSrc: string;
  durationMs: number;
  sound: RetroSoundProfile;
  shake: boolean;
}

export type EffectSpec =
  | SpriteStripSpec
  | SpriteGridSpec
  | ParticleEffectSpec
  | HabitLevelUpSpec
  | CelestialEffectSpec;

export const EFFECT_CATALOG: Record<CinematicEffectType, EffectSpec> = {
  explosion: {
    kind: 'strip',
    src: '/effects/pixel-explosion-12.png',
    frames: 12,
    durationMs: 780,
    sizePx: 128,
    fullscreen: true,
    aspectRatio: 1,
    pixelated: true,
    sound: 'explosion',
    shake: true,
  },
  explosion_big9: {
    kind: 'strip',
    src: '/effects/pixel-explosion-9.png',
    frames: 9,
    durationMs: 720,
    sizePx: 128,
    fullscreen: true,
    aspectRatio: 111 / 109,
    pixelated: true,
    sound: 'explosion',
    shake: true,
  },
  explosion_blast15: {
    kind: 'grid',
    src: '/effects/pixel-explosion-15.png',
    cols: 5,
    rows: 3,
    frames: 15,
    durationMs: 840,
    sizePx: 128,
    fullscreen: true,
    aspectRatio: 216 / 209,
    pixelated: true,
    sound: 'explosion',
    shake: true,
  },
  explosion_pixel15_cc0: {
    kind: 'strip',
    src: '/effects/pixel-explosion-15-cc0.png',
    frames: 15,
    durationMs: 820,
    sizePx: 128,
    fullscreen: true,
    aspectRatio: 1,
    pixelated: true,
    sound: 'explosion',
    shake: true,
  },
  explosion_soluna_fire: {
    kind: 'grid',
    src: '/effects/explosion-soluna-03.png',
    cols: 4,
    rows: 4,
    frames: 16,
    durationMs: 760,
    sizePx: 128,
    fullscreen: true,
    aspectRatio: 1,
    pixelated: true,
    sound: 'explosion',
    shake: true,
  },
  explosion_soluna_nova: {
    kind: 'grid',
    src: '/effects/explosion-soluna-21.png',
    cols: 4,
    rows: 4,
    frames: 16,
    durationMs: 800,
    sizePx: 128,
    fullscreen: true,
    aspectRatio: 1,
    pixelated: true,
    sound: 'explosion',
    shake: true,
  },
  habit_check: {
    kind: 'habit_levelup',
    durationMs: 850,
    sound: 'powerup',
    shake: false,
  },
  confetti: {
    kind: 'grid',
    src: '/effects/pixel-confetti.png',
    cols: 8,
    rows: 8,
    frames: 59,
    durationMs: 1150,
    sizePx: 200,
    pixelated: false,
    sound: 'confetti',
    shake: false,
  },
  fireworks: {
    kind: 'grid',
    src: '/effects/pixel-fireworks.png',
    cols: 6,
    rows: 5,
    frames: 30,
    durationMs: 1050,
    sizePx: 220,
    pixelated: false,
    sound: 'fireworks',
    shake: false,
  },
  sparkle_burst: {
    kind: 'particles',
    variant: 'sparkle_burst',
    durationMs: 550,
    sound: 'blip',
    shake: false,
  },
  led_flash: {
    kind: 'particles',
    variant: 'led_flash',
    durationMs: 550,
    sound: 'led_zap',
    shake: false,
  },
  plant_care: {
    kind: 'particles',
    variant: 'plant_care',
    durationMs: 700,
    sound: 'water_drop',
    shake: false,
  },
  theme_to_dark: {
    kind: 'celestial',
    variant: 'to_dark',
    sunSrc: '/effects/pixel-sun.png',
    moonSrc: '/effects/pixel-moon.png',
    durationMs: 1200,
    sound: 'night_chime',
    shake: false,
  },
  theme_to_light: {
    kind: 'celestial',
    variant: 'to_light',
    sunSrc: '/effects/pixel-sun.png',
    moonSrc: '/effects/pixel-moon.png',
    durationMs: 1200,
    sound: 'dawn_chime',
    shake: false,
  },
};
