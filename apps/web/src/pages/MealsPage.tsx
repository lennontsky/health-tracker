import { useState } from 'react';
import { BookOpen, Utensils } from 'lucide-react';
import { PageHeader } from '../components/layout/PageHeader';
import { MealForm } from '../features/meals/components/MealForm';
import { MealHistoryList } from '../features/meals/components/MealHistoryList';
import { RecipeList } from '../features/recipes/components/RecipeList';

type Tab = 'meals' | 'recipes';

export function MealsPage() {
  const [activeTab, setActiveTab] = useState<Tab>('meals');

  return (
    <div className="space-y-6">
      <PageHeader
        title="Refeições & Nutrição"
        description="Registre refeições diárias e gerencie seu catálogo de receitas culinárias"
      />

      {/* Navegação por Abas */}
      <div className="flex gap-2 border-b border-slate-200 pb-3 dark:border-slate-800">
        <button
          type="button"
          onClick={() => setActiveTab('meals')}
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
          onClick={() => setActiveTab('recipes')}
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

      {activeTab === 'meals' ? (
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
    </div>
  );
}
