import { useState } from 'react';
import { format } from 'date-fns';
import { ptBR } from 'date-fns/locale';
import type { MealPlan, MealPlanSlot } from '@health-tracker/shared';
import {
  Check,
  ChevronRight,
  Coffee,
  Cookie,
  Loader2,
  Moon,
  Plus,
  Sun,
  Utensils,
} from 'lucide-react';
import { Link } from 'react-router-dom';
import { Card } from '../../../components/ui/Card';
import { useConsumeMealPlan, useMealPlansWeek } from '../hooks/useMealPlans';
import { MEAL_CATEGORY_LABELS } from './meal-categories';
import { MealPlanSlotModal } from './MealPlanSlotModal';

const SLOTS: MealPlanSlot[] = ['breakfast', 'lunch', 'snack', 'dinner'];

const SLOT_ICONS: Record<MealPlanSlot, React.ComponentType<{ className?: string }>> = {
  breakfast: Coffee,
  lunch: Sun,
  snack: Cookie,
  dinner: Moon,
};

export function TodayMealPlanCard() {
  const todayStr = format(new Date(), 'yyyy-MM-dd');
  const { data: plans = [], isLoading } = useMealPlansWeek(todayStr, todayStr);
  const consumeMutation = useConsumeMealPlan();

  const [modalState, setModalState] = useState<{
    open: boolean;
    slot: MealPlanSlot;
    plan?: MealPlan | null;
  }>({
    open: false,
    slot: 'lunch',
    plan: null,
  });

  const plansBySlot = new Map<MealPlanSlot, MealPlan>();
  for (const plan of plans) {
    plansBySlot.set(plan.slot, plan);
  }

  const handleConsume = async (e: React.MouseEvent, plan: MealPlan) => {
    e.stopPropagation();
    if (plan.isConsumed) return;
    await consumeMutation.mutateAsync({ id: plan.id });
  };

  const handleOpenPlan = (slot: MealPlanSlot, plan?: MealPlan | null) => {
    setModalState({
      open: true,
      slot,
      plan: plan || null,
    });
  };

  const totalPlanned = plans.length;
  const totalConsumed = plans.filter((p) => p.isConsumed).length;

  return (
    <Card>
      <div className="mb-4 flex items-center justify-between">
        <div className="flex items-center gap-2">
          <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-indigo-50 text-indigo-600 dark:bg-indigo-950/60 dark:text-indigo-400">
            <Utensils className="h-5 w-5" />
          </div>
          <div>
            <h2 className="text-base font-semibold text-slate-800 dark:text-slate-100">
              Cardápio de Hoje
            </h2>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              {format(new Date(), "EEEE, d 'de' MMMM", { locale: ptBR })}
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2">
          {totalPlanned > 0 && (
            <span className="rounded-full bg-slate-100 px-2.5 py-0.5 text-xs font-medium text-slate-600 dark:bg-slate-800 dark:text-slate-300">
              {totalConsumed}/{totalPlanned} consumidas
            </span>
          )}
          <Link
            to="/refeicoes?tab=planner"
            className="flex items-center gap-0.5 text-xs font-medium text-indigo-600 hover:text-indigo-700 dark:text-indigo-400 dark:hover:text-indigo-300"
          >
            <span>Ver semana</span>
            <ChevronRight className="h-3.5 w-3.5" />
          </Link>
        </div>
      </div>

      {isLoading ? (
        <div className="flex items-center justify-center py-6 text-xs text-slate-500">
          <Loader2 className="mr-2 h-4 w-4 animate-spin text-indigo-600" />
          Carregando cardápio...
        </div>
      ) : (
        <div className="grid gap-2 sm:grid-cols-2">
          {SLOTS.map((slot) => {
            const plan = plansBySlot.get(slot);
            const slotLabel = MEAL_CATEGORY_LABELS[slot];
            const Icon = SLOT_ICONS[slot];

            return (
              <div
                key={slot}
                onClick={() => handleOpenPlan(slot, plan)}
                className={`flex cursor-pointer items-center justify-between rounded-xl border p-2.5 transition hover:shadow-sm ${
                  plan?.isConsumed
                    ? 'border-emerald-200 bg-emerald-50/50 dark:border-emerald-900/40 dark:bg-emerald-950/20'
                    : plan
                    ? 'border-slate-200 bg-white hover:border-indigo-300 dark:border-slate-800 dark:bg-slate-800/60 dark:hover:border-indigo-600'
                    : 'border-dashed border-slate-200 bg-slate-50/40 hover:border-slate-300 dark:border-slate-800 dark:bg-slate-900/40'
                }`}
              >
                <div className="flex min-w-0 items-center gap-2.5">
                  <div
                    className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-lg ${
                      plan?.isConsumed
                        ? 'bg-emerald-100 text-emerald-700 dark:bg-emerald-900/60 dark:text-emerald-300'
                        : plan
                        ? 'bg-indigo-50 text-indigo-600 dark:bg-indigo-950 dark:text-indigo-400'
                        : 'bg-slate-100 text-slate-400 dark:bg-slate-800 dark:text-slate-500'
                    }`}
                  >
                    <Icon className="h-4 w-4" />
                  </div>

                  <div className="min-w-0 flex-1">
                    <p className="text-[11px] font-medium text-slate-500 dark:text-slate-400">
                      {slotLabel}
                    </p>
                    {plan ? (
                      <p className="truncate text-xs font-semibold text-slate-800 dark:text-slate-100">
                        {plan.title}
                      </p>
                    ) : (
                      <p className="text-xs text-slate-400 dark:text-slate-500">
                        Não planejado
                      </p>
                    )}
                  </div>
                </div>

                <div className="shrink-0 pl-2">
                  {plan ? (
                    plan.isConsumed ? (
                      <span className="flex h-6 w-6 items-center justify-center rounded-full bg-emerald-100 text-emerald-700 dark:bg-emerald-900/60 dark:text-emerald-300" title="Consumido">
                        <Check className="h-3.5 w-3.5" />
                      </span>
                    ) : (
                      <button
                        type="button"
                        onClick={(e) => handleConsume(e, plan)}
                        disabled={consumeMutation.isPending}
                        className="flex items-center gap-1 rounded-lg bg-indigo-50 px-2 py-1 text-[11px] font-semibold text-indigo-700 hover:bg-indigo-100 active:scale-95 transition dark:bg-indigo-950 dark:text-indigo-300 dark:hover:bg-indigo-900"
                        title="Registrar consumo em 1 clique"
                      >
                        <Check className="h-3 w-3" />
                        <span>Comi</span>
                      </button>
                    )
                  ) : (
                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        handleOpenPlan(slot, null);
                      }}
                      className="rounded-lg p-1 text-slate-400 hover:bg-slate-100 hover:text-indigo-600 dark:hover:bg-slate-800 dark:hover:text-indigo-400"
                      title={`Planejar ${slotLabel}`}
                    >
                      <Plus className="h-4 w-4" />
                    </button>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* Modal de Detalhe e Edição */}
      <MealPlanSlotModal
        open={modalState.open}
        onClose={() => setModalState((prev) => ({ ...prev, open: false }))}
        date={todayStr}
        slot={modalState.slot}
        plan={modalState.plan}
      />
    </Card>
  );
}
