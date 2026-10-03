import { PageHeader } from '../components/layout/PageHeader';
import { MealForm } from '../features/meals/components/MealForm';
import { MealHistoryList } from '../features/meals/components/MealHistoryList';

export function MealsPage() {
  return (
    <div>
      <PageHeader
        title="Refeições"
        description="Registre refeições com categoria, descrição e foto"
      />

      <div className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_minmax(0,1fr)]">
        <MealForm />

        <div>
          <h2 className="mb-3 text-sm font-semibold uppercase tracking-wide text-slate-500 dark:text-slate-400">
            Histórico recente
          </h2>
          <MealHistoryList />
        </div>
      </div>
    </div>
  );
}
