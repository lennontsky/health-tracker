import { useState } from 'react';
import type { Meal } from '@health-tracker/shared';
import { Pencil, Trash2, UtensilsCrossed } from 'lucide-react';
import { useDeleteMeal, useMeals } from '../hooks/useMeals';
import { formatDateTime } from '../../../lib/date';
import { Card } from '../../../components/ui/Card';
import { MEAL_CATEGORY_LABELS } from './meal-categories';
import { MealEditModal } from './MealEditModal';

export function MealHistoryList() {
  const { data: meals, isLoading, isError } = useMeals();
  const deleteMeal = useDeleteMeal();
  const [editingMeal, setEditingMeal] = useState<Meal | null>(null);

  if (isLoading) {
    return <p className="text-sm text-slate-500 dark:text-slate-400">Carregando histórico...</p>;
  }

  if (isError) {
    return <p className="text-sm text-red-600 dark:text-red-400">Erro ao carregar refeições.</p>;
  }

  if (!meals || meals.length === 0) {
    return <p className="text-sm text-slate-500 dark:text-slate-400">Nenhuma refeição registrada ainda.</p>;
  }

  return (
    <>
      <ul className="space-y-3">
        {meals.map((meal) => (
          <li key={meal.id}>
            <Card className="flex items-start justify-between gap-3">
              <div className="flex items-start gap-3">
                {meal.photoPath ? (
                  <img
                    src={meal.photoPath}
                    alt={meal.description}
                    className="h-14 w-14 shrink-0 rounded-lg object-cover"
                  />
                ) : (
                  <span className="flex h-14 w-14 shrink-0 items-center justify-center rounded-lg bg-slate-100 text-slate-400 dark:bg-slate-800 dark:text-slate-500">
                    <UtensilsCrossed className="h-6 w-6" />
                  </span>
                )}
                <div>
                  <p className="text-sm font-semibold text-slate-800 dark:text-slate-100">
                    {MEAL_CATEGORY_LABELS[meal.category]}
                  </p>
                  <p className="text-xs text-slate-400 dark:text-slate-500">{formatDateTime(meal.eatenAt)}</p>
                  <p className="mt-1 text-sm text-slate-600 dark:text-slate-300">{meal.description}</p>

                  {meal.items && meal.items.length > 0 && (
                    <div className="mt-2 flex flex-wrap gap-1.5">
                      {meal.items.map((item) => (
                        <span
                          key={item.id}
                          className="inline-flex items-center gap-1 rounded-md bg-indigo-50 px-2 py-0.5 text-[11px] font-medium text-indigo-700 dark:bg-indigo-950/60 dark:text-indigo-300"
                        >
                          {item.name} • {item.amount} {item.unit}
                        </span>
                      ))}
                    </div>
                  )}
                </div>
              </div>

              <div className="flex shrink-0 items-center gap-1">
                <button
                  type="button"
                  onClick={() => setEditingMeal(meal)}
                  className="rounded-lg p-2 text-slate-400 hover:bg-indigo-50 hover:text-indigo-600 dark:hover:bg-indigo-950/40 dark:hover:text-indigo-400"
                  aria-label="Editar refeição"
                >
                  <Pencil className="h-4 w-4" />
                </button>
                <button
                  type="button"
                  onClick={() => deleteMeal.mutate(meal.id)}
                  className="rounded-lg p-2 text-slate-400 hover:bg-red-50 hover:text-red-600 dark:hover:bg-red-950/40 dark:hover:text-red-400"
                  aria-label="Remover refeição"
                >
                  <Trash2 className="h-4 w-4" />
                </button>
              </div>
            </Card>
          </li>
        ))}
      </ul>

      <MealEditModal
        open={Boolean(editingMeal)}
        onClose={() => setEditingMeal(null)}
        meal={editingMeal}
      />
    </>
  );
}
