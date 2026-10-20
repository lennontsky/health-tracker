import React, { useEffect, useState } from 'react';
import type {
  HabitFrequency,
  HabitInput,
  HabitRitual,
  HabitWithProgress,
} from '@health-tracker/shared';
import { HABIT_RITUAL_METADATA } from '@health-tracker/shared';
import { X, Target } from 'lucide-react';

interface HabitFormModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSave: (data: HabitInput) => Promise<void>;
  initialData?: HabitWithProgress | null;
}

const EMOJI_PRESETS = [
  { icon: '💧', label: 'Água' },
  { icon: '🏃', label: 'Corrida' },
  { icon: '🧘', label: 'Meditação' },
  { icon: '📖', label: 'Leitura' },
  { icon: '🥗', label: 'Saudável' },
  { icon: '💤', label: 'Sono' },
  { icon: '💊', label: 'Vitaminas' },
  { icon: '📵', label: 'Sem Telas' },
  { icon: '🚶', label: 'Caminhada' },
  { icon: '🎯', label: 'Foco' },
  { icon: '✨', label: 'Hábito' },
];

const COLOR_PRESETS = [
  '#3B82F6', // Blue
  '#10B981', // Emerald
  '#6366F1', // Indigo
  '#F59E0B', // Amber
  '#EC4899', // Pink
  '#8B5CF6', // Purple
  '#14B8A6', // Teal
  '#F97316', // Orange
];

const DAYS = [
  { value: 1, label: 'Seg' },
  { value: 2, label: 'Ter' },
  { value: 3, label: 'Qua' },
  { value: 4, label: 'Qui' },
  { value: 5, label: 'Sex' },
  { value: 6, label: 'Sáb' },
  { value: 0, label: 'Dom' },
];

