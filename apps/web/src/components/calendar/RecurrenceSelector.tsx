import type {
  RecurrenceFrequency,
  RecurrenceRule,
  RecurrenceEndType,
} from '@health-tracker/shared';
import { RotateCw } from 'lucide-react';

export type RecurrenceSelectorProps = {
  value: RecurrenceRule | null;
  onChange: (rule: RecurrenceRule | null) => void;
  startDate?: string; // ISO string ou YYYY-MM-DD
  disabled?: boolean;
};

const WEEKDAYS = [
  { label: 'Dom', day: 0 },
  { label: 'Seg', day: 1 },
  { label: 'Ter', day: 2 },
  { label: 'Qua', day: 3 },
  { label: 'Qui', day: 4 },
  { label: 'Sex', day: 5 },
  { label: 'Sáb', day: 6 },
];

export function RecurrenceSelector({
  value,
  onChange,
  startDate,
  disabled = false,
}: RecurrenceSelectorProps) {
  const isEnabled = Boolean(value);

  // Determina o dia da semana padrão baseado em startDate (se fornecido)
  const defaultDayOfWeek = startDate
    ? (startDate.length === 10
        ? new Date(`${startDate}T12:00:00`).getDay()
        : new Date(startDate).getDay())
    : new Date().getDay();

  const handleToggle = (checked: boolean) => {
    if (!checked) {
      onChange(null);
    } else {
      onChange({
        frequency: 'weekly',
        interval: 1,
        daysOfWeek: [defaultDayOfWeek],
        endType: 'never',
        count: 10,
        until: null,
      });
    }
  };

  const handleFrequencyChange = (freq: RecurrenceFrequency) => {
    if (!value) return;
    onChange({
      ...value,
      frequency: freq,
      daysOfWeek: freq === 'weekly' ? (value.daysOfWeek && value.daysOfWeek.length > 0 ? value.daysOfWeek : [defaultDayOfWeek]) : [],
    });
  };

  const handleToggleDayOfWeek = (day: number) => {
    if (!value) return;
    const currentDays = value.daysOfWeek || [];
    const newDays = currentDays.includes(day)
      ? currentDays.filter((d) => d !== day)
      : [...currentDays, day].sort();

    onChange({
      ...value,
      daysOfWeek: newDays,
    });
  };

  const handleEndTypeChange = (endType: RecurrenceEndType) => {
    if (!value) return;
    onChange({
      ...value,
      endType,
      count: endType === 'after' ? (value.count || 10) : null,
      until: endType === 'until' ? (value.until || (startDate ? startDate.slice(0, 10) : '')) : null,
    });
  };

  const handleCountChange = (countVal: number) => {
    if (!value) return;
    onChange({
      ...value,
      count: Math.max(1, countVal),
    });
  };

  const handleUntilChange = (dateStr: string) => {
    if (!value) return;
    onChange({
      ...value,
      until: dateStr || null,
    });
  };

  // Validações inline
  const weeklyNoDaysError =
    isEnabled && value?.frequency === 'weekly' && (!value.daysOfWeek || value.daysOfWeek.length === 0);

  const untilBeforeStartError = Boolean(
    isEnabled &&
      value?.endType === 'until' &&
      value.until &&
      startDate &&
      value.until < startDate.slice(0, 10)
  );

  return (
    <div className="space-y-3 rounded-lg border border-slate-200 bg-slate-50/50 p-3 dark:border-slate-800 dark:bg-slate-800/30">
      {/* Switch de Ativação de Recorrência */}
      <div className="flex items-center justify-between">
        <label
          htmlFor="recurrence-toggle"
          className="flex items-center gap-2 cursor-pointer select-none"
        >
          <RotateCw className="h-4 w-4 text-indigo-600 dark:text-indigo-400" />
          <span className="text-xs font-semibold text-slate-800 dark:text-slate-200">
            Repetir evento
          </span>
        </label>
        <input
          type="checkbox"
          id="recurrence-toggle"
          checked={isEnabled}
          disabled={disabled}
          onChange={(e) => handleToggle(e.target.checked)}
          className="h-4 w-4 rounded border-slate-300 text-indigo-600 focus:ring-indigo-500 dark:border-slate-700 dark:bg-slate-800"
        />
      </div>

      {isEnabled && value && (
        <div className="space-y-3 pt-2 border-t border-slate-200 dark:border-slate-800 text-xs">
          {/* Frequência */}
          <div>
            <label className="block text-[11px] font-semibold text-slate-700 dark:text-slate-300 mb-1">
              Frequência
            </label>
            <select
              value={value.frequency}
              disabled={disabled}
              onChange={(e) => handleFrequencyChange(e.target.value as RecurrenceFrequency)}
              className="w-full rounded-lg border border-slate-300 bg-white px-2.5 py-1.5 text-xs text-slate-900 focus:border-indigo-500 focus:outline-none dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100"
            >
              <option value="daily">Diária</option>
              <option value="weekly">Semanal</option>
              <option value="monthly">Mensal</option>
              <option value="yearly">Anual</option>
            </select>
          </div>

          {/* Seleção de dias da semana para repetições semanais */}
          {value.frequency === 'weekly' && (
            <div>
              <label className="block text-[11px] font-semibold text-slate-700 dark:text-slate-300 mb-1.5">
                Repetir em
              </label>
              <div className="flex items-center gap-1.5 flex-wrap">
                {WEEKDAYS.map(({ label, day }) => {
                  const isSelected = value.daysOfWeek?.includes(day);
                  return (
                    <button
                      key={day}
                      type="button"
                      disabled={disabled}
                      onClick={() => handleToggleDayOfWeek(day)}
                      className={`flex h-7 w-8 items-center justify-center rounded-md text-xs font-semibold transition-colors ${
                        isSelected
                          ? 'bg-indigo-600 text-white shadow-xs'
                          : 'border border-slate-300 bg-white text-slate-700 hover:bg-slate-100 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-300 dark:hover:bg-slate-700'
                      }`}
                      aria-pressed={isSelected}
                    >
                      {label}
                    </button>
                  );
                })}
              </div>
              {weeklyNoDaysError && (
                <p className="mt-1 text-[11px] text-red-600 dark:text-red-400">
                  Selecione pelo menos um dia da semana para repetição semanal.
                </p>
              )}
            </div>
          )}

          {/* Condição de Término */}
          <div>
            <label className="block text-[11px] font-semibold text-slate-700 dark:text-slate-300 mb-1.5">
              Termina
            </label>
            <div className="space-y-2">
              {/* Opção 1: Nunca */}
              <label className="flex items-center gap-2 cursor-pointer">
                <input
                  type="radio"
                  name="recurrence-end"
                  value="never"
                  checked={value.endType === 'never' || !value.endType}
                  disabled={disabled}
                  onChange={() => handleEndTypeChange('never')}
                  className="text-indigo-600 focus:ring-indigo-500"
                />
                <span className="text-slate-700 dark:text-slate-300">Nunca</span>
              </label>

              {/* Opção 2: Após X ocorrências */}
              <div className="flex items-center gap-2">
                <label className="flex items-center gap-2 cursor-pointer">
                  <input
                    type="radio"
                    name="recurrence-end"
                    value="after"
                    checked={value.endType === 'after'}
                    disabled={disabled}
                    onChange={() => handleEndTypeChange('after')}
                    className="text-indigo-600 focus:ring-indigo-500"
                  />
                  <span className="text-slate-700 dark:text-slate-300">Após</span>
                </label>
                <input
                  type="number"
                  min="1"
                  max="999"
                  disabled={disabled || value.endType !== 'after'}
                  value={value.count ?? 10}
                  onChange={(e) => handleCountChange(parseInt(e.target.value, 10) || 1)}
                  className="w-16 rounded border border-slate-300 bg-white px-2 py-1 text-xs text-slate-900 focus:border-indigo-500 focus:outline-none disabled:opacity-50 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100"
                />
                <span className="text-slate-700 dark:text-slate-300">ocorrência(s)</span>
              </div>

              {/* Opção 3: Em data limite */}
              <div className="flex items-center gap-2">
                <label className="flex items-center gap-2 cursor-pointer">
                  <input
                    type="radio"
                    name="recurrence-end"
                    value="until"
                    checked={value.endType === 'until'}
                    disabled={disabled}
                    onChange={() => handleEndTypeChange('until')}
                    className="text-indigo-600 focus:ring-indigo-500"
                  />
                  <span className="text-slate-700 dark:text-slate-300">Em</span>
                </label>
                <input
                  type="date"
                  disabled={disabled || value.endType !== 'until'}
                  value={value.until ?? ''}
                  onChange={(e) => handleUntilChange(e.target.value)}
                  className="rounded border border-slate-300 bg-white px-2 py-1 text-xs text-slate-900 focus:border-indigo-500 focus:outline-none disabled:opacity-50 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100"
                />
              </div>

              {untilBeforeStartError && (
                <p className="mt-1 text-[11px] text-red-600 dark:text-red-400">
                  A data limite deve ser igual ou posterior à data de início do evento.
                </p>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
