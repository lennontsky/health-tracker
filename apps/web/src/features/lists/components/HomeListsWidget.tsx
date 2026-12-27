import React, { useState } from 'react';
import type { ListResponse } from '@health-tracker/shared';
import {
  useLists,
  useUpdateListItem,
  useCreateListItem,
  useUpdateList,
} from '../hooks/useLists';
import { ListCheck, Square, CheckSquare, ArrowRight, Plus, Star } from 'lucide-react';
import { Link } from 'react-router-dom';
import { WidgetCard, Badge, EmptyState } from '../../../components/ui';
import {
  resolveEffectOrigin,
  useCinematicEffects,
} from '../../../contexts/CinematicEffectsContext';

interface HomeFeaturedListCardProps {
  list: ListResponse;
  totalListsCount: number;
}

function HomeFeaturedListCard({ list, totalListsCount }: HomeFeaturedListCardProps) {
  const updateListItem = useUpdateListItem();
  const createListItem = useCreateListItem();
  const updateList = useUpdateList();
  const { triggerEffect } = useCinematicEffects();
  const [newItemText, setNewItemText] = useState('');

  const items = list.items ?? [];
  const uncheckedItems = items.filter((i) => !i.checked);
  const checkedItems = items.filter((i) => i.checked);

  const handleAddItem = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newItemText.trim()) return;

    createListItem.mutate(
      {
        listId: list.id,
        input: { body: newItemText.trim() },
      },
      {
        onSuccess: () => setNewItemText(''),
      },
    );
  };

  const handleToggleFeatured = () => {
    updateList.mutate({
      id: list.id,
      input: { isFeatured: !list.isFeatured },
    });
  };

  return (
    <WidgetCard
      data-testid={`home-list-card-${list.id}`}
      title={
        <span className="flex flex-wrap items-center gap-2">
          <span className="truncate">{list.title}</span>
          {list.category && (
            <Badge variant="neutral" size="sm">
              {list.category}
            </Badge>
          )}
        </span>
      }
      subtitle={`${uncheckedItems.length} pendente(s) · ${checkedItems.length} concluído(s)`}
      icon={<ListCheck className="h-5 w-5" />}
      iconClassName="bg-emerald-50 text-emerald-600 dark:bg-emerald-950/60 dark:text-emerald-400"
      headerAction={
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={handleToggleFeatured}
            disabled={updateList.isPending}
            title={list.isFeatured ? 'Desafixar da Home' : 'Fixar na Home'}
            aria-label={
              list.isFeatured
                ? `Desafixar ${list.title} da Home`
                : `Fixar ${list.title} na Home`
            }
            className="rounded-lg p-1.5 text-slate-400 transition hover:bg-slate-100 hover:text-amber-500 dark:hover:bg-slate-800"
          >
            <Star
              className={`h-4 w-4 ${
                list.isFeatured
                  ? 'fill-amber-400 text-amber-400'
                  : 'text-slate-400 dark:text-slate-500'
              }`}
            />
          </button>
          <Link
            to="/listas"
            className="flex items-center gap-1 text-xs font-medium text-emerald-600 hover:text-emerald-700 dark:text-emerald-400 dark:hover:text-emerald-300"
          >
            Ver todas ({totalListsCount}) <ArrowRight className="h-3.5 w-3.5" />
          </Link>
        </div>
      }
    >
      <div className="space-y-1.5 max-h-48 overflow-y-auto pr-1">
        {uncheckedItems.map((item) => (
          <button
            key={item.id}
            type="button"
            onClick={(e) => {
              const origin = resolveEffectOrigin(e);
              updateListItem.mutate(
                {
                  listId: list.id,
                  itemId: item.id,
                  input: { checked: true },
                },
                {
                  onSuccess: () => triggerEffect('sparkle_burst', origin),
                },
              );
            }}
            className="w-full flex items-center gap-2 rounded-lg p-1.5 text-left text-sm text-slate-700 transition hover:bg-slate-50 dark:text-slate-200 dark:hover:bg-slate-800/60"
          >
            <Square className="h-4 w-4 text-slate-400 hover:text-emerald-600 flex-shrink-0" />
            <span>{item.body}</span>
          </button>
        ))}

        {checkedItems.map((item) => (
          <button
            key={item.id}
            type="button"
            onClick={() =>
              updateListItem.mutate({
                listId: list.id,
                itemId: item.id,
                input: { checked: false },
              })
            }
            className="w-full flex items-center gap-2 rounded-lg p-1.5 text-left text-sm text-slate-500 line-through opacity-60 transition hover:opacity-100 hover:bg-slate-50 dark:text-slate-400 dark:hover:bg-slate-800/60"
          >
            <CheckSquare className="h-4 w-4 text-emerald-600 flex-shrink-0" />
            <span>{item.body}</span>
          </button>
        ))}

        {items.length === 0 && (
          <p className="py-1 text-xs italic text-slate-400 dark:text-slate-500">
            Nenhum item pendente.
          </p>
        )}
      </div>

      <form
        onSubmit={handleAddItem}
        className="mt-3 flex gap-2 border-t border-slate-100 pt-2.5 dark:border-slate-800"
      >
        <input
          type="text"
          value={newItemText}
          onChange={(e) => setNewItemText(e.target.value)}
          placeholder={`Novo item em ${list.title}...`}
          aria-label={`Novo item rápido em ${list.title}`}
          className="flex-1 rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs text-slate-700 placeholder:text-slate-400 focus:border-emerald-500 focus:outline-none focus:ring-1 focus:ring-emerald-500 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100 dark:placeholder:text-slate-500"
        />
        <button
          type="submit"
          disabled={!newItemText.trim() || createListItem.isPending}
          className="flex items-center gap-1 rounded-lg bg-emerald-600 px-2.5 py-1.5 text-xs font-medium text-white transition hover:bg-emerald-700 disabled:opacity-50"
        >
          <Plus className="h-3.5 w-3.5" />
          Add
        </button>
      </form>
    </WidgetCard>
  );
}

