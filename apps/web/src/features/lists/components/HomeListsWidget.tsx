import React, { useState } from 'react';
import { useLists, useUpdateListItem, useCreateListItem } from '../hooks/useLists';
import { ListCheck, Square, CheckSquare, ArrowRight, Plus, Star } from 'lucide-react';
import { Link } from 'react-router-dom';

export function HomeListsWidget() {
  const { data: lists, isLoading } = useLists();
  const updateListItem = useUpdateListItem();
  const createListItem = useCreateListItem();
  const [newItemText, setNewItemText] = useState('');

  if (isLoading) {
    return (
      <div className="rounded-xl border border-gray-200 bg-white p-5 shadow-sm dark:border-gray-700 dark:bg-gray-800 animate-pulse">
        <div className="h-5 w-32 bg-gray-200 rounded dark:bg-gray-700 mb-4" />
        <div className="space-y-2">
          <div className="h-4 w-full bg-gray-100 rounded dark:bg-gray-700/50" />
          <div className="h-4 w-3/4 bg-gray-100 rounded dark:bg-gray-700/50" />
        </div>
      </div>
    );
  }

  if (!lists || lists.length === 0) {
    return (
      <div className="rounded-xl border border-gray-200 bg-white p-5 shadow-sm dark:border-gray-700 dark:bg-gray-800 text-gray-900 dark:text-gray-100">
        <div className="flex items-center justify-between pb-3 border-b dark:border-gray-700">
          <div className="flex items-center gap-2 font-semibold text-base">
            <ListCheck className="h-5 w-5 text-emerald-600" />
            <span>Listas Personalizadas</span>
          </div>
          <Link
            to="/listas"
            className="flex items-center gap-1 text-xs text-emerald-600 hover:text-emerald-700 font-medium"
          >
            Criar Lista <ArrowRight className="h-3.5 w-3.5" />
          </Link>
        </div>
        <p className="mt-3 text-xs text-gray-500 dark:text-gray-400">
          Nenhuma lista criada ainda. Crie listas de tarefas, compras ou bagagens.
        </p>
      </div>
    );
  }

  const featuredList = lists.find((l) => l.isFeatured) ?? lists[0];
  const items = featuredList.items ?? [];
  const uncheckedItems = items.filter((i) => !i.checked);
  const checkedItems = items.filter((i) => i.checked);

  const handleAddItem = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newItemText.trim()) return;

    createListItem.mutate(
      {
        listId: featuredList.id,
        input: { body: newItemText.trim() },
      },
      {
        onSuccess: () => setNewItemText(''),
      }
    );
  };

  return (
    <div className="rounded-xl border border-gray-200 bg-white p-5 shadow-sm dark:border-gray-700 dark:bg-gray-800 text-gray-900 dark:text-gray-100">
      <div className="flex items-center justify-between pb-3 border-b dark:border-gray-700">
        <div className="flex items-center gap-2">
          <ListCheck className="h-5 w-5 text-emerald-600" />
          <h3 className="font-semibold text-base">{featuredList.title}</h3>
          {featuredList.isFeatured && (
            <span title="Lista em Destaque">
              <Star className="h-4 w-4 fill-amber-400 text-amber-400" />
            </span>
          )}

        </div>
        <Link
          to="/listas"
          className="flex items-center gap-1 text-xs text-emerald-600 hover:text-emerald-700 font-medium"
        >
          Ver todas ({lists.length}) <ArrowRight className="h-3.5 w-3.5" />
        </Link>
      </div>

      <div className="mt-3 space-y-1.5 max-h-48 overflow-y-auto pr-1">
        {uncheckedItems.map((item) => (
          <button
            key={item.id}
            type="button"
            onClick={() =>
              updateListItem.mutate({
                listId: featuredList.id,
                itemId: item.id,
                input: { checked: true },
              })
            }
            className="w-full flex items-center gap-2 rounded-lg p-1.5 text-left text-sm text-gray-800 hover:bg-gray-50 dark:text-gray-200 dark:hover:bg-gray-700/50"
          >
            <Square className="h-4 w-4 text-gray-400 hover:text-emerald-600 flex-shrink-0" />
            <span>{item.body}</span>
          </button>
        ))}

        {checkedItems.map((item) => (
          <button
            key={item.id}
            type="button"
            onClick={() =>
              updateListItem.mutate({
                listId: featuredList.id,
                itemId: item.id,
                input: { checked: false },
              })
            }
            className="w-full flex items-center gap-2 rounded-lg p-1.5 text-left text-sm text-gray-500 line-through opacity-60 hover:opacity-100 hover:bg-gray-50 dark:text-gray-400 dark:hover:bg-gray-700/50"
          >
            <CheckSquare className="h-4 w-4 text-emerald-600 flex-shrink-0" />
            <span>{item.body}</span>
          </button>
        ))}

        {items.length === 0 && (
          <p className="text-xs italic text-gray-400 py-1">Nenhum item pendente.</p>
        )}
      </div>

      <form onSubmit={handleAddItem} className="mt-3 flex gap-2 pt-2 border-t dark:border-gray-700">
        <input
          type="text"
          value={newItemText}
          onChange={(e) => setNewItemText(e.target.value)}
          placeholder="Novo item rápido..."
          className="flex-1 rounded-lg border border-gray-300 bg-white px-3 py-1 text-xs focus:border-emerald-500 focus:outline-none focus:ring-1 focus:ring-emerald-500 dark:border-gray-600 dark:bg-gray-700"
        />
        <button
          type="submit"
          disabled={!newItemText.trim() || createListItem.isPending}
          className="rounded-lg bg-emerald-600 px-2.5 py-1 text-xs font-medium text-white hover:bg-emerald-700 disabled:opacity-50 flex items-center gap-1"
        >
          <Plus className="h-3.5 w-3.5" />
          Add
        </button>
      </form>
    </div>
  );
}
