import { useRef } from 'react';
import {
  Clapperboard,
  Flame,
  Monitor,
  PartyPopper,
  Sparkles,
  Vibrate,
  Volume2,
} from 'lucide-react';
import { Badge, Button, Card } from '../ui';
import { useCinematicEffects } from '../../contexts/CinematicEffectsContext';
import type { CinematicEffectMode } from './effect-catalog';

interface ToggleRowProps {
  id: string;
  label: string;
  description: string;
  checked: boolean;
  disabled?: boolean;
  badge?: string;
  icon: typeof Sparkles;
  onToggle: () => void;
}

function ToggleRow({
  id,
  label,
  description,
  checked,
  disabled = false,
  badge,
  icon: Icon,
  onToggle,
}: ToggleRowProps) {
  return (
    <div
      className={`flex items-center justify-between gap-3 rounded-xl border border-slate-200/70 bg-slate-50/70 px-3.5 py-2.5 dark:border-slate-800 dark:bg-slate-800/50 ${
        disabled ? 'opacity-60' : ''
      }`}
    >
      <div className="flex items-start gap-2.5 min-w-0">
        <Icon className="mt-0.5 h-4 w-4 shrink-0 text-slate-500 dark:text-slate-400" />
        <div className="min-w-0">
          <div className="flex flex-wrap items-center gap-1.5">
            <label
              htmlFor={id}
              className="text-sm font-medium text-slate-800 dark:text-slate-100 cursor-pointer"
            >
              {label}
            </label>
            {badge && (
              <Badge variant="neutral" size="sm">
                {badge}
              </Badge>
            )}
          </div>
          <p className="text-xs text-slate-500 dark:text-slate-400">
            {description}
          </p>
        </div>
      </div>

      <button
        id={id}
        type="button"
        role="switch"
        aria-checked={checked}
        disabled={disabled}
        onClick={onToggle}
        className={`relative inline-flex h-6 w-11 shrink-0 cursor-pointer items-center rounded-full border-2 border-transparent transition-colors focus:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500 disabled:cursor-not-allowed ${
          checked
            ? 'bg-indigo-600 dark:bg-indigo-500'
            : 'bg-slate-300 dark:bg-slate-700'
        }`}
      >
        <span
          className={`inline-block h-4 w-4 transform rounded-full bg-white shadow-xs transition-transform ${
            checked ? 'translate-x-5' : 'translate-x-1'
          }`}
        />
      </button>
    </div>
  );
}

const MODE_OPTIONS: Array<{
  value: CinematicEffectMode;
  title: string;
  description: string;
  icon: typeof Sparkles;
  iconClass: string;
}> = [
  {
    value: 'themed',
    title: 'Temático',
    description:
      'Confete nos remédios e consultas, Level Up retrô nos hábitos, fogos no 100%, explosões gigantes nas contas/parcelas, plantas e listas.',
    icon: Sparkles,
    iconClass: 'text-indigo-500 dark:text-indigo-400',
  },
  {
    value: 'michael_bay',
    title: 'Michael Bay Total 💥',
    description:
      'Explosão gigante em tela cheia (6 estilos aleatórios + rotação) em toda conquista e chuva de explosões no 100%.',
    icon: Flame,
    iconClass: 'text-amber-500',
  },
  {
    value: 'party_time',
    title: 'Festa / Ano Novo Total 🎆',
    description:
      'Alterna confete e fogos de artifício coloridos em todas as conquistas do dia a dia.',
    icon: PartyPopper,
    iconClass: 'text-violet-500 dark:text-violet-400',
  },
];