export function HomeListsWidget() {
  const { data: lists, isLoading } = useLists();

  if (isLoading) {
    return (
      <div className="rounded-2xl border border-slate-200/80 bg-white p-5 shadow-xs dark:border-slate-800 dark:bg-slate-900 animate-pulse">
        <div className="mb-4 h-5 w-32 rounded bg-slate-200 dark:bg-slate-800" />
        <div className="space-y-2">
          <div className="h-4 w-full rounded bg-slate-100 dark:bg-slate-800/60" />
          <div className="h-4 w-3/4 rounded bg-slate-100 dark:bg-slate-800/60" />
        </div>
      </div>
    );
  }

  if (!lists || lists.length === 0) {
    return (
      <WidgetCard
        title="Listas Personalizadas"
        icon={<ListCheck className="h-5 w-5" />}
        iconClassName="bg-emerald-50 text-emerald-600 dark:bg-emerald-950/60 dark:text-emerald-400"
        headerAction={
          <Link
            to="/listas"
            className="flex items-center gap-1 text-xs font-medium text-emerald-600 hover:text-emerald-700 dark:text-emerald-400 dark:hover:text-emerald-300"
          >
            Criar Lista <ArrowRight className="h-3.5 w-3.5" />
          </Link>
        }
      >
        <EmptyState
          title="Nenhuma lista criada ainda"
          description="Crie listas de tarefas, compras ou bagagens e fixe-as na tela inicial."
        />
      </WidgetCard>
    );
  }

  const featuredLists = lists.filter((l) => l.isFeatured);
  const displayedLists = featuredLists.length > 0 ? featuredLists : [lists[0]];

  return (
    <div className="space-y-4" data-testid="home-lists-stack">
      {displayedLists.map((list) => (
        <HomeFeaturedListCard
          key={list.id}
          list={list}
          totalListsCount={lists.length}
        />
      ))}
    </div>
  );
}
