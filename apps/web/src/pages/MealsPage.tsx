import { useState, useEffect } from 'react';
import { useSearchParams } from 'react-router-dom';
import { BookOpen, Calendar, Scale, Utensils } from 'lucide-react';
import { PageHeader } from '../components/layout/PageHeader';
import { Button } from '../components/ui/Button';
import { MealForm } from '../features/meals/components/MealForm';
import { MealHistoryList } from '../features/meals/components/MealHistoryList';
import { MealPlannerWeekView } from '../features/meals/components/MealPlannerWeekView';
import { RecipeList } from '../features/recipes/components/RecipeList';
import { RecipeConverterModal } from '../features/recipes/components/RecipeConverterModal';

type Tab = 'planner' | 'meals' | 'recipes';

export function MealsPage() {
  const [searchParams, setSearchParams] = useSearchParams();
  const initialTab = (searchParams.get('tab') as Tab) || 'meals';
  const [activeTab, setActiveTab] = useState<Tab>(
    ['planner', 'meals', 'recipes'].includes(initialTab) ? initialTab : 'meals',
  );
  const [converterOpen, setConverterOpen] = useState(false);

  useEffect(() => {
    const tabParam = searchParams.get('tab') as Tab;
    if (tabParam && ['planner', 'meals', 'recipes'].includes(tabParam)) {
      setActiveTab(tabParam);
    }
  }, [searchParams]);

  const handleTabChange = (tab: Tab) => {
    setActiveTab(tab);
    setSearchParams((prev) => {
      const next = new URLSearchParams(prev);
      next.set('tab', tab);
      return next;
    });
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <PageHeader
          title="Refeições & Nutrição"
          description="Planeje as refeições da semana, registre o consumo diário e gerencie seu catálogo de receitas"
        />

        <div className="flex items-center gap-2">
          <Button
            type="button"
            variant="secondary"
            onClick={() => setConverterOpen(true)}
            className="flex items-center gap-1.5"
            title="Conversor de medidas culinárias"
          >
            <Scale className="h-4 w-4 text-indigo-600 dark:text-indigo-400" />
            <span className="text-xs">Conversor de Medidas</span>
          </Button>
        </div>
      </div>

      {/* Navegação por Abas */}
      <div className="flex flex-wrap gap-2 border-b border-slate-200 pb-3 dark:border-slate-800">
        <button
          type="button"
          onClick={() => handleTabChange('planner')}
          className={`flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-sm font-medium transition-colors ${
            activeTab === 'planner'
              ? 'bg-indigo-600 text-white shadow-sm'
              : 'bg-slate-100 text-slate-600 hover:bg-slate-200 dark:bg-slate-800 dark:text-slate-300 dark:hover:bg-slate-700'
          }`}
        >
          <Calendar className="h-4 w-4" />
          Planejador Semanal
        </button>

        <button
          type="button"
          onClick={() => handleTabChange('meals')}
          className={`flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-sm font-medium transition-colors ${
            activeTab === 'meals'
              ? 'bg-indigo-600 text-white shadow-sm'
              : 'bg-slate-100 text-slate-600 hover:bg-slate-200 dark:bg-slate-800 dark:text-slate-300 dark:hover:bg-slate-700'
          }`}
        >
          <Utensils className="h-4 w-4" />
          Refeições Registradas
        </button>

        <button
          type="button"
          onClick={() => handleTabChange('recipes')}
          className={`flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-sm font-medium transition-colors ${
            activeTab === 'recipes'
              ? 'bg-indigo-600 text-white shadow-sm'
              : 'bg-slate-100 text-slate-600 hover:bg-slate-200 dark:bg-slate-800 dark:text-slate-300 dark:hover:bg-slate-700'
          }`}
        >
          <BookOpen className="h-4 w-4" />
          Livro de Receitas
        </button>
      </div>

      {activeTab === 'planner' ? (
        <MealPlannerWeekView />
      ) : activeTab === 'meals' ? (
        <div className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_minmax(0,1fr)]">
          <MealForm />

          <div>
            <h2 className="mb-3 text-sm font-semibold uppercase tracking-wide text-slate-500 dark:text-slate-400">
              Histórico recente
            </h2>
            <MealHistoryList />
          </div>
        </div>
      ) : (
        <RecipeList />
      )}

      <RecipeConverterModal
        open={converterOpen}
        onClose={() => setConverterOpen(false)}
      />
    </div>
  );
}
