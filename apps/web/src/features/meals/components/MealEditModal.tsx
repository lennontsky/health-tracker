import { useEffect, useRef, useState } from 'react';
import type { Meal, MealCategory, MealItemInput } from '@health-tracker/shared';
import { ImagePlus, X } from 'lucide-react';
import { useUpdateMeal } from '../hooks/useMeals';
import { isoToLocalInput, localInputToISO } from '../../../lib/date';
import { Modal } from '../../../components/ui/Modal';
import { Select } from '../../../components/ui/Select';
import { Field } from '../../../components/ui/Field';
import { Button } from '../../../components/ui/Button';
import { TagInput } from '../../../components/ui/TagInput';
import { MEAL_CATEGORIES, MEAL_CATEGORY_LABELS, SUGGESTED_MEAL_TAGS } from './meal-categories';
import { MealItemsSection } from './MealItemsSection';

type MealEditModalProps = {
  open: boolean;
  onClose: () => void;
  meal: Meal | null;
};

export function MealEditModal({ open, onClose, meal }: MealEditModalProps) {
  const [category, setCategory] = useState<MealCategory>('lunch');
  const [description, setDescription] = useState('');
  const [tags, setTags] = useState<string[]>([]);
  const [eatenAt, setEatenAt] = useState('');
  const [items, setItems] = useState<MealItemInput[]>([]);
  const [photo, setPhoto] = useState<File | null>(null);
  const [photoPreview, setPhotoPreview] = useState<string | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const updateMeal = useUpdateMeal();

  useEffect(() => {
    if (!open || !meal) return;
    setCategory(meal.category);
    setDescription(meal.description);
    setTags(meal.tags ?? []);
    setEatenAt(isoToLocalInput(meal.eatenAt));
    setItems(
      meal.items && meal.items.length > 0
        ? meal.items.map((it) => ({
            id: it.id,
            recipeId: it.recipeId ?? null,
            name: it.name,
            amount: it.amount,
            unit: it.unit,
          }))
        : [],
    );
    setPhoto(null);
    setPhotoPreview(meal.photoPath ?? null);
    if (fileInputRef.current) fileInputRef.current.value = '';
  }, [open, meal]);

  function handlePhotoChange(event: React.ChangeEvent<HTMLInputElement>) {
    const file = event.target.files?.[0] ?? null;
    setPhoto(file);
    setPhotoPreview(file ? URL.createObjectURL(file) : null);
  }

  function clearPhoto() {
    setPhoto(null);
    setPhotoPreview(null);
    if (fileInputRef.current) fileInputRef.current.value = '';
  }

  function handleSubmit(event: React.FormEvent) {
    event.preventDefault();
    if (!meal || !description.trim()) return;

    updateMeal.mutate(
      {
        id: meal.id,
        input: {
          category,
          description: description.trim(),
          tags,
          eatenAt: localInputToISO(eatenAt),
          items,
        },
        photo,
      },
      {
        onSuccess: onClose,
      },
    );
  }

  function toggleSuggestedTag(suggested: string) {
    if (tags.includes(suggested)) {
      setTags(tags.filter((t) => t !== suggested));
    } else {
      setTags([...tags, suggested]);
    }
  }

  return (
    <Modal open={open} onClose={onClose} title="Editar refeição">
      <form onSubmit={handleSubmit} className="space-y-4">
        <Select
          id="meal-edit-category"
          label="Categoria"
          value={category}
          onChange={(event) => setCategory(event.target.value as MealCategory)}
        >
          {MEAL_CATEGORIES.map((value) => (
            <option key={value} value={value}>
              {MEAL_CATEGORY_LABELS[value]}
            </option>
          ))}
        </Select>

        <Field
          id="meal-edit-eaten-at"
          label="Data e hora da refeição"
          type="datetime-local"
          value={eatenAt}
          onChange={(event) => setEatenAt(event.target.value)}
          required
        />

        <div>
          <label
            htmlFor="meal-edit-description"
            className="mb-2 block text-sm font-medium text-slate-700 dark:text-slate-300"
          >
            Descrição
          </label>
          <textarea
            id="meal-edit-description"
            value={description}
            onChange={(event) => setDescription(event.target.value)}
            rows={3}
            placeholder="O que você comeu?"
            className="w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm text-slate-700 outline-none focus:border-indigo-400 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100 dark:placeholder:text-slate-500 dark:focus:border-indigo-500"
            required
          />
        </div>

        <MealItemsSection items={items} onChange={setItems} />

        <div>
          <label className="mb-2 block text-sm font-medium text-slate-700 dark:text-slate-300">
            Tags e Perfil Nutricional
          </label>
          <TagInput
            value={tags}
            onChange={setTags}
            placeholder="Digite uma tag e pressione Enter"
          />
          <div className="mt-2 flex flex-wrap gap-1.5">
            {SUGGESTED_MEAL_TAGS.map((suggested) => {
              const isSelected = tags.includes(suggested);
              return (
                <button
                  key={suggested}
                  type="button"
                  onClick={() => toggleSuggestedTag(suggested)}
                  className={`rounded-full px-2.5 py-0.5 text-xs font-medium transition-colors ${
                    isSelected
                      ? 'bg-indigo-600 text-white dark:bg-indigo-500'
                      : 'bg-slate-100 text-slate-600 hover:bg-slate-200 dark:bg-slate-800 dark:text-slate-300 dark:hover:bg-slate-700'
                  }`}
                >
                  {isSelected ? `✓ ${suggested}` : `+ ${suggested}`}
                </button>
              );
            })}
          </div>
        </div>

        <div>
          <label className="mb-2 block text-sm font-medium text-slate-700 dark:text-slate-300">
            Foto (opcional)
          </label>

          {photoPreview ? (
            <div className="relative inline-block">
              <img
                src={photoPreview}
                alt="Foto da refeição"
                className="h-32 w-32 rounded-lg object-cover"
              />
              <button
                type="button"
                onClick={clearPhoto}
                className="absolute -right-2 -top-2 rounded-full bg-white p-1 text-slate-500 shadow hover:text-red-600 dark:bg-slate-800 dark:text-slate-400 dark:hover:text-red-400"
                aria-label="Remover foto"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
          ) : (
            <button
              type="button"
              onClick={() => fileInputRef.current?.click()}
              className="flex h-32 w-32 flex-col items-center justify-center gap-1 rounded-lg border border-dashed border-slate-300 text-slate-400 hover:border-indigo-400 hover:text-indigo-500 dark:border-slate-700 dark:text-slate-500 dark:hover:border-indigo-400 dark:hover:text-indigo-400"
            >
              <ImagePlus className="h-6 w-6" />
              <span className="text-xs">Substituir foto</span>
            </button>
          )}

          <input
            ref={fileInputRef}
            type="file"
            accept="image/jpeg,image/png,image/webp,image/gif"
            onChange={handlePhotoChange}
            className="hidden"
          />
        </div>

        {updateMeal.isError && (
          <p className="text-sm text-red-600">
            Erro ao atualizar: {updateMeal.error.message}
          </p>
        )}

        <div className="flex justify-end gap-2">
          <Button type="button" variant="secondary" onClick={onClose}>
            Cancelar
          </Button>
          <Button
            type="submit"
            disabled={!description.trim() || updateMeal.isPending}
          >
            {updateMeal.isPending ? 'Salvando...' : 'Salvar alterações'}
          </Button>
        </div>
      </form>
    </Modal>
  );
}
