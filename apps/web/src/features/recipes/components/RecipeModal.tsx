import { useState, useEffect } from 'react';
import type {
  CreateRecipeInput,
  Recipe,
  RecipeIngredientInput,
  RecipeUnit,
} from '@health-tracker/shared';
import { Plus, Scale, Trash2 } from 'lucide-react';
import { Modal } from '../../../components/ui/Modal';
import { Field } from '../../../components/ui/Field';
import { Button } from '../../../components/ui/Button';
import { useCreateRecipe, useUpdateRecipe } from '../hooks/useRecipes';
import { RecipeConverterModal } from './RecipeConverterModal';

const UNIT_OPTIONS: { label: string; value: RecipeUnit }[] = [
  { label: 'Gramas (g)', value: 'g' },
  { label: 'Mililitros (ml)', value: 'ml' },
  { label: 'Unidade(s)', value: 'unit' },
  { label: 'Porção/Fatia', value: 'portion' },
  { label: 'Colher de sopa (tbsp)', value: 'tbsp' },
  { label: 'Colher de chá (tsp)', value: 'tsp' },
  { label: 'Xícara (cup)', value: 'cup' },
];

type RecipeModalProps = {
  open: boolean;
  onClose: () => void;
  recipe?: Recipe | null;
};

export function RecipeModal({ open, onClose, recipe }: RecipeModalProps) {
  const [name, setName] = useState('');
  const [description, setDescription] = useState('');
  const [instructions, setInstructions] = useState('');
  const [servings, setServings] = useState(1);
  const [ingredients, setIngredients] = useState<RecipeIngredientInput[]>([
    { name: '', amount: 1, unit: 'unit' },
  ]);
  const [formError, setFormError] = useState<string | null>(null);
  const [converterIndex, setConverterIndex] = useState<number | null>(null);

  const createRecipe = useCreateRecipe();
  const updateRecipe = useUpdateRecipe();

  useEffect(() => {
    if (!open) return;
    if (recipe) {
      setName(recipe.name);
      setDescription(recipe.description ?? '');
      setInstructions(recipe.instructions ?? '');
      setServings(recipe.servings || 1);
      setIngredients(
        recipe.ingredients && recipe.ingredients.length > 0
          ? recipe.ingredients.map((ing) => ({
              id: ing.id,
              name: ing.name,
              amount: ing.amount,
              unit: ing.unit,
            }))
          : [{ name: '', amount: 1, unit: 'unit' }],
      );
    } else {
      setName('');
      setDescription('');
      setInstructions('');
      setServings(1);
      setIngredients([{ name: '', amount: 1, unit: 'unit' }]);
    }
    setFormError(null);
  }, [open, recipe]);

  function handleAddIngredient() {
    setIngredients([...ingredients, { name: '', amount: 1, unit: 'g' }]);
  }

  function handleRemoveIngredient(index: number) {
    if (ingredients.length <= 1) {
      setFormError('A receita precisa de pelo menos 1 ingrediente.');
      return;
    }
    setIngredients(ingredients.filter((_, i) => i !== index));
  }

  function handleIngredientChange(
    index: number,
    field: keyof RecipeIngredientInput,
    value: any,
  ) {
    const updated = [...ingredients];
    updated[index] = {
      ...updated[index],
      [field]: field === 'amount' ? Math.max(0, Number(value) || 0) : value,
    };
    setIngredients(updated);
  }

  function handleSubmit(event: React.FormEvent) {
    event.preventDefault();
    setFormError(null);

    const trimmedName = name.trim();
    if (!trimmedName) {
      setFormError('O nome da receita é obrigatório.');
      return;
    }

    const validIngredients = ingredients.filter((ing) => ing.name.trim() !== '');
    if (validIngredients.length === 0) {
      setFormError('Adicione pelo menos um ingrediente com nome e quantidade.');
      return;
    }

    const payload: CreateRecipeInput = {
      name: trimmedName,
      description: description.trim() || null,
      instructions: instructions.trim() || null,
      servings: Math.max(1, servings),
      ingredients: validIngredients,
    };

    if (recipe) {
      updateRecipe.mutate(
        { id: recipe.id, input: payload },
        {
          onSuccess: onClose,
          onError: (err) => setFormError(err.message),
        },
      );
    } else {
      createRecipe.mutate(payload, {
        onSuccess: onClose,
        onError: (err) => setFormError(err.message),
      });
    }
  }

  const isPending = createRecipe.isPending || updateRecipe.isPending;

  return (
    <Modal
      open={open}
      onClose={onClose}
      title={recipe ? 'Editar Receita' : 'Cadastrar Nova Receita'}
    >
      <form onSubmit={handleSubmit} className="space-y-4">
        {formError && (
          <div className="rounded-lg bg-red-50 p-3 text-xs text-red-600 dark:bg-red-950/60 dark:text-red-400">
            {formError}
          </div>
        )}

        <div className="grid gap-4 sm:grid-cols-3">
          <div className="sm:col-span-2">
            <Field
              id="recipe-name"
              label="Nome da Receita"
              type="text"
              placeholder="Ex: Panqueca de Aveia"
              value={name}
              onChange={(e) => setName(e.target.value)}
              required
            />
          </div>
          <div>
            <Field
              id="recipe-servings"
              label="Rendimento (Porções)"
              type="number"
              min="1"
              value={servings}
              onChange={(e) => setServings(Math.max(1, parseInt(e.target.value, 10) || 1))}
              required
            />
          </div>
        </div>

        <div>
          <label
            htmlFor="recipe-description"
            className="mb-1 block text-sm font-medium text-slate-700 dark:text-slate-300"
          >
            Descrição curta (opcional)
          </label>
          <input
            id="recipe-description"
            type="text"
            placeholder="Ex: Opção leve e rica em fibras para o café"
            value={description}
            onChange={(e) => setDescription(e.target.value)}
            className="w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm text-slate-700 outline-none focus:border-indigo-400 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100 dark:placeholder:text-slate-500"
          />
        </div>

        {/* Lista de Ingredientes Dinâmica */}
        <div className="space-y-2 border-t border-slate-200 pt-3 dark:border-slate-800">
          <div className="flex items-center justify-between">
            <label className="text-sm font-semibold text-slate-800 dark:text-slate-200">
              Ingredientes
            </label>
            <button
              type="button"
              onClick={handleAddIngredient}
              className="flex items-center gap-1 text-xs font-semibold text-indigo-600 hover:text-indigo-700 dark:text-indigo-400"
            >
              <Plus className="h-3.5 w-3.5" />
              Adicionar ingrediente
            </button>
          </div>

          <div className="space-y-2">
            {ingredients.map((ing, index) => (
              <div key={index} className="flex items-center gap-2">
                <input
                  type="text"
                  placeholder="Nome do ingrediente"
                  value={ing.name}
                  onChange={(e) =>
                    handleIngredientChange(index, 'name', e.target.value)
                  }
                  className="min-w-0 flex-1 rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs text-slate-700 outline-none focus:border-indigo-400 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100"
                  required
                />
                <input
                  type="number"
                  placeholder="Qtd"
                  min="0.1"
                  step="any"
                  value={ing.amount}
                  onChange={(e) =>
                    handleIngredientChange(index, 'amount', e.target.value)
                  }
                  className="w-16 rounded-lg border border-slate-200 bg-white px-2 py-1.5 text-xs text-slate-700 outline-none focus:border-indigo-400 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100"
                  required
                />
                <select
                  value={ing.unit}
                  onChange={(e) =>
                    handleIngredientChange(index, 'unit', e.target.value)
                  }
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
                  onClick={() => setConverterIndex(index)}
                  className="rounded p-1 text-slate-400 hover:text-indigo-600 dark:hover:text-indigo-400"
                  title="Converter medida deste ingrediente"
                  aria-label="Converter medida"
                >
                  <Scale className="h-4 w-4" />
                </button>
                <button
                  type="button"
                  onClick={() => handleRemoveIngredient(index)}
                  className="rounded p-1 text-slate-400 hover:text-red-600 dark:hover:text-red-400"
                  aria-label="Remover ingrediente"
                >
                  <Trash2 className="h-4 w-4" />
                </button>
              </div>
            ))}
          </div>
        </div>

        {/* Modo de Preparo */}
        <div className="border-t border-slate-200 pt-3 dark:border-slate-800">
          <label
            htmlFor="recipe-instructions"
            className="mb-1 block text-sm font-medium text-slate-700 dark:text-slate-300"
          >
            Modo de Preparo / Instruções
          </label>
          <textarea
            id="recipe-instructions"
            rows={3}
            placeholder="Descreva o passo a passo da receita..."
            value={instructions}
            onChange={(e) => setInstructions(e.target.value)}
            className="w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs text-slate-700 outline-none focus:border-indigo-400 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100 dark:placeholder:text-slate-500"
          />
        </div>

        <div className="flex justify-end gap-2 pt-2">
          <Button type="button" variant="secondary" onClick={onClose} disabled={isPending}>
            Cancelar
          </Button>
          <Button type="submit" disabled={isPending}>
            {isPending ? 'Salvando...' : recipe ? 'Salvar Alterações' : 'Cadastrar Receita'}
          </Button>
        </div>
      </form>

      {converterIndex !== null && (
        <RecipeConverterModal
          open={true}
          onClose={() => setConverterIndex(null)}
          onApply={(convertedAmount, unit) => {
            const updated = [...ingredients];
            updated[converterIndex] = {
              ...updated[converterIndex],
              amount: convertedAmount,
              unit: unit as RecipeUnit,
            };
            setIngredients(updated);
            setConverterIndex(null);
          }}
        />
      )}
    </Modal>
  );
}
