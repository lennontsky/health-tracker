import { useState } from 'react';
import type { Recipe } from '@health-tracker/shared';
import { Plus, Search, Utensils, Pencil, Trash2 } from 'lucide-react';
import { Card } from '../../../components/ui/Card';
import { Button } from '../../../components/ui/Button';
import { useDeleteRecipe, useRecipes } from '../hooks/useRecipes';
import { RecipeModal } from './RecipeModal';

export function RecipeList() {
  const { data: recipes, isLoading, isError } = useRecipes();
  const deleteRecipe = useDeleteRecipe();

  const [searchTerm, setSearchTerm] = useState('');
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingRecipe, setEditingRecipe] = useState<Recipe | null>(null);

  function handleOpenCreate() {
    setEditingRecipe(null);
    setIsModalOpen(true);
  }

  function handleOpenEdit(recipe: Recipe) {
    setEditingRecipe(recipe);
    setIsModalOpen(true);
  }

  function handleDelete(id: string) {
    if (window.confirm('Tem certeza de que deseja excluir esta receita?')) {
      deleteRecipe.mutate(id);
    }
  }

  const filteredRecipes = (recipes ?? []).filter((r) => {
    const term = searchTerm.toLowerCase();
    const matchName = r.name.toLowerCase().includes(term);
    const matchDesc = r.description?.toLowerCase().includes(term);
    const matchIng = r.ingredients?.some((ing) =>
      ing.name.toLowerCase().includes(term),
    );
    return matchName || matchDesc || matchIng;
  });

  return (
    <div className="space-y-4">
      {/* Barra de Ações: Busca e Botão Nova Receita */}
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div className="relative flex-1 max-w-sm">
          <Search className="absolute left-3 top-2.5 h-4 w-4 text-slate-400" />
          <input
            type="text"
            placeholder="Buscar receitas ou ingredientes..."
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            className="w-full rounded-lg border border-slate-200 bg-white py-1.5 pl-9 pr-3 text-sm text-slate-700 outline-none focus:border-indigo-400 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100 dark:placeholder:text-slate-500"
          />
        </div>

        <Button onClick={handleOpenCreate} className="flex items-center gap-1.5">
          <Plus className="h-4 w-4" />
          Nova Receita
        </Button>
      </div>

      {isLoading && (
        <p className="text-sm text-slate-500 dark:text-slate-400">
          Carregando receitas...
        </p>
      )}

      {isError && (
        <p className="text-sm text-red-600 dark:text-red-400">
          Erro ao carregar o livro de receitas.
        </p>
      )}

      {!isLoading && !isError && filteredRecipes.length === 0 && (
        <Card className="flex flex-col items-center justify-center p-8 text-center text-slate-500 dark:text-slate-400">
          <Utensils className="h-10 w-10 text-slate-300 dark:text-slate-600 mb-2" />
          <p className="text-sm font-medium">
            {searchTerm
              ? 'Nenhuma receita encontrada para a busca.'
              : 'Nenhuma receita cadastrada ainda.'}
          </p>
          <p className="text-xs text-slate-400 mt-1">
            Cadastre suas receitas favoritas para consultar e registrar porções com facilidade.
          </p>
        </Card>
      )}

      {/* Grade de Receitas */}
      <div className="grid gap-4 sm:grid-cols-2">
        {filteredRecipes.map((recipe) => (
          <Card
            key={recipe.id}
            className="flex flex-col justify-between border-slate-200 dark:border-slate-700"
          >
            <div>
              <div className="flex items-start justify-between gap-2">
                <h3 className="text-base font-semibold text-slate-800 dark:text-slate-100">
                  {recipe.name}
                </h3>
                <span className="shrink-0 rounded-full bg-indigo-50 px-2.5 py-0.5 text-xs font-semibold text-indigo-700 dark:bg-indigo-950/60 dark:text-indigo-300">
                  {recipe.servings} {recipe.servings === 1 ? 'porção' : 'porções'}
                </span>
              </div>

              {recipe.description && (
                <p className="mt-1 text-xs text-slate-500 dark:text-slate-400 line-clamp-2">
                  {recipe.description}
                </p>
              )}

              {/* Lista de Ingredientes Compacta */}
              <div className="mt-3 border-t border-slate-100 pt-2.5 dark:border-slate-800">
                <span className="text-[11px] font-semibold uppercase tracking-wider text-slate-400 dark:text-slate-500">
                  Ingredientes ({recipe.ingredients?.length ?? 0}):
                </span>
                <ul className="mt-1 space-y-1 text-xs text-slate-600 dark:text-slate-300">
                  {(recipe.ingredients ?? []).map((ing, idx) => (
                    <li key={ing.id ?? idx} className="flex justify-between">
                      <span>• {ing.name}</span>
                      <span className="font-mono text-slate-500 dark:text-slate-400">
                        {ing.amount} {ing.unit}
                      </span>
                    </li>
                  ))}
                </ul>
              </div>

              {recipe.instructions && (
                <div className="mt-3 border-t border-slate-100 pt-2 dark:border-slate-800">
                  <span className="text-[11px] font-semibold uppercase tracking-wider text-slate-400 dark:text-slate-500">
                    Modo de preparo:
                  </span>
                  <p className="mt-1 text-xs text-slate-600 dark:text-slate-300 line-clamp-3 whitespace-pre-line">
                    {recipe.instructions}
                  </p>
                </div>
              )}
            </div>

            <div className="mt-4 flex items-center justify-end gap-1 border-t border-slate-100 pt-2 dark:border-slate-800">
              <button
                type="button"
                onClick={() => handleOpenEdit(recipe)}
                className="rounded-lg p-2 text-slate-400 hover:bg-indigo-50 hover:text-indigo-600 dark:hover:bg-indigo-950/40 dark:hover:text-indigo-400"
                aria-label={`Editar receita ${recipe.name}`}
              >
                <Pencil className="h-4 w-4" />
              </button>
              <button
                type="button"
                onClick={() => handleDelete(recipe.id)}
                className="rounded-lg p-2 text-slate-400 hover:bg-red-50 hover:text-red-600 dark:hover:bg-red-950/40 dark:hover:text-red-400"
                aria-label={`Excluir receita ${recipe.name}`}
              >
                <Trash2 className="h-4 w-4" />
              </button>
            </div>
          </Card>
        ))}
      </div>

      <RecipeModal
        open={isModalOpen}
        onClose={() => setIsModalOpen(false)}
        recipe={editingRecipe}
      />
    </div>
  );
}
