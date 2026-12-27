export type RetroSoundProfile =
  | 'explosion'
  | 'confetti'
  | 'fireworks'
  | 'powerup'
  | 'water_drop'
  | 'led_zap'
  | 'blip'
  | 'night_chime'
  | 'dawn_chime';

let sharedAudioContext: AudioContext | null = null;

function getAudioContext(): AudioContext | null {
  if (typeof window === 'undefined') return null;

  try {
    const AudioCtx =
      window.AudioContext ||
      (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
    if (!AudioCtx) return null;

    if (!sharedAudioContext) {
      sharedAudioContext = new AudioCtx();
    }

    if (sharedAudioContext.state === 'suspended') {
      void sharedAudioContext.resume().catch(() => {
        // Degradação silenciosa quando autoplay estiver bloqueado
      });
    }

    return sharedAudioContext;
  } catch {
    return null;
  }
}

function createNoiseBuffer(ctx: AudioContext, durationSec: number): AudioBuffer {
  const sampleRate = ctx.sampleRate || 44100;
  const length = Math.max(1, Math.floor(sampleRate * durationSec));
  const buffer = ctx.createBuffer(1, length, sampleRate);
  const data = buffer.getChannelData(0);
  for (let i = 0; i < length; i++) {
    data[i] = Math.random() * 2 - 1;
  }
  return buffer;
}

function playTone(
  ctx: AudioContext,
  options: {
    type: OscillatorType;
    startFreq: number;
    endFreq?: number;
    startTime: number;
    duration: number;
    peakGain: number;
  },
) {
  const osc = ctx.createOscillator();
  const gain = ctx.createGain();
  osc.type = options.type;
  osc.frequency.setValueAtTime(options.startFreq, options.startTime);
  if (options.endFreq !== undefined) {
    osc.frequency.exponentialRampToValueAtTime(
      Math.max(1, options.endFreq),
      options.startTime + options.duration,
    );
  }

  gain.gain.setValueAtTime(0.0001, options.startTime);
  gain.gain.linearRampToValueAtTime(options.peakGain, options.startTime + 0.01);
  gain.gain.exponentialRampToValueAtTime(0.0001, options.startTime + options.duration);

  osc.connect(gain);
  gain.connect(ctx.destination);
  osc.start(options.startTime);
  osc.stop(options.startTime + options.duration + 0.02);
}

/**
 * Reproduz um efeito sonoro retrô sintetizado localmente via Web Audio API.
 * Nunca lança exceção em ambientes sem suporte (ex.: jsdom ou autoplay bloqueado).
 */
export function playRetroSound(profile: RetroSoundProfile): void {
  const ctx = getAudioContext();
  if (!ctx) return;

  try {
    const now = ctx.currentTime;

    switch (profile) {
      case 'explosion': {
        const pitch = 0.85 + Math.random() * 0.33;
        // Ruído branco filtrado decaindo
        const noise = ctx.createBufferSource();
        noise.buffer = createNoiseBuffer(ctx, 0.58);
        const filter = ctx.createBiquadFilter();
        filter.type = 'lowpass';
        filter.frequency.setValueAtTime(1300 * pitch, now);
        filter.frequency.exponentialRampToValueAtTime(65 * pitch, now + 0.58);
        const noiseGain = ctx.createGain();
        noiseGain.gain.setValueAtTime(0.32, now);
        noiseGain.gain.exponentialRampToValueAtTime(0.0001, now + 0.58);
        noise.connect(filter);
        filter.connect(noiseGain);
        noiseGain.connect(ctx.destination);
        noise.start(now);
        noise.stop(now + 0.6);

        // Sub-grave sawtooth descendente
        playTone(ctx, {
          type: 'sawtooth',
          startFreq: 140 * pitch,
          endFreq: 26 * pitch,
          startTime: now,
          duration: 0.52,
          peakGain: 0.24,
        });
        break;
      }

      case 'confetti': {
        // Estalo curto (pop)
        const noise = ctx.createBufferSource();
        noise.buffer = createNoiseBuffer(ctx, 0.045);
        const filter = ctx.createBiquadFilter();
        filter.type = 'highpass';
        filter.frequency.setValueAtTime(1200, now);
        const popGain = ctx.createGain();
        popGain.gain.setValueAtTime(0.14, now);
        popGain.gain.exponentialRampToValueAtTime(0.0001, now + 0.045);
        noise.connect(filter);
        filter.connect(popGain);
        popGain.connect(ctx.destination);
        noise.start(now);
        noise.stop(now + 0.05);

        // Acorde alegre ascendente (C5 -> E5 -> G5)
        const notes = [523.25, 659.25, 783.99];
        notes.forEach((freq, idx) => {
          playTone(ctx, {
            type: 'triangle',
            startFreq: freq,
            startTime: now + idx * 0.045,
            duration: 0.14,
            peakGain: 0.14,
          });
        });
        break;
      }

      case 'fireworks': {
        // Estouro crepitante filtrado
        const noise = ctx.createBufferSource();
        noise.buffer = createNoiseBuffer(ctx, 0.28);
        const filter = ctx.createBiquadFilter();
        filter.type = 'bandpass';
        filter.frequency.setValueAtTime(1800, now);
        filter.Q.setValueAtTime(0.8, now);
        const burstGain = ctx.createGain();
        burstGain.gain.setValueAtTime(0.18, now);
        burstGain.gain.exponentialRampToValueAtTime(0.0001, now + 0.28);
        noise.connect(filter);
        filter.connect(burstGain);
        burstGain.connect(ctx.destination);
        noise.start(now);
        noise.stop(now + 0.3);

        // Brilho agudo (A5 -> C6)
        playTone(ctx, {
          type: 'triangle',
          startFreq: 880,
          endFreq: 1046.5,
          startTime: now + 0.02,
          duration: 0.16,
          peakGain: 0.1,
        });
        break;
      }

      case 'powerup': {
        // Arpejo 8-bit ascendente (C5 -> E5 -> G5 -> C6) com leve variação de pitch
        const pitch = 0.96 + Math.random() * 0.12;
        const notes = [523.25, 659.25, 783.99, 1046.5];
        notes.forEach((freq, idx) => {
          playTone(ctx, {
            type: idx % 2 === 0 ? 'square' : 'triangle',
            startFreq: freq * pitch,
            startTime: now + idx * 0.05,
            duration: 0.09,
            peakGain: 0.09,
          });
        });
        break;
      }

      case 'water_drop': {
        playTone(ctx, {
          type: 'sine',
          startFreq: 360,
          endFreq: 820,
          startTime: now,
          duration: 0.14,
          peakGain: 0.16,
        });
        break;
      }

      case 'led_zap': {
        playTone(ctx, {
          type: 'triangle',
          startFreq: 880,
          endFreq: 1320,
          startTime: now,
          duration: 0.11,
          peakGain: 0.13,
        });
        playTone(ctx, {
          type: 'square',
          startFreq: 1760,
          endFreq: 980,
          startTime: now,
          duration: 0.04,
          peakGain: 0.05,
        });
        break;
      }

      case 'blip': {
        playTone(ctx, {
          type: 'triangle',
          startFreq: 659.25,
          endFreq: 880,
          startTime: now,
          duration: 0.095,
          peakGain: 0.12,
        });
        break;
      }

      case 'night_chime': {
        const notes = [880, 659.25, 523.25, 392];
        notes.forEach((freq, idx) => {
          playTone(ctx, {
            type: idx % 2 === 0 ? 'triangle' : 'sine',
            startFreq: freq,
            startTime: now + idx * 0.065,
            duration: 0.22,
            peakGain: 0.11,
          });
        });
        break;
      }

      case 'dawn_chime': {
        const notes = [523.25, 659.25, 783.99, 987.77, 1046.5];
        notes.forEach((freq, idx) => {
          playTone(ctx, {
            type: 'triangle',
            startFreq: freq,
            startTime: now + idx * 0.055,
            duration: 0.18,
            peakGain: 0.11,
          });
        });
        break;
      }
    }
  } catch {
    // Falha silenciosa em ambientes restritos
  }
}

/** Utilitário para testes: reseta o singleton do AudioContext. */
export function __resetRetroSoundContextForTests(): void {
  sharedAudioContext = null;
}
