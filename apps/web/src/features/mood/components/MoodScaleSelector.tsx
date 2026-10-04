import { MOOD_SCALE, getMoodScaleEntry } from '@health-tracker/shared';

type MoodScaleSelectorProps = {
  value: number | null;
  onChange: (score: number) => void;
};

// Escala ordenada de forma linear e contínua: de -5 (depressão grave) a +5 (mania)
const ORDERED_SCALE = [...MOOD_SCALE].sort((a, b) => a.score - b.score);

/**
 * Seletor de humor em formato de régua/slider contínuo linear de -5 a +5 (RF01).
 * Substitui o antigo grid assimétrico, oferecendo modelo mental contínuo,
 * régua com 11 marcos interativos e badge dinâmico do estado clínico atual.
 */
export function MoodScaleSelector({ value, onChange }: MoodScaleSelectorProps) {
  const currentEntry = value !== null ? getMoodScaleEntry(value) : undefined;
  const effectiveValue = value ?? 0;

  // Porcentagem de -5 a +5 (distância total de 10)
  const percentage = Math.min(100, Math.max(0, ((effectiveValue - (-5)) / 10) * 100));

  return (
    <div className="space-y-4">
      {/* 1. Card / Badge dinâmico de destaque do humor selecionado */}
      <div
        data-testid="mood-selected-card"
        className="flex items-center justify-between rounded-xl border p-3 transition-all"
        style={{
          borderColor: currentEntry ? currentEntry.color : 'var(--color-border, #e2e8f0)',
          backgroundColor: currentEntry ? `${currentEntry.color}15` : 'transparent',
        }}
      >
        {currentEntry ? (
          <>
            <div className="flex items-center gap-3 min-w-0">
              <span
                data-testid="mood-score-badge"
                className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full text-sm font-bold text-white shadow-sm"
                style={{ backgroundColor: currentEntry.color }}
              >
                {currentEntry.score > 0 ? `+${currentEntry.score}` : currentEntry.score}
              </span>
              <div className="min-w-0">
                <div className="text-sm font-semibold text-slate-900 dark:text-slate-100 truncate">
                  {currentEntry.label}
                </div>
                <p className="text-xs text-slate-500 dark:text-slate-400 truncate">
                  {currentEntry.description}
                </p>
              </div>
            </div>
            <span
              className="hidden sm:inline-flex shrink-0 items-center rounded-full px-2.5 py-0.5 text-xs font-semibold text-white"
              style={{ backgroundColor: currentEntry.color }}
            >
              Nível {currentEntry.score > 0 ? `+${currentEntry.score}` : currentEntry.score}
            </span>
          </>
        ) : (
          <div className="flex items-center gap-2 py-1 text-xs sm:text-sm text-slate-500 dark:text-slate-400">
            <span>Selecione ou deslize na régua para indicar seu humor (-5 a +5)</span>
          </div>
        )}
      </div>

      {/* 2. Slider contínuo com trilho gradiente */}
      <div className="px-1">
        <div className="relative flex items-center py-2">
          {/* Trilho base gradiente contínuo com a paleta clínica */}
          <div
            className="absolute left-0 right-0 h-2.5 rounded-full opacity-85 shadow-inner transition-opacity"
            style={{
              background:
                'linear-gradient(to right, #7f1d1d 0%, #b91c1c 10%, #dc2626 20%, #ea580c 30%, #f59e0b 40%, #64748b 50%, #22c55e 60%, #16a34a 70%, #0ea5e9 80%, #6366f1 90%, #9333ea 100%)',
            }}
          />

          {/* Marcador central do neutro (0) no meio do trilho */}
          <div
            className="pointer-events-none absolute h-3.5 w-0.5 -ml-px bg-white/80 dark:bg-slate-900/80"
            style={{ left: '50%' }}
            title="Neutro (0)"
          />

          {/* Thumb interativo */}
          <div
            data-testid="mood-slider-thumb"
            className="pointer-events-none absolute h-6 w-6 -ml-3 rounded-full shadow-md transition-all ring-2 ring-white dark:ring-slate-900 flex items-center justify-center text-[10px] font-bold text-white"
            style={{
              left: `${percentage}%`,
              backgroundColor: currentEntry ? currentEntry.color : '#64748b',
              transform: value === null ? 'scale(0.85)' : 'scale(1)',
              opacity: value === null ? 0.7 : 1,
            }}
          >
            {value !== null && (value > 0 ? `+${value}` : value)}
          </div>

          {/* Input range transparente com acessibilidade total */}
          <input
            id="mood-scale-slider"
            data-testid="mood-range-input"
            type="range"
            min={-5}
            max={5}
            step={1}
            value={effectiveValue}
            onChange={(e) => onChange(Number(e.target.value))}
            aria-label="Escala clínica de humor (-5 a +5)"
            aria-valuemin={-5}
            aria-valuemax={5}
            aria-valuenow={effectiveValue}
            aria-valuetext={
              currentEntry
                ? `${currentEntry.score}: ${currentEntry.label} (${currentEntry.description})`
                : 'Não selecionado'
            }
            className="relative z-10 w-full cursor-pointer opacity-0 h-6 touch-manipulation"
          />
        </div>
      </div>

      {/* 3. Régua interativa com botões de acesso direto aos 11 níveis */}
      <div className="flex items-center justify-between gap-1">
        {ORDERED_SCALE.map((entry) => {
          const isSelected = value === entry.score;
          const formattedScore = entry.score > 0 ? `+${entry.score}` : `${entry.score}`;

          return (
            <button
              key={entry.score}
              type="button"
              data-testid={`mood-tick-${entry.score}`}
              title={`${formattedScore}: ${entry.label} (${entry.description})`}
              onClick={() => onChange(entry.score)}
              className={`group flex h-8 flex-1 min-w-0 items-center justify-center rounded-lg text-xs font-semibold transition-all touch-manipulation ${
                isSelected
                  ? 'text-white font-bold shadow-md scale-105 z-10 ring-2 ring-white dark:ring-slate-900'
                  : 'bg-slate-100 text-slate-600 hover:bg-slate-200 hover:text-slate-900 dark:bg-slate-800 dark:text-slate-300 dark:hover:bg-slate-700 dark:hover:text-white'
              }`}
              style={isSelected ? { backgroundColor: entry.color } : undefined}
            >
              <span className="truncate">{formattedScore}</span>
            </button>
          );
        })}
      </div>

      {/* 4. Rótulos dos extremos e ponto central */}
      <div className="flex justify-between text-[11px] font-medium text-slate-500 dark:text-slate-400 px-0.5">
        <span>-5 Crise Depressiva</span>
        <span>0 Neutro</span>
        <span>+5 Mania</span>
      </div>
    </div>
  );
}