export const HabitFormModal: React.FC<HabitFormModalProps> = ({
  isOpen,
  onClose,
  onSave,
  initialData,
}) => {
  const [name, setName] = useState('');
  const [description, setDescription] = useState('');
  const [frequency, setFrequency] = useState<HabitFrequency>('daily');
  const [targetDaysPerWeek, setTargetDaysPerWeek] = useState(3);
  const [customDays, setCustomDays] = useState<number[]>([1, 2, 3, 4, 5]);
  const [targetCount, setTargetCount] = useState(1);
  const [unit, setUnit] = useState('');
  const [ritual, setRitual] = useState<HabitRitual>('anytime');
  const [icon, setIcon] = useState('✨');
  const [color, setColor] = useState('#10B981');
  const [isArchived, setIsArchived] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (initialData) {
      setName(initialData.name);
      setDescription(initialData.description || '');
      setFrequency(initialData.frequency);
      setTargetDaysPerWeek(initialData.targetDaysPerWeek || 3);
      setCustomDays(initialData.customDays || [1, 2, 3, 4, 5]);
      setTargetCount(initialData.targetCount || 1);
      setUnit(initialData.unit || '');
      setRitual(initialData.ritual);
      setIcon(initialData.icon || '✨');
      setColor(initialData.color || '#10B981');
      setIsArchived(initialData.isArchived || false);
      setError(null);
    } else {
      setName('');
      setDescription('');
      setFrequency('daily');
      setTargetDaysPerWeek(3);
      setCustomDays([1, 2, 3, 4, 5]);
      setTargetCount(1);
      setUnit('');
      setRitual('anytime');
      setIcon('💧');
      setColor('#10B981');
      setIsArchived(false);
      setError(null);
    }
  }, [initialData, isOpen]);

  if (!isOpen) return null;

  const toggleCustomDay = (day: number) => {
    if (customDays.includes(day)) {
      if (customDays.length > 1) {
        setCustomDays(customDays.filter((d) => d !== day));
      }
    } else {
      setCustomDays([...customDays, day]);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);

    if (!name.trim()) {
      setError('Informe o nome do hábito');
      return;
    }

    try {
      setIsSubmitting(true);
      await onSave({
        name: name.trim(),
        description: description.trim() || null,
        frequency,
        targetDaysPerWeek: frequency === 'weekly' ? targetDaysPerWeek : null,
        customDays: frequency === 'custom_days' ? customDays : null,
        targetCount,
        unit: unit.trim() || null,
        ritual,
        icon,
        color,
        isArchived,
      });
      onClose();
    } catch (err: any) {
      setError(err.message || 'Falha ao salvar hábito');
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4 backdrop-blur-sm">
      <div className="w-full max-w-lg rounded-2xl bg-white shadow-xl dark:bg-slate-900 border border-slate-200 dark:border-slate-800 flex flex-col max-h-[90vh] overflow-hidden">
        {/* Header */}
        <div className="flex items-center justify-between border-b border-slate-100 p-4 dark:border-slate-800">
          <div className="flex items-center gap-2">
            <Target className="h-5 w-5 text-indigo-500" />
            <h2 className="text-base font-semibold text-slate-800 dark:text-slate-100">
              {initialData ? 'Editar Hábito' : 'Novo Hábito ou Meta'}
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800 hover:text-slate-600 dark:hover:text-slate-200"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        {/* Form Body */}
        <form onSubmit={handleSubmit} className="flex-1 overflow-y-auto p-4 space-y-4">
          {error && (
            <div className="rounded-lg bg-rose-50 p-3 text-xs text-rose-600 dark:bg-rose-950/40 dark:text-rose-400">
              {error}
            </div>
          )}

          {/* Icon and Name */}
          <div>
            <label className="text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1 block">
              Nome do Hábito *
            </label>
            <div className="flex gap-2">
              <span className="flex h-10 w-10 items-center justify-center rounded-lg border border-slate-200 bg-slate-50 text-xl dark:border-slate-700 dark:bg-slate-800">
                {icon}
              </span>
              <input
                type="text"
                required
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="Ex: Beber 2L de água, Meditar 10 min, Treinar"
                className="flex-1 rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm text-slate-800 placeholder-slate-400 focus:border-indigo-500 focus:outline-none focus:ring-1 focus:ring-indigo-500 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100"
              />
            </div>
          </div>

          {/* Emoji Presets */}
          <div>
            <label className="text-xs font-semibold text-slate-500 dark:text-slate-400 mb-1.5 block">
              Ícone / Emoji:
            </label>
            <div className="flex flex-wrap gap-1.5">
              {EMOJI_PRESETS.map((p) => (
                <button
                  key={p.icon}
                  type="button"
                  onClick={() => setIcon(p.icon)}
                  className={`h-8 w-8 rounded-lg border text-base flex items-center justify-center transition-all ${
                    icon === p.icon
                      ? 'border-indigo-500 bg-indigo-50 shadow-sm ring-2 ring-indigo-500/30 dark:bg-indigo-950'
                      : 'border-slate-200 bg-slate-50 hover:bg-slate-100 dark:border-slate-700 dark:bg-slate-800'
                  }`}
                >
                  {p.icon}
                </button>
              ))}
            </div>
          </div>

          {/* Ritual Grouping */}
          <div>
            <label className="text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1.5 block">
              Ritual de Rotina
            </label>
            <div className="grid grid-cols-2 gap-2">
              {(Object.keys(HABIT_RITUAL_METADATA) as HabitRitual[]).map((rKey) => {
                const meta = HABIT_RITUAL_METADATA[rKey];
                const isSelected = ritual === rKey;
                return (
                  <button
                    key={rKey}
                    type="button"
                    onClick={() => setRitual(rKey)}
                    className={`flex items-center gap-2 rounded-lg border p-2 text-left text-xs transition-all ${
                      isSelected
                        ? 'border-indigo-500 bg-indigo-50 font-semibold text-indigo-900 dark:bg-indigo-950/60 dark:text-indigo-200 ring-2 ring-indigo-500/30'
                        : 'border-slate-200 bg-white text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-300'
                    }`}
                  >
                    <span className="text-base">{meta.icon}</span>
                    <div className="truncate">
                      <div className="font-medium">{meta.label}</div>
                    </div>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Frequency */}
          <div>
            <label className="text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1.5 block">
              Frequência
            </label>
            <div className="grid grid-cols-3 gap-2">
              <button
                type="button"
                onClick={() => setFrequency('daily')}
                className={`rounded-lg border p-2 text-xs font-medium text-center transition-all ${
                  frequency === 'daily'
                    ? 'border-indigo-500 bg-indigo-50 text-indigo-900 dark:bg-indigo-950/60 dark:text-indigo-200 ring-2 ring-indigo-500/30'
                    : 'border-slate-200 bg-white text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-300'
                }`}
              >
                Todos os dias
              </button>
              <button
                type="button"
                onClick={() => setFrequency('weekly')}
                className={`rounded-lg border p-2 text-xs font-medium text-center transition-all ${
                  frequency === 'weekly'
                    ? 'border-indigo-500 bg-indigo-50 text-indigo-900 dark:bg-indigo-950/60 dark:text-indigo-200 ring-2 ring-indigo-500/30'
                    : 'border-slate-200 bg-white text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-300'
                }`}
              >
                Meta Semanal
              </button>
              <button
                type="button"
                onClick={() => setFrequency('custom_days')}
                className={`rounded-lg border p-2 text-xs font-medium text-center transition-all ${
                  frequency === 'custom_days'
                    ? 'border-indigo-500 bg-indigo-50 text-indigo-900 dark:bg-indigo-950/60 dark:text-indigo-200 ring-2 ring-indigo-500/30'
                    : 'border-slate-200 bg-white text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-300'
                }`}
              >
                Dias Específicos
              </button>
            </div>

            {frequency === 'weekly' && (
              <div className="mt-2.5 rounded-lg border border-slate-200 bg-slate-50 p-3 dark:border-slate-800 dark:bg-slate-800/40">
                <div className="flex items-center justify-between text-xs">
                  <span className="font-medium text-slate-700 dark:text-slate-300">
                    Quantos dias por semana?
                  </span>
                  <span className="font-bold text-indigo-600 dark:text-indigo-400">
                    {targetDaysPerWeek} dias / sem
                  </span>
                </div>
                <input
                  type="range"
                  min={1}
                  max={7}
                  value={targetDaysPerWeek}
                  onChange={(e) => setTargetDaysPerWeek(Number(e.target.value))}
                  className="mt-2 w-full accent-indigo-600"
                />
              </div>
            )}

            {frequency === 'custom_days' && (
              <div className="mt-2.5 flex justify-between gap-1">
                {DAYS.map((d) => {
                  const isSelected = customDays.includes(d.value);
                  return (
                    <button
                      key={d.value}
                      type="button"
                      onClick={() => toggleCustomDay(d.value)}
                      className={`h-9 flex-1 rounded-lg border text-xs font-semibold transition-all ${
                        isSelected
                          ? 'border-indigo-600 bg-indigo-600 text-white shadow-sm'
                          : 'border-slate-200 bg-slate-50 text-slate-600 hover:bg-slate-100 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-300'
                      }`}
                    >
                      {d.label}
                    </button>
                  );
                })}
              </div>
            )}
          </div>

          {/* Quantitative target (optional) */}
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1 block">
                Meta por vez
              </label>
              <input
                type="number"
                min={1}
                value={targetCount}
                onChange={(e) => setTargetCount(Math.max(1, Number(e.target.value)))}
                className="w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm text-slate-800 focus:border-indigo-500 focus:outline-none focus:ring-1 focus:ring-indigo-500 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100"
              />
            </div>
            <div>
              <label className="text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1 block">
                Unidade (Opcional)
              </label>
              <input
                type="text"
                value={unit}
                onChange={(e) => setUnit(e.target.value)}
                placeholder="Ex: litros, páginas, min"
                className="w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm text-slate-800 placeholder-slate-400 focus:border-indigo-500 focus:outline-none focus:ring-1 focus:ring-indigo-500 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100"
              />
            </div>
          </div>

          {/* Description / Notes */}
          <div>
            <label className="text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1 block">
              Motivação / Descrição (Opcional)
            </label>
            <textarea
              rows={2}
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="Ex: Deixar a garrafa na mesa de trabalho logo pela manhã..."
              className="w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm text-slate-800 placeholder-slate-400 focus:border-indigo-500 focus:outline-none focus:ring-1 focus:ring-indigo-500 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100 resize-none"
            />
          </div>

          {/* Color selector */}
          <div>
            <label className="text-xs font-semibold text-slate-500 dark:text-slate-400 mb-1.5 block">
              Cor do Hábito:
            </label>
            <div className="flex gap-2">
              {COLOR_PRESETS.map((c) => (
                <button
                  key={c}
                  type="button"
                  onClick={() => setColor(c)}
                  style={{ backgroundColor: c }}
                  className={`h-6 w-6 rounded-full transition-transform ${
                    color === c ? 'scale-125 ring-2 ring-indigo-500 ring-offset-2' : 'hover:scale-110'
                  }`}
                />
              ))}
            </div>
          </div>

          {/* Footer actions */}
          <div className="flex items-center justify-end gap-2 pt-3 border-t border-slate-100 dark:border-slate-800">
            <button
              type="button"
              onClick={onClose}
              className="rounded-lg border border-slate-200 px-4 py-2 text-xs font-medium text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:text-slate-300 dark:hover:bg-slate-800 transition-colors"
            >
              Cancelar
            </button>
            <button
              type="submit"
              disabled={isSubmitting}
              className="rounded-lg bg-indigo-600 px-4 py-2 text-xs font-medium text-white hover:bg-indigo-700 shadow-sm transition-colors disabled:opacity-50"
            >
              {isSubmitting ? 'Salvando...' : initialData ? 'Salvar Alterações' : 'Criar Hábito'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};
