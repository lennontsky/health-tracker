import React, { useState } from 'react';
import type { HabitWithProgress } from '@health-tracker/shared';
import { HABIT_RITUAL_METADATA } from '@health-tracker/shared';
import { Check, Flame, MoreVertical, Edit2, Trash2, Archive, RotateCcw } from 'lucide-react';
import {
  resolveEffectOrigin,
  useCinematicEffects,
} from '../../../contexts/CinematicEffectsContext';

interface HabitCardProps {
  habit: HabitWithProgress;
  onCheckIn: (id: string) => Promise<void>;
  onUndoCheckIn: (id: string) => Promise<void>;
  onEdit: (habit: HabitWithProgress) => void;
  onDelete: (id: string) => void;
  onToggleArchive?: (habit: HabitWithProgress) => void;
  willCompleteAllToday?: boolean;
}

export const HabitCard: React.FC<HabitCardProps> = ({
  habit,
  onCheckIn,
  onUndoCheckIn,
  onEdit,
  onDelete,
  onToggleArchive,
  willCompleteAllToday = false,
}) => {
  const [isToggling, setIsToggling] = useState(false);
  const [showMenu, setShowMenu] = useState(false);
  const { triggerEffect, triggerCelebrationSalvo } = useCinematicEffects();

  const ritualMeta = HABIT_RITUAL_METADATA[habit.ritual] || HABIT_RITUAL_METADATA.anytime;

  const handleToggle = async (e: React.MouseEvent<HTMLButtonElement>) => {
    e.stopPropagation();
    const origin = resolveEffectOrigin(e);
    try {
      setIsToggling(true);
      if (habit.isCompletedToday) {
        await onUndoCheckIn(habit.id);
      } else {
        await onCheckIn(habit.id);
        if (willCompleteAllToday) {
          triggerCelebrationSalvo();
        } else {
          triggerEffect('habit_check', origin);
        }
      }
    } finally {
      setIsToggling(false);
    }
  };

  const getFrequencyLabel = () => {
    if (habit.frequency === 'daily') return 'Diário';
    if (habit.frequency === 'weekly') {
      return `${habit.targetDaysPerWeek || 1}x por semana`;
    }
    if (habit.frequency === 'custom_days' && habit.customDays?.length) {
      return `${habit.customDays.length} dias específicos`;
    }
    return 'Diário';
  };

  return (
    <div
      className={`relative rounded-xl border p-4 shadow-sm transition-all flex flex-col justify-between ${
        habit.isCompletedToday
          ? 'border-emerald-200 bg-emerald-50/40 dark:border-emerald-900/50 dark:bg-emerald-950/20'
          : 'border-slate-200 bg-white hover:border-slate-300 dark:border-slate-800 dark:bg-slate-900 dark:hover:border-slate-700'
      } ${habit.isArchived ? 'opacity-60 grayscale' : ''}`}
    >
      <div>
        <div className="flex items-start justify-between gap-3">
          {/* Check-in Circle Button */}
          <button
            type="button"
            disabled={isToggling}
            onClick={handleToggle}
            aria-label={habit.isCompletedToday ? `Desmarcar ${habit.name}` : `Marcar ${habit.name}`}
            className={`group relative mt-0.5 flex h-9 w-9 shrink-0 items-center justify-center rounded-xl border-2 transition-all ${
              habit.isCompletedToday
                ? 'border-emerald-500 bg-emerald-500 text-white shadow-sm shadow-emerald-500/20 scale-105'
                : 'border-slate-300 bg-slate-50 text-transparent hover:border-emerald-400 hover:bg-emerald-50/50 dark:border-slate-700 dark:bg-slate-800 dark:hover:border-emerald-600'
            }`}
          >
            <Check
              className={`h-5 w-5 stroke-[2.5] transition-transform ${
                habit.isCompletedToday
                  ? 'scale-100'
                  : 'scale-75 group-hover:scale-100 group-hover:text-emerald-500 dark:group-hover:text-emerald-400'
              }`}
            />
          </button>

          {/* Habit Details */}
          <div className="flex-1 min-w-0">
            <div className="flex items-center gap-2">
              <span className="text-lg shrink-0">{habit.icon || '✨'}</span>
              <h3
                className={`text-sm font-bold truncate ${
                  habit.isCompletedToday
                    ? 'line-through text-slate-500 dark:text-slate-400'
                    : 'text-slate-800 dark:text-slate-100'
                }`}
              >
                {habit.name}
              </h3>
            </div>

            {habit.description && (
              <p className="mt-1 text-xs text-slate-500 dark:text-slate-400 line-clamp-2">
                {habit.description}
              </p>
            )}

            <div className="mt-2.5 flex flex-wrap items-center gap-1.5 text-[11px]">
              <span className="rounded-md bg-slate-100 px-2 py-0.5 font-medium text-slate-600 dark:bg-slate-800 dark:text-slate-300">
                {getFrequencyLabel()}
              </span>

              {habit.targetCount > 1 && (
                <span className="rounded-md bg-indigo-50 px-2 py-0.5 font-medium text-indigo-700 dark:bg-indigo-950/60 dark:text-indigo-300">
                  Meta: {habit.targetCount} {habit.unit || 'vezes'}
                </span>
              )}

              <span className="rounded-md bg-slate-100 px-2 py-0.5 font-medium text-slate-600 dark:bg-slate-800 dark:text-slate-300">
                {ritualMeta.icon} {ritualMeta.label}
              </span>
            </div>
          </div>

          {/* Options Menu Toggle */}
          <div className="relative">
            <button
              type="button"
              onClick={() => setShowMenu(!showMenu)}
              className="rounded-lg p-1 text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800 hover:text-slate-600 dark:hover:text-slate-200"
            >
              <MoreVertical className="h-4 w-4" />
            </button>

            {showMenu && (
              <div
                onMouseLeave={() => setShowMenu(false)}
                className="absolute right-0 top-7 z-20 w-36 rounded-xl border border-slate-200 bg-white p-1 shadow-lg dark:border-slate-800 dark:bg-slate-900 text-xs"
              >
                <button
                  type="button"
                  onClick={() => {
                    setShowMenu(false);
                    onEdit(habit);
                  }}
                  className="flex w-full items-center gap-2 rounded-lg px-2.5 py-1.5 text-slate-700 hover:bg-slate-100 dark:text-slate-300 dark:hover:bg-slate-800 text-left"
                >
                  <Edit2 className="h-3.5 w-3.5" />
                  <span>Editar</span>
                </button>

                {onToggleArchive && (
                  <button
                    type="button"
                    onClick={() => {
                      setShowMenu(false);
                      onToggleArchive(habit);
                    }}
                    className="flex w-full items-center gap-2 rounded-lg px-2.5 py-1.5 text-slate-700 hover:bg-slate-100 dark:text-slate-300 dark:hover:bg-slate-800 text-left"
                  >
                    {habit.isArchived ? (
                      <>
                        <RotateCcw className="h-3.5 w-3.5" />
                        <span>Desarquivar</span>
                      </>
                    ) : (
                      <>
                        <Archive className="h-3.5 w-3.5" />
                        <span>Arquivar</span>
                      </>
                    )}
                  </button>
                )}

                <button
                  type="button"
                  onClick={() => {
                    setShowMenu(false);
                    if (window.confirm(`Deseja excluir permanentemente o hábito "${habit.name}"?`)) {
                      onDelete(habit.id);
                    }
                  }}
                  className="flex w-full items-center gap-2 rounded-lg px-2.5 py-1.5 text-rose-600 hover:bg-rose-50 dark:hover:bg-rose-950/40 text-left"
                >
                  <Trash2 className="h-3.5 w-3.5" />
                  <span>Excluir</span>
                </button>
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Streak and Completion Bar Footer */}
      <div className="mt-4 pt-3 border-t border-slate-100 dark:border-slate-800 flex items-center justify-between text-xs">
        {/* Streak Flame */}
        <div className="flex items-center gap-1.5">
          <div
            className={`flex items-center gap-1 rounded-md px-2 py-0.5 font-bold ${
              habit.currentStreak > 0
                ? 'bg-amber-100 text-amber-800 dark:bg-amber-950/60 dark:text-amber-300'
                : 'bg-slate-100 text-slate-500 dark:bg-slate-800 dark:text-slate-400'
            }`}
          >
            <Flame
              className={`h-3.5 w-3.5 ${
                habit.currentStreak > 0 ? 'text-amber-500 fill-amber-500' : 'text-slate-400'
              }`}
            />
            <span>{habit.currentStreak} {habit.currentStreak === 1 ? 'dia' : 'dias'}</span>
          </div>

          {habit.bestStreak > habit.currentStreak && (
            <span className="text-[10px] text-slate-400 dark:text-slate-500" title="Melhor sequência histórica">
              (Recorde: {habit.bestStreak}d)
            </span>
          )}
        </div>

        {/* Weekly Completion Rate */}
        <div className="text-right">
          <span className="text-[11px] font-semibold text-slate-600 dark:text-slate-300">
            {habit.weeklyCompletionRate}% sem
          </span>
        </div>
      </div>
    </div>
  );
};
