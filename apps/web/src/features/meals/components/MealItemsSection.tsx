import { useState } from 'react';
import type { MealItemInput, RecipeUnit } from '@health-tracker/shared';
import { BookOpen, Plus, Trash2 } from 'lucide-react';
import { useRecipes } from '../../recipes/hooks/useRecipes';

interface MealItemsSectionProps {
  items: MealItemInput[];
  onChange: (items: MealItemInput[]) => void;
}

const UNIT_OPTIONS: { label: string; value: RecipeUnit }[] = [
  { label: 'Porção/Fatia', value: 'portion' },
  { label: 'Gramas (g)', value: 'g' },
  { label: 'Mililitros (ml)', value: 'ml' },
  { label: 'Unidade(s)', value: 'unit' },
  { label: 'Colher de sopa (tbsp)', value: 'tbsp' },
  { label: 'Colher de chá (tsp)', value: 'tsp' },
  { label: 'Xícara (cup)', value: 'cup' },
];

export function MealItemsSection({ items, onChange }: MealItemsSectionProps) {
  const { data: recipes = [] } = useRecipes();
  const [selectedRecipeId, setSelectedRecipeId] = useState<string>('');
  const [recipeServings, setRecipeServings] = useState<number>(1);

  function handleAddRecipe() {
    if (!selectedRecipeId) return;
    const recipe = recipes.find((r) => r.id === selectedRecipeId);
    if (!recipe) return;

    const newItem: MealItemInput = {
      recipeId: recipe.id,
      name: `${recipe.name} (${recipeServings} porção${recipeServings > 1 ? 'ões' : ''})`,
      amount: recipeServings,
      unit: 'portion',
    };

    onChange([...items, newItem]);
    setSelectedRecipeId('');
    setRecipeServings(1);
  }

  function handleAddCustomItem() {
    onChange([
      ...items,
      {
        recipeId: null,
        name: '',
        amount: 1,
        unit: 'unit',
      },
    ]);
  }

  function handleRemoveItem(index: number) {
    onChange(items.filter((_, i) => i !== index));
  }

  function handleItemChange(
    index: number,
    field: keyof MealItemInput,
    value: any,
  ) {
    const updated = [...items];
    updated[index] = {
      ...updated[index],
      [field]: field === 'amount' ? Math.max(0, Number(value) || 0) : value,
    };
    onChange(updated);
  }

  return (
    <div className="space-y-3 rounded-xl border border-slate-200 bg-slate-50/50 p-3.5 dark:border-slate-800 dark:bg-slate-900/40">
      <div className="flex items-center justify-between">
        <div>
          <label className="text-sm font-semibold text-slate-800 dark:text-slate-200">
            Alimentos e Receitas Consumidas
          </label>
          <p className="text-xs text-slate-500 dark:text-slate-400">
            Adicione porções de receitas cadastradas ou ingredientes avulsos
          </p>
        </div>
      </div>

      {/* Seletor rápido de receita do catálogo */}
      {recipes.length > 0 && (
        <div className="flex flex-wrap items-end gap-2 rounded-lg bg-indigo-50/60 p-2.5 dark:bg-indigo-950/20">
          <div className="min-w-[160px] flex-1">
            <label
              htmlFor="link-recipe-select"
              className="mb-1 block text-xs font-medium text-indigo-900 dark:text-indigo-200"
            >
              <span className="flex items-center gap-1">
                <BookOpen className="h-3.5 w-3.5 text-indigo-600 dark:text-indigo-400" />
                Vincular Receita
              </span>
            </label>
            <select
              id="link-recipe-select"
              value={selectedRecipeId}
              onChange={(e) => setSelectedRecipeId(e.target.value)}
              className="w-full rounded-lg border border-indigo-200 bg-white px-2.5 py-1.5 text-xs text-slate-700 outline-none focus:border-indigo-400 dark:border-indigo-800 dark:bg-slate-800 dark:text-slate-100"
            >
              <option value="">Selecione uma receita...</option>
              {recipes.map((r) => (
                <option key={r.id} value={r.id}>
                  {r.name} ({r.servings} porções no rendimento)
                </option>
              ))}
            </select>
          </div>

          <div className="w-20">
            <label className="mb-1 block text-xs font-medium text-indigo-900 dark:text-indigo-200">
              Porções
            </label>
            <input
              type="number"
              min="0.1"
              step="any"
              value={recipeServings}
              onChange={(e) => setRecipeServings(Math.max(0.1, Number(e.target.value) || 1))}
              className="w-full rounded-lg border border-indigo-200 bg-white px-2 py-1.5 text-xs text-slate-700 outline-none focus:border-indigo-400 dark:border-indigo-800 dark:bg-slate-800 dark:text-slate-100"
            />
          </div>

          <button
            type="button"
            disabled={!selectedRecipeId}
            onClick={handleAddRecipe}
            className="flex items-center gap-1 rounded-lg bg-indigo-600 px-3 py-1.5 text-xs font-semibold text-white transition-colors hover:bg-indigo-700 disabled:cursor-not-allowed disabled:bg-indigo-300 dark:disabled:bg-indigo-950 dark:disabled:text-indigo-400"
          >
            <Plus className="h-3.5 w-3.5" />
            Adicionar
          </button>
        </div>
      )}

      {/* Lista de itens configurados */}
      {items.length > 0 && (
        <div className="space-y-2">
          {items.map((item, index) => (
            <div key={index} className="flex items-center gap-2">
              <input
                type="text"
                placeholder="Ex: Maçã, Pão, 1 porção..."
                value={item.name}
                onChange={(e) => handleItemChange(index, 'name', e.target.value)}
                className="min-w-0 flex-1 rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs text-slate-700 outline-none focus:border-indigo-400 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100"
                required
              />

              <input
                type="number"
                placeholder="Qtd"
                min="0.01"
                step="any"
                value={item.amount}
                onChange={(e) => handleItemChange(index, 'amount', e.target.value)}
                className="w-16 rounded-lg border border-slate-200 bg-white px-2 py-1.5 text-xs text-slate-700 outline-none focus:border-indigo-400 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100"
                required
              />

              <select
                value={item.unit}
                onChange={(e) => handleItemChange(index, 'unit', e.target.value)}
                className="w-28 rounded-lg border border-slate-200 bg-white px-2 py-1.5 text-xs text-slate-700 outline-none focus:border-indigo-400 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100"
              >
                {UNIT_OPTIONS.map((u) => (
                  <option key={u.value} value={u.value}>
                    {u.label}
                  </option>
                ))}
              </select>

              <button
                type="button"
                onClick={() => handleRemoveItem(index)}
                className="rounded p-1 text-slate-400 hover:text-red-600 dark:hover:text-red-400"
                title="Remover item"
                aria-label="Remover item"
              >
                <Trash2 className="h-4 w-4" />
              </button>
            </div>
          ))}
        </div>
      )}

      <div>
        <button
          type="button"
          onClick={handleAddCustomItem}
          className="flex items-center gap-1 text-xs font-semibold text-indigo-600 hover:text-indigo-700 dark:text-indigo-400"
        >
          <Plus className="h-3.5 w-3.5" />
          + Adicionar ingrediente / alimento avulso
        </button>
      </div>
    </div>
  );
}