export function CinematicEffectsSettingsCard() {
  const {
    settings,
    prefersReducedMotion,
    updateSettings,
    triggerEffect,
    triggerCelebrationSalvo,
  } = useCinematicEffects();
  const nextCelestialRef = useRef<'theme_to_dark' | 'theme_to_light'>('theme_to_dark');

  return (
    <Card className="p-5 border-slate-200/80 dark:border-slate-800">
      <div className="flex items-start justify-between gap-4">
        <div className="flex items-start gap-3.5 min-w-0">
          <div className="rounded-xl bg-violet-50 p-2.5 text-violet-600 dark:bg-violet-950/60 dark:text-violet-400 shrink-0">
            <Clapperboard className="h-5 w-5" />
          </div>
          <div className="min-w-0">
            <div className="flex flex-wrap items-center gap-2">
              <h4 className="text-base font-semibold text-slate-800 dark:text-slate-100">
                🎬 Efeitos Cinematográficos
              </h4>
              <Badge variant="violet" size="sm">
                Easter Egg
              </Badge>
            </div>
            <p className="mt-1 text-xs text-slate-500 dark:text-slate-400 leading-relaxed">
              Recompense conquistas do dia a dia com explosões gigantes aleatórias, confete, fogos de artifício, Level Up retrô nos hábitos, transição celestial de Sol e Lua no Dia/Noite e sons 8-bit 100% locais. Salvo apenas neste navegador.
            </p>
          </div>
        </div>

        <button
          id="cinematic-effects-enabled"
          type="button"
          role="switch"
          aria-checked={settings.enabled}
          aria-label="Ativar Efeitos Cinematográficos"
          onClick={() => updateSettings({ enabled: !settings.enabled })}
          className={`relative mt-1 inline-flex h-6 w-11 shrink-0 cursor-pointer items-center rounded-full border-2 border-transparent transition-colors focus:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500 ${
            settings.enabled
              ? 'bg-indigo-600 dark:bg-indigo-500'
              : 'bg-slate-300 dark:bg-slate-700'
          }`}
        >
          <span
            className={`inline-block h-4 w-4 transform rounded-full bg-white shadow-xs transition-transform ${
              settings.enabled ? 'translate-x-5' : 'translate-x-1'
            }`}
          />
        </button>
      </div>

      {/* Seletor de Modo */}
      <div className={`mt-4 space-y-2 ${settings.enabled ? '' : 'opacity-60'}`}>
        <p className="text-xs font-semibold uppercase tracking-wider text-slate-400 dark:text-slate-500">
          Estilo Visual
        </p>
        <div className="grid grid-cols-1 gap-2 sm:grid-cols-3">
          {MODE_OPTIONS.map((option) => {
            const isSelected = settings.mode === option.value;
            const Icon = option.icon;
            return (
              <button
                key={option.value}
                type="button"
                aria-pressed={isSelected}
                disabled={!settings.enabled}
                onClick={() => updateSettings({ mode: option.value })}
                className={`rounded-xl border p-3 text-left transition-all disabled:cursor-not-allowed ${
                  isSelected
                    ? 'border-indigo-500 bg-indigo-50/70 text-indigo-900 dark:border-indigo-500 dark:bg-indigo-950/40 dark:text-indigo-100'
                    : 'border-slate-200 bg-white text-slate-700 hover:border-slate-300 dark:border-slate-800 dark:bg-slate-900 dark:text-slate-200 dark:hover:border-slate-700'
                }`}
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="text-sm font-semibold">{option.title}</span>
                  <Icon className={`h-4 w-4 shrink-0 ${option.iconClass}`} />
                </div>
                <p className="mt-1 text-xs text-slate-500 dark:text-slate-400 leading-snug">
                  {option.description}
                </p>
              </button>
            );
          })}
        </div>
      </div>

      {/* Sub-toggles */}
      <div className="mt-4 space-y-2">
        <ToggleRow
          id="cinematic-cursor-sparkles"
          label="Brilho pixel art no cursor ✨"
          description="Rastro sutil de partículas acompanhando o mouse no computador."
          badge="Desktop"
          icon={Monitor}
          checked={settings.cursorSparkles}
          disabled={!settings.enabled}
          onToggle={() =>
            updateSettings({ cursorSparkles: !settings.cursorSparkles })
          }
        />

        <ToggleRow
          id="cinematic-screen-shake"
          label="Screen shake"
          description="Tremor rápido de tela (~420ms) durante explosões cinematográficas."
          icon={Vibrate}
          checked={settings.screenShake}
          disabled={!settings.enabled}
          onToggle={() => updateSettings({ screenShake: !settings.screenShake })}
        />

        <ToggleRow
          id="cinematic-sound-enabled"
          label="Som retrô 🔊"
          description="Efeitos sonoros 8-bit sintetizados localmente via Web Audio API."
          icon={Volume2}
          checked={settings.soundEnabled}
          disabled={!settings.enabled}
          onToggle={() =>
            updateSettings({ soundEnabled: !settings.soundEnabled })
          }
        />
      </div>

      {prefersReducedMotion && (
        <div
          role="note"
          className="mt-3 rounded-xl border border-amber-200 bg-amber-50/70 px-3.5 py-2.5 text-xs text-amber-800 dark:border-amber-900/50 dark:bg-amber-950/30 dark:text-amber-300"
        >
          Acessibilidade ativa: a preferência <code>prefers-reduced-motion: reduce</code> do sistema está ligada, então screen shake, flash e rastro contínuo do cursor são desativados automaticamente.
        </div>
      )}

      {/* Botões de Preview */}
      <div className="mt-4 flex flex-wrap gap-2.5">
        <Button
          type="button"
          variant="secondary"
          onClick={(e) => triggerEffect('explosion', e, { force: true })}
        >
          Testar Explosão 💥
        </Button>
        <Button
          type="button"
          variant="secondary"
          onClick={() => triggerCelebrationSalvo({ force: true })}
        >
          Testar Fogos 🎆
        </Button>
        <Button
          type="button"
          variant="secondary"
          onClick={() => {
            const next = nextCelestialRef.current;
            nextCelestialRef.current =
              next === 'theme_to_dark' ? 'theme_to_light' : 'theme_to_dark';
            triggerEffect(next, undefined, { force: true });
          }}
        >
          Testar Dia/Noite ☀️🌙
        </Button>
      </div>
    </Card>
  );
}
