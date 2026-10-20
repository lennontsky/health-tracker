import { useState } from 'react';
import { useCreateTag, useTags } from '../../hooks/use-calendar';
import type { Tag } from '@health-tracker/shared';
import { Plus, Tag as TagIcon } from 'lucide-react';
import { formatSentenceCase } from '../../lib/string';

type TagSelectorProps = {
  selectedTagId: string | null | undefined;
  onSelectTag: (tagId: string | null) => void;
};

const PRESET_COLORS = [
  '#ef4444', // Red
  '#f97316', // Orange
  '#f59e0b', // Amber
  '#10b981', // Emerald / Green
  '#06b6d4', // Cyan
  '#3b82f6', // Blue
  '#6366f1', // Indigo
  '#8b5cf6', // Purple
  '#ec4899', // Pink
  '#64748b', // Slate
];

const PRESET_EMOJIS = ['💊', '🩺', '🏃', '🍽️', '💤', '💼', '✈️'];

export function TagSelector({ selectedTagId, onSelectTag }: TagSelectorProps) {
  const { data: tags = [], isLoading } = useTags();
  const createTagMutation = useCreateTag();

  const [isCreating, setIsCreating] = useState(false);
  const [newTagName, setNewTagName] = useState('');
  const [newTagEmoji, setNewTagEmoji] = useState('');
  const [newTagColor, setNewTagColor] = useState(PRESET_COLORS[3]);
  const [createError, setCreateError] = useState<string | null>(null);

  const trimmedNewTagName = newTagName.trim();
  const isDuplicateTag = Boolean(
    trimmedNewTagName &&
      tags.some(
        (tag: Tag) => tag.name.trim().toLowerCase() === trimmedNewTagName.toLowerCase()
      )
  );

  const handleCreateTag = async (e?: React.FormEvent) => {
    if (e) e.preventDefault();
    if (!trimmedNewTagName || isDuplicateTag) return;
    setCreateError(null);

    try {
      const created = (await createTagMutation.mutateAsync({
        name: trimmedNewTagName,
        color: newTagColor,
        emoji: newTagEmoji.trim() || null,
        isSystem: false,
      })) as Tag;
      onSelectTag(created.id);
      setNewTagName('');
      setNewTagEmoji('');
      setCreateError(null);
      setIsCreating(false);
    } catch (err: any) {
      console.error('Falha ao criar tag', err);
      setCreateError(err?.message || 'Falha ao criar tag');
    }
  };

  if (isLoading) {
    return <div className="text-xs text-slate-400">Carregando tags...</div>;
  }

  return (
    <div className="space-y-2">
      <div className="flex items-center justify-between">
        <label className="text-xs font-semibold text-slate-600 dark:text-slate-300">
          Categoria / Tag
        </label>
        <button
          type="button"
          onClick={() => {
            setIsCreating(!isCreating);
            setCreateError(null);
          }}
          className="flex items-center gap-1 text-xs font-medium text-indigo-600 hover:text-indigo-700 dark:text-indigo-400"
        >
          <Plus className="h-3 w-3" />
          {isCreating ? 'Cancelar' : 'Nova Tag'}
        </button>
      </div>

      <div className="flex flex-wrap gap-1.5">
        <button
          type="button"
          onClick={() => onSelectTag(null)}
          className={`flex items-center gap-1.5 rounded-full px-2.5 py-1 text-xs font-medium transition-all ${
            !selectedTagId
              ? 'bg-slate-800 text-white dark:bg-slate-200 dark:text-slate-900 shadow-sm'
              : 'bg-slate-100 text-slate-600 hover:bg-slate-200 dark:bg-slate-800 dark:text-slate-300'
          }`}
        >
          Sem tag
        </button>

        {tags.map((tag: Tag) => {
          const isSelected = selectedTagId === tag.id;
          return (
            <button
              key={tag.id}
              type="button"
              onClick={() => onSelectTag(tag.id)}
              className={`flex items-center gap-1.5 rounded-full px-2.5 py-1 text-xs font-medium transition-all border ${
                isSelected
                  ? 'border-indigo-600 ring-2 ring-indigo-500/20 shadow-sm font-semibold'
                  : 'border-slate-200 hover:border-slate-300 dark:border-slate-700'
              }`}
              style={{
                backgroundColor: isSelected ? `${tag.color}20` : undefined,
                color: isSelected ? tag.color : undefined,
              }}
            >
              {tag.emoji ? (
                <span className="text-sm shrink-0 leading-none" data-testid="tag-emoji">{tag.emoji}</span>
              ) : (
                <span
                  className="h-2 w-2 rounded-full shrink-0"
                  style={{ backgroundColor: tag.color }}
                />
              )}
              <span>{formatSentenceCase(tag.name)}</span>
            </button>
          );
        })}
      </div>

      {isCreating && (
        <div className="mt-2 rounded-lg border border-slate-200 bg-slate-50 p-2.5 dark:border-slate-800 dark:bg-slate-800/40 space-y-2">
          <div className="flex items-center gap-2">
            <TagIcon className="h-4 w-4 text-slate-400" />
            <input
              type="text"
              placeholder="Nome da nova tag..."
              value={newTagName}
              onChange={(e) => {
                setNewTagName(e.target.value);
                if (createError) setCreateError(null);
              }}
              onKeyDown={(e) => {
                if (e.key === 'Enter') {
                  e.preventDefault();
                  e.stopPropagation();
                  handleCreateTag();
                }
              }}
              className="flex-1 rounded-md border border-slate-300 bg-white px-2 py-1 text-xs text-slate-900 focus:border-indigo-500 focus:outline-none dark:border-slate-700 dark:bg-slate-900 dark:text-slate-100"
              autoFocus
            />
          </div>

          {isDuplicateTag && (
            <div className="text-[11px] font-medium text-amber-600 dark:text-amber-400">
              Esta tag já existe
            </div>
          )}

          {/* Seletor de Emoji / Ícone para a nova tag */}
          <div className="space-y-1">
            <label className="text-[11px] font-semibold text-slate-500 dark:text-slate-400">
              Ícone ou Emoji da Categoria (opcional)
            </label>
            <div className="flex flex-wrap items-center gap-1.5">
              {PRESET_EMOJIS.map((preset) => (
                <button
                  key={preset}
                  type="button"
                  onClick={() => setNewTagEmoji(newTagEmoji === preset ? '' : preset)}
                  className={`flex h-7 w-7 items-center justify-center rounded-md text-sm transition-all ${
                    newTagEmoji === preset
                      ? 'bg-indigo-600 text-white ring-2 ring-indigo-500/50'
                      : 'bg-white hover:bg-slate-100 dark:bg-slate-900 dark:hover:bg-slate-800 text-slate-700 dark:text-slate-300 border border-slate-200 dark:border-slate-700'
                  }`}
                  data-testid={`new-tag-emoji-${preset}`}
                  title={`Selecionar ${preset}`}
                >
                  {preset}
                </button>
              ))}
              <input
                type="text"
                placeholder="Outro..."
                value={newTagEmoji}
                maxLength={8}
                onChange={(e) => setNewTagEmoji(e.target.value)}
                className="h-7 w-20 rounded-md border border-slate-300 bg-white px-2 text-center text-xs text-slate-900 focus:border-indigo-500 focus:outline-none dark:border-slate-700 dark:bg-slate-900 dark:text-slate-100"
                data-testid="new-tag-custom-emoji"
              />
            </div>
          </div>

          {createError && !isDuplicateTag && (
            <div className="text-[11px] text-red-600 dark:text-red-400">
              {createError}
            </div>
          )}

          <div className="flex items-center justify-between">
            <div className="flex items-center gap-1">
              {PRESET_COLORS.map((color) => (
                <button
                  key={color}
                  type="button"
                  onClick={() => setNewTagColor(color)}
                  className={`h-5 w-5 rounded-full transition-transform ${
                    newTagColor === color ? 'scale-125 ring-2 ring-indigo-500 ring-offset-1' : 'hover:scale-110'
                  }`}
                  style={{ backgroundColor: color }}
                  aria-label={`Cor ${color}`}
                />
              ))}
            </div>

            <button
              type="button"
              onClick={(e) => {
                e.preventDefault();
                e.stopPropagation();
                handleCreateTag();
              }}
              disabled={createTagMutation.isPending || !trimmedNewTagName || isDuplicateTag}
              className="rounded-md bg-indigo-600 px-3 py-1 text-xs font-medium text-white hover:bg-indigo-700 disabled:opacity-50"
            >
              {createTagMutation.isPending ? 'Salvando...' : 'Criar'}
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
