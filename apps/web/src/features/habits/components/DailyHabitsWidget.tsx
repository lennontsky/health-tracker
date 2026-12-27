import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import type { HabitRitual } from '@health-tracker/shared';
import {
  useCheckInHabit,
  useHabitsTodaySummary,
  useUndoCheckInHabit,
} from '../hooks/useHabits';
import { Card } from '../../../components/ui/Card';
import { Check, Flame, ChevronRight, Target, Plus, Sparkles } from 'lucide-react';
import {
  resolveEffectOrigin,
  useCinematicEffects,
} from '../../../contexts/CinematicEffectsContext';

export const DailyHabitsWidget: React.FC = () => {
  const [selectedRitual, setSelectedRitual] = useState<HabitRitual | 'all'>('all');
  const { data: summary, isLoading } = useHabitsTodaySummary();
  const checkInMutation = useCheckInHabit();
  const undoCheckInMutation = useUndoCheckInHabit();
  const { triggerEffect, triggerCelebrationSalvo } = useCinematicEffects();

  if (isLoading) {
    return (
      <Card>
        <div className="animate-pulse space-y-4">
          <div className="flex items-center justify-between">
            <div className="h-5 w-48 bg-slate-200 dark:bg-slate-800 rounded" />
            <div className="h-5 w-20 bg-slate-200 dark:bg-slate-800 rounded" />
          </div>
          <div className="h-2.5 w-full bg-slate-100 dark:bg-slate-800 rounded-full" />
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div className="h-16 bg-slate-100 dark:bg-slate-800 rounded-xl" />
            <div className="h-16 bg-slate-100 dark:bg-slate-800 rounded-xl" />
          </div>
        </div>
      </Card>
    );
  }

  const allHabits = summary?.habits || [];
  const completedCount = summary?.completedCount || 0;
  const totalHabits = summary?.totalHabits || 0;
  const completionPercentage = summary?.completionPercentage || 0;

  // Filter habits by selected ritual
  const filteredHabits =
    selectedRitual === 'all'
      ? allHabits
      : allHabits.filter((h) => h.ritual === selectedRitual);

  const handleToggle = (e: React.MouseEvent<HTMLElement>, habitId: string, isCompleted: boolean) => {
    e.stopPropagation();
    const origin = resolveEffectOrigin(e);
    if (isCompleted) {
      undoCheckInMutation.mutate({ id: habitId });
    } else {
      const willCompleteAll = totalHabits > 0 && completedCount + 1 >= totalHabits;
      checkInMutation.mutate(
        { id: habitId },
        {
          onSuccess: () => {
            if (willCompleteAll) {
              triggerCelebrationSalvo();
            } else {
              triggerEffect('habit_check', origin);
            }
          },
        },
      );
    }
  };

  const ritualTabs: Array<{ id: HabitRitual | 'all'; label: string; icon: string }> = [
    { id: 'all', label: 'Todos', icon: '✨' },
    { id: 'morning', label: 'Manhã', icon: '☀️' },
    { id: 'evening', label: 'Noite', icon: '🌙' },
    { id: 'anytime', label: 'Geral', icon: '⚡' },
  ];

  return (
    <Card>
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 mb-3">
        <div>
          <div className="flex items-center gap-2">
            <Target className="h-5 w-5 text-emerald-500" />
            <h2 className="text-base font-semibold text-slate-800 dark:text-slate-100">
              Hábitos e Rituais de Hoje
            </h2>
          </div>
          <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
            Acompanhe sua consistência e marque suas metas com 1 clique
          </p>
        </div>

        <div className="flex items-center gap-3 self-end sm:self-auto">
          <div className="text-right">
            <span className="text-xs font-bold text-slate-700 dark:text-slate-200">
              {completedCount} de {totalHabits} concluídos
            </span>
            <span className="text-xs font-semibold text-emerald-600 dark:text-emerald-400 ml-1.5">
              ({completionPercentage}%)
            </span>
          </div>

          <Link
            to="/habitos"
            className="flex items-center gap-1 rounded-lg border border-slate-200 bg-white px-2.5 py-1 text-xs font-medium text-slate-600 hover:bg-slate-50 dark:border-slate-800 dark:bg-slate-900 dark:text-slate-300 dark:hover:bg-slate-800 transition-colors shadow-sm"
          >
            <span>Gerenciar</span>
            <ChevronRight className="h-3 w-3" />
          </Link>
        </div>
      </div>

      {/* Progress Bar */}
      <div className="h-2 w-full rounded-full bg-slate-100 dark:bg-slate-800 overflow-hidden mb-4 shadow-inner">
        <div
          style={{ width: `${completionPercentage}%` }}
          className={`h-full transition-all duration-500 ${
            completionPercentage === 100
              ? 'bg-emerald-500 shadow-sm shadow-emerald-500/50'
              : 'bg-emerald-600 dark:bg-emerald-500'
          }`}
        />
      </div>

      {/* Ritual Filter Tabs */}
      {allHabits.length > 0 && (
        <div className="flex items-center gap-1.5 mb-4 overflow-x-auto pb-1 scrollbar-none">
          {ritualTabs.map((tab) => {
            const isSelected = selectedRitual === tab.id;
            const count =
              tab.id === 'all'
                ? allHabits.length
                : allHabits.filter((h) => h.ritual === tab.id).length;

            if (tab.id !== 'all' && count === 0) return null;

            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => setSelectedRitual(tab.id)}
                className={`flex items-center gap-1.5 rounded-lg px-2.5 py-1 text-xs font-medium transition-all ${
                  isSelected
                    ? 'bg-emerald-100 text-emerald-800 dark:bg-emerald-950 dark:text-emerald-300 font-bold shadow-sm'
                    : 'bg-slate-50 text-slate-600 hover:bg-slate-100 dark:bg-slate-800/60 dark:text-slate-400 dark:hover:bg-slate-800'
                }`}
              >
                <span>{tab.icon}</span>
                <span>{tab.label}</span>
                <span className="text-[10px] opacity-70">({count})</span>
              </button>
            );
          })}
        </div>
      )}

      {/* Habits Grid in 2 Columns */}
      {allHabits.length === 0 ? (
        <div className="py-8 text-center rounded-xl border border-dashed border-slate-200 dark:border-slate-800 bg-slate-50/50 dark:bg-slate-900/50">
          <Sparkles className="mx-auto mb-2 h-7 w-7 text-emerald-500 opacity-60" />
          <p className="text-sm font-semibold text-slate-700 dark:text-slate-200">
            Nenhum hábito cadastrado ainda
          </p>
          <p className="text-xs text-slate-500 dark:text-slate-400 mt-1 max-w-xs mx-auto">
            Comece criando pequenos rituais diários como beber água, meditar ou ler.
          </p>
          <Link
            to="/habitos"
            className="mt-3 inline-flex items-center gap-1.5 rounded-lg bg-emerald-600 px-3.5 py-1.5 text-xs font-medium text-white hover:bg-emerald-700 shadow-sm transition-colors"
          >
            <Plus className="h-3.5 w-3.5" />
            <span>Criar Primeiro Hábito</span>
          </Link>
        </div>
      ) : filteredHabits.length === 0 ? (
        <p className="py-6 text-center text-xs text-slate-400 dark:text-slate-500">
          Nenhum hábito neste ritual para hoje.
        </p>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
          {filteredHabits.map((habit) => (
            <div
              key={habit.id}
              onClick={(e) => handleToggle(e, habit.id, habit.isCompletedToday)}
              className={`group flex items-center justify-between rounded-xl p-3 border transition-all cursor-pointer ${
                habit.isCompletedToday
                  ? 'border-emerald-200 bg-emerald-50/50 dark:border-emerald-900/40 dark:bg-emerald-950/20'
                  : 'border-slate-200 bg-white hover:border-slate-300 hover:shadow-sm dark:border-slate-800 dark:bg-slate-900/90 dark:hover:border-slate-700'
              }`}
            >
              <div className="flex items-center gap-3 min-w-0">
                {/* 1-click Checkbox */}
                <button
                  type="button"
                  aria-label={
                    habit.isCompletedToday
                      ? `Desmarcar ${habit.name}`
                      : `Marcar ${habit.name}`
                  }
                  className={`flex h-7 w-7 shrink-0 items-center justify-center rounded-lg border-2 transition-all ${
                    habit.isCompletedToday
                      ? 'border-emerald-500 bg-emerald-500 text-white shadow-sm shadow-emerald-500/30 scale-105'
                      : 'border-slate-300 bg-slate-50 text-transparent group-hover:border-emerald-400 dark:border-slate-700 dark:bg-slate-800'
                  }`}
                >
                  <Check className="h-4 w-4 stroke-[2.5]" />
                </button>

                <div className="min-w-0">
                  <div className="flex items-center gap-1.5">
                    <span className="text-base shrink-0">{habit.icon || '✨'}</span>
                    <span
                      className={`truncate text-xs font-bold ${
                        habit.isCompletedToday
                          ? 'line-through text-slate-400 dark:text-slate-500'
                          : 'text-slate-800 dark:text-slate-100'
                      }`}
                    >
                      {habit.name}
                    </span>
                  </div>

                  <div className="flex items-center gap-1.5 mt-0.5 text-[10px] text-slate-400 dark:text-slate-500">
                    <span>
                      {habit.frequency === 'daily'
                        ? 'Diário'
                        : habit.frequency === 'weekly'
                          ? `${habit.targetDaysPerWeek}x/sem`
                          : 'Personalizado'}
                    </span>
                    {habit.targetCount > 1 && (
                      <>
                        <span>•</span>
                        <span>
                          {habit.targetCount} {habit.unit || 'vezes'}
                        </span>
                      </>
                    )}
                  </div>
                </div>
              </div>

              {/* Streak Flame Badge */}
              <div className="flex items-center gap-1 shrink-0 ml-2">
                <div
                  className={`flex items-center gap-1 rounded-md px-1.5 py-0.5 text-[11px] font-bold ${
                    habit.currentStreak > 0
                      ? 'bg-amber-100 text-amber-800 dark:bg-amber-950/60 dark:text-amber-300'
                      : 'bg-slate-100 text-slate-400 dark:bg-slate-800 dark:text-slate-500'
                  }`}
                >
                  <Flame
                    className={`h-3 w-3 ${
                      habit.currentStreak > 0
                        ? 'text-amber-500 fill-amber-500'
                        : 'text-slate-400'
                    }`}
                  />
                  <span>{habit.currentStreak}d</span>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}
    </Card>
  );
};
