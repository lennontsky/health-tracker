import { useEffect, useState } from 'react';
import type { MealPlan, MealPlanSlot } from '@health-tracker/shared';
import { BookOpen, Check, Edit3, Loader2, Sparkles, Trash2, Utensils } from 'lucide-react';
import { Button } from '../../../components/ui/Button';
import { Modal } from '../../../components/ui/Modal';
import { useRecipes } from '../../recipes/hooks/useRecipes';
import { useDeleteMealPlan, useUpsertMealPlan } from '../hooks/useMealPlans';
import { MEAL_CATEGORY_LABELS } from './meal-categories';

interface MealPlanSlotModalProps {
  open: boolean;
  onClose: () => void;
  date: string;
  slot: MealPlanSlot;
  plan?: MealPlan | null;
}

export function MealPlanSlotModal({
  open,
  onClose,
  date,
  slot,
  plan,
}: MealPlanSlotModalProps) {
  const { data: recipes = [], isLoading: isLoadingRecipes } = useRecipes();
  const upsertMutation = useUpsertMealPlan();
  const deleteMutation = useDeleteMealPlan();

  const [mode, setMode] = useState<'recipe' | 'custom'>('custom');
  const [selectedRecipeId, setSelectedRecipeId] = useState<string>('');
  const [recipeSearch, setRecipeSearch] = useState('');
  const [title, setTitle] = useState('');
  const [notes, setNotes] = useState('');

  useEffect(() => {
    if (open) {
      if (plan) {
        setTitle(plan.title);
        setNotes(plan.notes ?? '');
        if (plan.recipeId) {
          setMode('recipe');
          setSelectedRecipeId(plan.recipeId);
        } else {
          setMode('custom');
          setSelectedRecipeId('');
        }
      } else {
        setTitle('');
        setNotes('');
        setSelectedRecipeId('');
        setMode('custom');
      }
      setRecipeSearch('');
    }
  }, [open, plan]);

  const filteredRecipes = recipes.filter((r) =>
    r.name.toLowerCase().includes(recipeSearch.toLowerCase()),
  );

  const selectedRecipe = recipes.find((r) => r.id === selectedRecipeId);

  const handleSelectRecipe = (recipe: (typeof recipes)[number]) => {
    setSelectedRecipeId(recipe.id);
    setTitle(recipe.name);
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    const finalTitle = mode === 'recipe' && selectedRecipe ? selectedRecipe.name : title.trim();

    if (!finalTitle) return;

    await upsertMutation.mutateAsync({
      date,
      slot,
      title: finalTitle,
      recipeId: mode === 'recipe' && selectedRecipeId ? selectedRecipeId : null,
      notes: notes.trim() || null,
    });

    onClose();
  };

  const handleDelete = async () => {
    if (!plan?.id) return;
    if (window.confirm('Tem certeza que deseja remover esta refeição planejada?')) {
      await deleteMutation.mutateAsync(plan.id);
      onClose();
    }
  };

  const formattedDate = (() => {
    if (!date) return '';
    const [y, m, d] = date.split('-');
    return `${d}/${m}/${y}`;
  })();

  const slotLabel = MEAL_CATEGORY_LABELS[slot] ?? slot;

  return (
    <Modal
      open={open}
      onClose={onClose}
      title={plan ? 'Editar Refeição Planejada' : 'Planejar Refeição'}
    >
      <form onSubmit={handleSave} className="space-y-4">
        {/* Identificação do Slot e Data */}
        <div className="flex items-center justify-between rounded-lg bg-indigo-50 p-2.5 text-xs text-indigo-900 dark:bg-indigo-950/40 dark:text-indigo-200">
          <div className="flex items-center gap-2">
            <Utensils className="h-4 w-4 text-indigo-600 dark:text-indigo-400" />
            <span className="font-semibold">{slotLabel}</span>
          </div>
          <span className="font-medium text-slate-600 dark:text-slate-300">
            {formattedDate}
          </span>
        </div>

        {/* Alternância de Modo: Receita vs Texto Livre */}
        <div className="flex rounded-lg bg-slate-100 p-1 dark:bg-slate-800">
          <button
            type="button"
            onClick={() => setMode('custom')}
            className={`flex flex-1 items-center justify-center gap-1.5 rounded-md py-1.5 text-xs font-medium transition ${
              mode === 'custom'
                ? 'bg-white text-indigo-600 shadow-sm dark:bg-slate-700 dark:text-indigo-400'
                : 'text-slate-600 hover:text-slate-900 dark:text-slate-400 dark:hover:text-slate-200'
            }`}
          >
            <Edit3 className="h-3.5 w-3.5" />
            Texto Livre / Prato
          </button>
          <button
            type="button"
            onClick={() => setMode('recipe')}
            className={`flex flex-1 items-center justify-center gap-1.5 rounded-md py-1.5 text-xs font-medium transition ${
              mode === 'recipe'
                ? 'bg-white text-indigo-600 shadow-sm dark:bg-slate-700 dark:text-indigo-400'
                : 'text-slate-600 hover:text-slate-900 dark:text-slate-400 dark:hover:text-slate-200'
            }`}
          >
            <BookOpen className="h-3.5 w-3.5" />
            Receita do Catálogo
          </button>
        </div>

        {mode === 'custom' ? (
          <div>
            <label className="block text-xs font-medium text-slate-700 dark:text-slate-300">
              Prato ou Descrição <span className="text-red-500">*</span>
            </label>
            <input
              type="text"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="Ex: Marmita de frango, Restô de ontem, Comer fora..."
              className="mt-1 w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-800 placeholder-slate-400 focus:border-indigo-500 focus:outline-none focus:ring-1 focus:ring-indigo-500 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100"
              required
            />
          </div>
        ) : (
          <div className="space-y-2">
            <label className="block text-xs font-medium text-slate-700 dark:text-slate-300">
              Selecione uma receita do catálogo <span className="text-red-500">*</span>
            </label>

            {isLoadingRecipes ? (
              <div className="flex items-center justify-center py-4 text-xs text-slate-500">
                <Loader2 className="mr-2 h-4 w-4 animate-spin" /> Carregando receitas...
              </div>
            ) : recipes.length === 0 ? (
              <p className="rounded-lg border border-dashed border-slate-300 p-3 text-center text-xs text-slate-500 dark:border-slate-700">
                Nenhuma receita cadastrada ainda. Cadastre receitas na aba &quot;Livro de Receitas&quot;.
              </p>
            ) : (
              <>
                <input
                  type="text"
                  value={recipeSearch}
                  onChange={(e) => setRecipeSearch(e.target.value)}
                  placeholder="Buscar receita por nome..."
                  className="w-full rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-xs text-slate-800 placeholder-slate-400 focus:border-indigo-500 focus:outline-none dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100"
                />

                <div className="max-h-40 space-y-1 overflow-y-auto rounded-lg border border-slate-200 p-1 dark:border-slate-800">
                  {filteredRecipes.map((r) => {
                    const isSelected = selectedRecipeId === r.id;
                    return (
                      <button
                        key={r.id}
                        type="button"
                        onClick={() => handleSelectRecipe(r)}
                        className={`flex w-full items-center justify-between rounded-md px-2.5 py-1.5 text-left text-xs transition ${
                          isSelected
                            ? 'bg-indigo-50 font-semibold text-indigo-700 dark:bg-indigo-950/60 dark:text-indigo-300'
                            : 'text-slate-700 hover:bg-slate-100 dark:text-slate-300 dark:hover:bg-slate-800'
                        }`}
                      >
                        <span className="truncate">{r.name}</span>
                        {isSelected && <Check className="h-3.5 w-3.5 text-indigo-600 dark:text-indigo-400" />}
                      </button>
                    );
                  })}
                  {filteredRecipes.length === 0 && (
                    <p className="p-2 text-center text-xs text-slate-400">
                      Nenhuma receita encontrada para a busca.
                    </p>
                  )}
                </div>
              </>
            )}

            {selectedRecipe && (
              <div className="flex items-center gap-1.5 text-xs text-emerald-600 dark:text-emerald-400">
                <Sparkles className="h-3.5 w-3.5" />
                <span>Receita selecionada: <strong>{selectedRecipe.name}</strong></span>
              </div>
            )}
          </div>
        )}

        {/* Observações / Anotações */}
        <div>
          <label className="block text-xs font-medium text-slate-700 dark:text-slate-300">
            Observações (opcional)
          </label>
          <textarea
            value={notes}
            onChange={(e) => setNotes(e.target.value)}
            rows={2}
            placeholder="Ex: Descongelar a carne de manhã, render para 3 pessoas..."
            className="mt-1 w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-xs text-slate-800 placeholder-slate-400 focus:border-indigo-500 focus:outline-none focus:ring-1 focus:ring-indigo-500 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100"
          />
        </div>

        {/* Botões de Ação */}
        <div className="flex items-center justify-between pt-2">
          {plan ? (
            <Button
              type="button"
              variant="danger"
              onClick={handleDelete}
              disabled={deleteMutation.isPending}
              className="flex items-center gap-1 px-3 py-1.5 text-xs"
            >
              <Trash2 className="h-3.5 w-3.5" />
              Remover
            </Button>
          ) : (
            <div />
          )}

          <div className="flex items-center gap-2">
            <Button
              type="button"
              variant="secondary"
              onClick={onClose}
              className="px-3 py-1.5 text-xs"
            >
              Cancelar
            </Button>
            <Button
              type="submit"
              variant="primary"
              disabled={
                upsertMutation.isPending ||
                (mode === 'custom' ? !title.trim() : !selectedRecipeId)
              }
              className="flex items-center gap-1 px-3 py-1.5 text-xs"
            >
              {upsertMutation.isPending && (
                <Loader2 className="h-3.5 w-3.5 animate-spin" />
              )}
              Salvar
            </Button>
          </div>
        </div>
      </form>
    </Modal>
  );
}
