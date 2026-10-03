import { MOOD_SCALE } from '@health-tracker/shared';

type MoodScaleSelectorProps = {
  value: number | null;
  onChange: (score: number) => void;
};

/**
 * Grade com os 11 níveis da escala clínica de humor (-5 a +5), cada um com
 * cor e rótulo próprios conforme RF01 do README do projeto.
 */
export function MoodScaleSelector({ value, onChange }: MoodScaleSelectorProps) {
  const sortedByScore = [...MOOD_SCALE].sort((a, b) => b.score - a.score);

  return (
    <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
      {sortedByScore.map((entry) => {
        const isSelected = value === entry.score;

        return (
          <button
            key={entry.score}
            type="button"
            onClick={() => onChange(entry.score)}
            className={`flex items-center justify-between rounded-lg border px-3 py-2 text-left transition-colors ${
              isSelected
                ? 'border-transparent text-white shadow'
                : 'border-slate-200 bg-white text-slate-700 hover:border-slate-300 dark:border-slate-800 dark:bg-slate-900 dark:text-slate-200 dark:hover:border-slate-700'
            }`}
            style={isSelected ? { backgroundColor: entry.color } : undefined}
          >
            <span className="flex items-center gap-2">
              <span
                className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full text-xs font-bold"
                style={{
                  backgroundColor: isSelected ? 'rgba(255,255,255,0.25)' : entry.color,
                  color: isSelected ? '#fff' : '#fff',
                }}
              >
                {entry.score > 0 ? `+${entry.score}` : entry.score}
              </span>
              <span className="text-sm font-medium">{entry.label}</span>
            </span>
          </button>
        );
      })}
    </div>
  );
}
