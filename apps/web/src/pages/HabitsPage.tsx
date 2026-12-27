import React, { useState } from 'react';
import type { HabitInput, HabitRitual, HabitWithProgress } from '@health-tracker/shared';
import { HABIT_RITUAL_METADATA } from '@health-tracker/shared';
import {
  useCheckInHabit,
  useCreateHabit,
  useDeleteHabit,
  useHabits,
  useHabitsTodaySummary,
  useUndoCheckInHabit,
  useUpdateHabit,
} from '../features/habits/hooks/useHabits';
import { HabitCard } from '../features/habits/components/HabitCard';
import { HabitFormModal } from '../features/habits/components/HabitFormModal';
import { Target, Plus, Flame, CheckCircle2, Archive } from 'lucide-react';

export const HabitsPage: React.FC = () => {
  const [includeArchived, setIncludeArchived] = useState(false);
  const [isFormOpen, setIsFormOpen] = useState(false);
  const [editingHabit, setEditingHabit] = useState<HabitWithProgress | null>(null);

  const { data: habits = [], isLoading } = useHabits({ includeArchived });
  const { data: summary } = useHabitsTodaySummary();

  const createMutation = useCreateHabit();
  const updateMutation = useUpdateHabit();
  const deleteMutation = useDeleteHabit();
  const checkInMutation = useCheckInHabit();
  const undoCheckInMutation = useUndoCheckInHabit();

  const handleOpenNew = () => {
    setEditingHabit(null);
    setIsFormOpen(true);
  };

  const handleOpenEdit = (habit: HabitWithProgress) => {
    setEditingHabit(habit);
    setIsFormOpen(true);
  };

  const handleSave = async (data: HabitInput) => {
    if (editingHabit) {
      await updateMutation.mutateAsync({ id: editingHabit.id, input: data });
    } else {
      await createMutation.mutateAsync(data);
    }
  };

  const handleToggleArchive = async (habit: HabitWithProgress) => {
    await updateMutation.mutateAsync({
      id: habit.id,
      input: {
        name: habit.name,
        description: habit.description,
        frequency: habit.frequency,
        targetDaysPerWeek: habit.targetDaysPerWeek,
        customDays: habit.customDays,
        targetCount: habit.targetCount,
        unit: habit.unit,
        ritual: habit.ritual,
        icon: habit.icon,
        color: habit.color,
        isArchived: !habit.isArchived,
      },
    });
  };

  // Group habits by ritual
  const ritualsOrder: HabitRitual[] = ['morning', 'evening', 'anytime', 'custom'];
  const habitsByRitual: Record<HabitRitual, HabitWithProgress[]> = {
    morning: [],
    evening: [],
    anytime: [],
    custom: [],
  };

  for (const h of habits) {
    if (habitsByRitual[h.ritual]) {
      habitsByRitual[h.ritual].push(h);
    } else {
      habitsByRitual.anytime.push(h);
    }
  }

  const completedCount = summary?.completedCount || 0;
  const totalHabits = summary?.totalHabits || habits.filter((h) => !h.isArchived).length;
  const completionPercentage = summary?.completionPercentage || 0;

  // Best streak amongst all habits
  const bestStreakOverall = habits.reduce(
    (max, h) => Math.max(max, h.bestStreak || 0),
    0,
  );

  return (
    <div className="space-y-6 pb-12">
      {/* Top Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2">
            <Target className="h-6 w-6 text-emerald-600 dark:text-emerald-400" />
            <h1 className="text-xl sm:text-2xl font-bold text-slate-800 dark:text-slate-100">
              Hábitos & Metas de Rotina
            </h1>
          </div>
          <p className="text-xs sm:text-sm text-slate-500 dark:text-slate-400 mt-1">
            Construa rituais saudáveis, mantenha suas sequências (<em>streaks</em>) ativas e ganhe consistência diária.
          </p>
        </div>

        {/* Action Buttons */}
        <div className="flex items-center gap-2 flex-wrap">
          <button
            type="button"
            onClick={() => setIncludeArchived(!includeArchived)}
            className={`flex items-center gap-1.5 rounded-lg border px-3 py-1.5 text-xs font-medium transition-colors ${
              includeArchived
                ? 'border-indigo-500 bg-indigo-50 text-indigo-700 dark:bg-indigo-950/60 dark:text-indigo-300'
                : 'border-slate-200 bg-white text-slate-600 hover:bg-slate-50 dark:border-slate-800 dark:bg-slate-900 dark:text-slate-300'
            }`}
          >
            <Archive className="h-3.5 w-3.5" />
            <span>{includeArchived ? 'Ocultar Arquivados' : 'Ver Arquivados'}</span>
          </button>

          <button
            type="button"
            onClick={handleOpenNew}
            className="flex items-center gap-1.5 rounded-lg bg-emerald-600 px-3.5 py-1.5 text-xs font-medium text-white hover:bg-emerald-700 shadow-sm transition-colors"
          >
            <Plus className="h-4 w-4" />
            <span>Novo Hábito</span>
          </button>
        </div>
      </div>

      {/* Progress & Consistency Banner */}
      <div className="rounded-2xl border border-slate-200 bg-gradient-to-r from-emerald-500/10 via-teal-500/5 to-indigo-500/10 p-5 shadow-sm dark:border-slate-800 dark:bg-slate-900/40">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="space-y-1">
            <span className="text-xs font-bold uppercase tracking-wider text-emerald-700 dark:text-emerald-400">
              Progresso do Dia
            </span>
            <div className="flex items-baseline gap-2">
              <h2 className="text-2xl font-extrabold text-slate-800 dark:text-slate-100">
                {completedCount} de {totalHabits} hábitos
              </h2>
              <span className="text-sm font-semibold text-slate-500 dark:text-slate-400">
                ({completionPercentage}%)
              </span>
            </div>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              {completionPercentage === 100
                ? '🎉 Parabéns! Todos os hábitos de hoje foram concluídos!'
                : 'Mantenha o foco para completar seus rituais restantes.'}
            </p>
          </div>

          <div className="flex items-center gap-4">
            <div className="rounded-xl border border-slate-200 bg-white p-3 text-center shadow-sm dark:border-slate-800 dark:bg-slate-900 min-w-[100px]">
              <div className="flex items-center justify-center gap-1 text-amber-500">
                <Flame className="h-4 w-4 fill-amber-500" />
                <span className="text-lg font-bold">{bestStreakOverall}</span>
              </div>
              <span className="text-[10px] font-medium text-slate-500 dark:text-slate-400 block mt-0.5">
                Recorde Geral
              </span>
            </div>

            <div className="rounded-xl border border-slate-200 bg-white p-3 text-center shadow-sm dark:border-slate-800 dark:bg-slate-900 min-w-[100px]">
              <div className="flex items-center justify-center gap-1 text-emerald-600 dark:text-emerald-400">
                <CheckCircle2 className="h-4 w-4" />
                <span className="text-lg font-bold">{completedCount}</span>
              </div>
              <span className="text-[10px] font-medium text-slate-500 dark:text-slate-400 block mt-0.5">
                Concluídos Hoje
              </span>
            </div>
          </div>
        </div>

        {/* Progress Bar */}
        <div className="mt-4 h-2.5 w-full rounded-full bg-slate-200/70 dark:bg-slate-800 overflow-hidden">
          <div
            style={{ width: `${completionPercentage}%` }}
            className="h-full bg-emerald-500 transition-all duration-500 rounded-full"
          />
        </div>
      </div>

      {/* Habits List Grouped by Ritual */}
      {isLoading ? (
        <div className="space-y-4">
          <div className="h-6 w-32 bg-slate-200 dark:bg-slate-800 rounded animate-pulse" />
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3">
            <div className="h-28 bg-slate-100 dark:bg-slate-800 rounded-xl animate-pulse" />
            <div className="h-28 bg-slate-100 dark:bg-slate-800 rounded-xl animate-pulse" />
          </div>
        </div>
      ) : habits.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-slate-300 dark:border-slate-800 p-12 text-center bg-white dark:bg-slate-900">
          <Target className="h-12 w-12 text-slate-400 mx-auto mb-3" />
          <h3 className="text-base font-bold text-slate-800 dark:text-slate-100">
            Comece sua jornada de hábitos
          </h3>
          <p className="text-xs text-slate-500 dark:text-slate-400 mt-1 max-w-sm mx-auto">
            Cadastre pequenos hábitos diários como beber água, ler 10 páginas ou praticar meditação para construir consistência.
          </p>
          <button
            type="button"
            onClick={handleOpenNew}
            className="mt-4 inline-flex items-center gap-1.5 rounded-lg bg-emerald-600 px-4 py-2 text-xs font-medium text-white hover:bg-emerald-700 shadow-sm transition-colors"
          >
            <Plus className="h-4 w-4" />
            <span>Criar Primeiro Hábito</span>
          </button>
        </div>
      ) : (
        <div className="space-y-8">
          {ritualsOrder.map((rKey) => {
            const ritualHabits = habitsByRitual[rKey];
            if (ritualHabits.length === 0) return null;
            const meta = HABIT_RITUAL_METADATA[rKey];

            return (
              <div key={rKey} className="space-y-3">
                <div className="flex items-center gap-2 border-b border-slate-100 pb-2 dark:border-slate-800">
                  <span className="text-xl">{meta.icon}</span>
                  <div>
                    <h2 className="text-base font-bold text-slate-800 dark:text-slate-100">
                      {meta.label}
                    </h2>
                    <p className="text-xs text-slate-400 dark:text-slate-500">
                      {meta.description} ({ritualHabits.length})
                    </p>
                  </div>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3">
                  {ritualHabits.map((habit) => (
                    <HabitCard
                      key={habit.id}
                      habit={habit}
                      willCompleteAllToday={
                        totalHabits > 0 &&
                        !habit.isCompletedToday &&
                        completedCount + 1 >= totalHabits
                      }
                      onCheckIn={async (id) => {
                        await checkInMutation.mutateAsync({ id });
                      }}
                      onUndoCheckIn={async (id) => {
                        await undoCheckInMutation.mutateAsync({ id });
                      }}
                      onEdit={handleOpenEdit}
                      onDelete={(id) => deleteMutation.mutate(id)}
                      onToggleArchive={handleToggleArchive}
                    />
                  ))}
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* Form Modal */}
      <HabitFormModal
        isOpen={isFormOpen}
        onClose={() => setIsFormOpen(false)}
        onSave={handleSave}
        initialData={editingHabit}
      />
    </div>
  );
};
