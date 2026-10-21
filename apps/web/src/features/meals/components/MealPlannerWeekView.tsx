import { useMemo, useState } from 'react';
import {
  addDays,
  addWeeks,
  endOfWeek,
  format,
  isToday,
  startOfWeek,
  subWeeks,
} from 'date-fns';
import { ptBR } from 'date-fns/locale';
import type { MealPlan, MealPlanSlot } from '@health-tracker/shared';
import {
  BookOpen,
  Check,
  ChevronLeft,
  ChevronRight,
  Copy,
  Edit2,
  Loader2,
  Plus,
  Utensils,
} from 'lucide-react';
import { Button } from '../../../components/ui/Button';
import {
  useConsumeMealPlan,
  useCopyWeekMealPlans,
  useMealPlansWeek,
} from '../hooks/useMealPlans';
import { MEAL_CATEGORY_LABELS } from './meal-categories';
import { MealPlanSlotModal } from './MealPlanSlotModal';

const SLOTS: MealPlanSlot[] = ['breakfast', 'lunch', 'snack', 'dinner'];

export function MealPlannerWeekView() {
  const [currentDate, setCurrentDate] = useState<Date>(new Date());
  const [selectedMobileDayIndex, setSelectedMobileDayIndex] = useState<number>(() => {
    // 0 = Segunda, 6 = Domingo
    const day = new Date().getDay();
    return day === 0 ? 6 : day - 1;
  });

  // Modal de edição / planejamento
  const [modalState, setModalState] = useState<{
    open: boolean;
    date: string;
    slot: MealPlanSlot;
    plan?: MealPlan | null;
  }>({
    open: false,
    date: '',
    slot: 'lunch',
    plan: null,
  });

  const weekStart = useMemo(
    () => startOfWeek(currentDate, { weekStartsOn: 1 }),
    [currentDate],
  );
  const weekEnd = useMemo(
    () => endOfWeek(currentDate, { weekStartsOn: 1 }),
    [currentDate],
  );

  const weekDays = useMemo(() => {
    return Array.from({ length: 7 }, (_, i) => addDays(weekStart, i));
  }, [weekStart]);

  const startDateStr = format(weekStart, 'yyyy-MM-dd');
  const endDateStr = format(weekEnd, 'yyyy-MM-dd');

  const { data: plans = [], isLoading } = useMealPlansWeek(startDateStr, endDateStr);
  const copyWeekMutation = useCopyWeekMealPlans();
  const consumeMutation = useConsumeMealPlan();

  // Indexa os planos por "YYYY-MM-DD:slot"
  const plansMap = useMemo(() => {
    const map = new Map<string, MealPlan>();
    for (const plan of plans) {
      map.set(`${plan.date}:${plan.slot}`, plan);
    }
    return map;
  }, [plans]);

  const handlePrevWeek = () => setCurrentDate((d) => subWeeks(d, 1));
  const handleNextWeek = () => setCurrentDate((d) => addWeeks(d, 1));
  const handleToday = () => {
    const now = new Date();
    setCurrentDate(now);
    const day = now.getDay();
    setSelectedMobileDayIndex(day === 0 ? 6 : day - 1);
  };

  const handleCopyPrevWeek = async () => {
    const prevWeekStart = format(subWeeks(weekStart, 1), 'yyyy-MM-dd');
    if (
      window.confirm(
        'Deseja copiar o cardápio da semana anterior para a semana atual? Os dias vazios serão preenchidos.',
      )
    ) {
      await copyWeekMutation.mutateAsync({
        sourceStartDate: prevWeekStart,
        targetStartDate: startDateStr,
        overwrite: false,
      });
    }
  };

  const handleOpenSlot = (dateStr: string, slot: MealPlanSlot, plan?: MealPlan | null) => {
    setModalState({
      open: true,
      date: dateStr,
      slot,
      plan: plan || null,
    });
  };

  const handleQuickConsume = async (e: React.MouseEvent, plan: MealPlan) => {
    e.stopPropagation();
    if (plan.isConsumed) return;
    await consumeMutation.mutateAsync({ id: plan.id });
  };

  const weekRangeLabel = `${format(weekStart, "d 'de' MMMM", { locale: ptBR })} - ${format(weekEnd, "d 'de' MMMM 'de' yyyy", { locale: ptBR })}`;

  return (
    <div className="space-y-4">
      {/* Barra de Ferramentas e Navegação */}
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex items-center gap-2">
          <Button
            type="button"
            variant="secondary"
            onClick={handlePrevWeek}
            aria-label="Semana anterior"
            className="p-1.5"
          >
            <ChevronLeft className="h-4 w-4" />
          </Button>

          <Button
            type="button"
            variant="secondary"
            onClick={handleToday}
            className="px-3 py-1.5 text-xs font-medium"
          >
            Semana Atual
          </Button>

          <Button
            type="button"
            variant="secondary"
            onClick={handleNextWeek}
            aria-label="Próxima semana"
            className="p-1.5"
          >
            <ChevronRight className="h-4 w-4" />
          </Button>

          <span className="ml-2 text-xs font-semibold capitalize text-slate-700 dark:text-slate-300 sm:text-sm">
            {weekRangeLabel}
          </span>
        </div>

        <div className="flex items-center gap-2">
          <Button
            type="button"
            variant="secondary"
            onClick={handleCopyPrevWeek}
            disabled={copyWeekMutation.isPending}
            className="flex items-center gap-1.5 px-3 py-1.5 text-xs"
            title="Clonar cardápio da semana anterior"
          >
            {copyWeekMutation.isPending ? (
              <Loader2 className="h-3.5 w-3.5 animate-spin" />
            ) : (
              <Copy className="h-3.5 w-3.5 text-indigo-600 dark:text-indigo-400" />
            )}
            <span>Copiar semana anterior</span>
          </Button>
        </div>
      </div>

      {isLoading ? (
        <div className="flex min-h-[300px] items-center justify-center rounded-2xl border border-slate-200 bg-white p-8 text-sm text-slate-500 dark:border-slate-800 dark:bg-slate-900">
          <Loader2 className="mr-2 h-5 w-5 animate-spin text-indigo-600" />
          Carregando planejador semanal...
        </div>
      ) : (
        <>
          {/* VISUALIZAÇÃO DESKTOP / TABLET (MATRIZ COMPLETA DE 7 COLUNAS X 4 LINHAS) */}
          <div className="hidden overflow-x-auto rounded-2xl border border-slate-200 bg-white shadow-sm dark:border-slate-800 dark:bg-slate-900 md:block">
            <table className="w-full border-collapse text-left">
              <thead>
                <tr className="border-b border-slate-200 bg-slate-50/75 dark:border-slate-800 dark:bg-slate-800/50">
                  <th className="w-32 border-r border-slate-200 p-3 text-xs font-semibold uppercase tracking-wider text-slate-500 dark:border-slate-800 dark:text-slate-400">
                    Refeição
                  </th>
                  {weekDays.map((day) => {
                    const dayIsToday = isToday(day);
                    return (
                      <th
                        key={day.toISOString()}
                        className={`min-w-[140px] border-r border-slate-200 p-2.5 text-center last:border-r-0 dark:border-slate-800 ${
                          dayIsToday
                            ? 'bg-indigo-50/60 dark:bg-indigo-950/20 font-bold text-indigo-900 dark:text-indigo-200'
                            : 'text-slate-700 dark:text-slate-300'
                        }`}
                      >
                        <div className="text-xs uppercase tracking-wide">
                          {format(day, 'EEE', { locale: ptBR })}
                        </div>
                        <div
                          className={`mx-auto mt-0.5 flex h-6 w-6 items-center justify-center rounded-full text-xs ${
                            dayIsToday
                              ? 'bg-indigo-600 text-white'
                              : 'font-medium'
                          }`}
                        >
                          {format(day, 'd')}
                        </div>
                      </th>
                    );
                  })}
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-200 dark:divide-slate-800">
                {SLOTS.map((slot) => {
                  const slotLabel = MEAL_CATEGORY_LABELS[slot];
                  return (
                    <tr key={slot} className="hover:bg-slate-50/30 dark:hover:bg-slate-800/20">
                      <td className="border-r border-slate-200 bg-slate-50/40 p-3 align-top text-xs font-medium text-slate-600 dark:border-slate-800 dark:bg-slate-800/20 dark:text-slate-400">
                        <div className="flex items-center gap-1.5 font-semibold text-slate-700 dark:text-slate-200">
                          <Utensils className="h-3.5 w-3.5 text-indigo-500" />
                          <span>{slotLabel}</span>
                        </div>
                      </td>

                      {weekDays.map((day) => {
                        const dateStr = format(day, 'yyyy-MM-dd');
                        const key = `${dateStr}:${slot}`;
                        const plan = plansMap.get(key);
                        const dayIsToday = isToday(day);

                        return (
                          <td
                            key={key}
                            className={`border-r border-slate-200 p-2 align-top last:border-r-0 dark:border-slate-800 ${
                              dayIsToday ? 'bg-indigo-50/20 dark:bg-indigo-950/10' : ''
                            }`}
                          >
                            {plan ? (
                              <div
                                onClick={() => handleOpenSlot(dateStr, slot, plan)}
                                className={`group relative flex min-h-[85px] cursor-pointer flex-col justify-between rounded-xl border p-2.5 transition hover:shadow-md ${
                                  plan.isConsumed
                                    ? 'border-emerald-200 bg-emerald-50/60 dark:border-emerald-900/40 dark:bg-emerald-950/20'
                                    : 'border-slate-200 bg-white hover:border-indigo-300 dark:border-slate-700 dark:bg-slate-800 dark:hover:border-indigo-600'
                                }`}
                              >
                                <div>
                                  <div className="flex items-start justify-between gap-1">
                                    <h4 className="text-xs font-semibold leading-tight text-slate-800 line-clamp-2 dark:text-slate-100">
                                      {plan.title}
                                    </h4>
                                    <button
                                      type="button"
                                      onClick={(e) => {
                                        e.stopPropagation();
                                        handleOpenSlot(dateStr, slot, plan);
                                      }}
                                      className="rounded p-0.5 text-slate-400 opacity-0 group-hover:opacity-100 hover:text-indigo-600 dark:hover:text-indigo-400"
                                      aria-label="Editar refeição"
                                    >
                                      <Edit2 className="h-3 w-3" />
                                    </button>
                                  </div>

                                  {plan.recipeId && (
                                    <div className="mt-1 flex items-center gap-1 text-[10px] font-medium text-indigo-600 dark:text-indigo-400">
                                      <BookOpen className="h-3 w-3" />
                                      <span>Receita</span>
                                    </div>
                                  )}

                                  {plan.notes && (
                                    <p className="mt-1 text-[10px] text-slate-500 line-clamp-1 dark:text-slate-400">
                                      {plan.notes}
                                    </p>
                                  )}
                                </div>

                                <div className="mt-2 flex items-center justify-between pt-1 border-t border-slate-100 dark:border-slate-700/50">
                                  {plan.isConsumed ? (
                                    <span className="flex items-center gap-1 rounded-full bg-emerald-100 px-2 py-0.5 text-[10px] font-medium text-emerald-800 dark:bg-emerald-900/40 dark:text-emerald-300">
                                      <Check className="h-3 w-3" /> Consumido
                                    </span>
                                  ) : (
                                    <button
                                      type="button"
                                      onClick={(e) => handleQuickConsume(e, plan)}
                                      disabled={consumeMutation.isPending}
                                      className="flex items-center gap-1 rounded-md bg-indigo-50 px-2 py-0.5 text-[10px] font-medium text-indigo-700 hover:bg-indigo-100 active:scale-95 transition dark:bg-indigo-950/60 dark:text-indigo-300 dark:hover:bg-indigo-900/60"
                                      title="Registrar consumo no diário em 1 clique"
                                    >
                                      <Check className="h-3 w-3" />
                                      <span>Registrar</span>
                                    </button>
                                  )}
                                </div>
                              </div>
                            ) : (
                              <button
                                type="button"
                                onClick={() => handleOpenSlot(dateStr, slot, null)}
                                className="flex h-full min-h-[85px] w-full flex-col items-center justify-center rounded-xl border border-dashed border-slate-200 bg-slate-50/40 p-2 text-slate-400 transition hover:border-indigo-400 hover:bg-indigo-50/20 hover:text-indigo-600 dark:border-slate-800 dark:bg-slate-800/20 dark:hover:border-indigo-500/50 dark:hover:text-indigo-400"
                              >
                                <Plus className="h-4 w-4" />
                                <span className="mt-0.5 text-[10px] font-medium">Planejar</span>
                              </button>
                            )}
                          </td>
                        );
                      })}
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>

          {/* VISUALIZAÇÃO MOBILE (SELETOR DE DIA + CARDS DAS 4 REFEIÇÕES) */}
          <div className="space-y-3 md:hidden">
            {/* Seletor de dia da semana */}
            <div className="grid grid-cols-7 gap-1 rounded-xl bg-slate-100 p-1 dark:bg-slate-800">
              {weekDays.map((day, idx) => {
                const dayIsToday = isToday(day);
                const isSelected = selectedMobileDayIndex === idx;

                return (
                  <button
                    key={day.toISOString()}
                    type="button"
                    onClick={() => setSelectedMobileDayIndex(idx)}
                    className={`flex flex-col items-center justify-center rounded-lg py-2 text-xs transition ${
                      isSelected
                        ? 'bg-white font-bold text-indigo-600 shadow-sm dark:bg-slate-700 dark:text-indigo-400'
                        : dayIsToday
                        ? 'font-semibold text-slate-800 dark:text-slate-200'
                        : 'text-slate-500 hover:text-slate-800 dark:text-slate-400'
                    }`}
                  >
                    <span className="text-[10px] uppercase">
                      {format(day, 'EEE', { locale: ptBR })}
                    </span>
                    <span
                      className={`mt-0.5 flex h-5 w-5 items-center justify-center rounded-full text-xs ${
                        dayIsToday && !isSelected
                          ? 'border border-indigo-500 font-bold'
                          : ''
                      }`}
                    >
                      {format(day, 'd')}
                    </span>
                  </button>
                );
              })}
            </div>

            {/* Lista dos 4 Slots do dia selecionado */}
            {(() => {
              const activeDay = weekDays[selectedMobileDayIndex] || weekDays[0];
              const dateStr = format(activeDay, 'yyyy-MM-dd');

              return (
                <div className="space-y-2.5">
                  <div className="flex items-center justify-between px-1 text-xs text-slate-500 dark:text-slate-400">
                    <span className="font-semibold capitalize text-slate-700 dark:text-slate-300">
                      {format(activeDay, "EEEE, d 'de' MMMM", { locale: ptBR })}
                    </span>
                    {isToday(activeDay) && (
                      <span className="rounded-full bg-indigo-100 px-2 py-0.5 text-[10px] font-bold text-indigo-700 dark:bg-indigo-950 dark:text-indigo-300">
                        Hoje
                      </span>
                    )}
                  </div>

                  {SLOTS.map((slot) => {
                    const key = `${dateStr}:${slot}`;
                    const plan = plansMap.get(key);
                    const slotLabel = MEAL_CATEGORY_LABELS[slot];

                    return (
                      <div
                        key={key}
                        className="rounded-xl border border-slate-200 bg-white p-3 shadow-sm dark:border-slate-800 dark:bg-slate-900"
                      >
                        <div className="mb-2 flex items-center justify-between border-b border-slate-100 pb-2 dark:border-slate-800">
                          <div className="flex items-center gap-1.5 text-xs font-semibold text-slate-700 dark:text-slate-300">
                            <Utensils className="h-3.5 w-3.5 text-indigo-500" />
                            <span>{slotLabel}</span>
                          </div>

                          {plan && (
                            <button
                              type="button"
                              onClick={() => handleOpenSlot(dateStr, slot, plan)}
                              className="text-xs text-indigo-600 hover:underline dark:text-indigo-400"
                            >
                              Editar
                            </button>
                          )}
                        </div>

                        {plan ? (
                          <div className="flex items-center justify-between gap-3">
                            <div className="min-w-0 flex-1">
                              <h4 className="text-sm font-semibold text-slate-800 dark:text-slate-100">
                                {plan.title}
                              </h4>
                              {plan.recipeId && (
                                <div className="mt-0.5 flex items-center gap-1 text-[11px] font-medium text-indigo-600 dark:text-indigo-400">
                                  <BookOpen className="h-3 w-3" />
                                  <span>Receita do catálogo</span>
                                </div>
                              )}
                              {plan.notes && (
                                <p className="mt-0.5 text-xs text-slate-500 dark:text-slate-400">
                                  {plan.notes}
                                </p>
                              )}
                            </div>

                            <div>
                              {plan.isConsumed ? (
                                <span className="flex items-center gap-1 rounded-full bg-emerald-100 px-2.5 py-1 text-xs font-medium text-emerald-800 dark:bg-emerald-900/40 dark:text-emerald-300">
                                  <Check className="h-3.5 w-3.5" /> Consumido
                                </span>
                              ) : (
                                <Button
                                  type="button"
                                  variant="primary"
                                  onClick={(e) => handleQuickConsume(e, plan)}
                                  disabled={consumeMutation.isPending}
                                  className="flex items-center gap-1 px-3 py-1.5 text-xs"
                                >
                                  <Check className="h-3.5 w-3.5" />
                                  <span>Registrar</span>
                                </Button>
                              )}
                            </div>
                          </div>
                        ) : (
                          <Button
                            type="button"
                            variant="secondary"
                            onClick={() => handleOpenSlot(dateStr, slot, null)}
                            className="w-full flex items-center justify-center gap-1.5 py-2 text-xs"
                          >
                            <Plus className="h-3.5 w-3.5 text-slate-400" />
                            <span>Planejar {slotLabel}</span>
                          </Button>
                        )}
                      </div>
                    );
                  })}
                </div>
              );
            })()}
          </div>
        </>
      )}

      {/* Modal de Detalhe e Edição */}
      <MealPlanSlotModal
        open={modalState.open}
        onClose={() => setModalState((prev) => ({ ...prev, open: false }))}
        date={modalState.date}
        slot={modalState.slot}
        plan={modalState.plan}
      />
    </div>
  );
}
