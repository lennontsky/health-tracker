import React, { useState } from 'react';
import type { ListResponse, ListItemResponse } from '@health-tracker/shared';
import {
  Lock,
  Globe,
  Star,
  Plus,
  Trash2,
  Edit2,
  CheckSquare,
  Square,
  ChevronDown,
  ChevronUp,
  Calendar,
  Archive,
  ArchiveRestore,
} from 'lucide-react';
import { formatDate } from '../../../lib/date';
import { MarkdownRenderer } from './MarkdownRenderer';
import { getCategoryBadgeClass } from '../utils/categoryColors';
import {
  useCreateListItem,
  useUpdateListItem,
  useDeleteListItem,
  useUpdateList,
} from '../hooks/useLists';
import {
  resolveEffectOrigin,
  useCinematicEffects,
} from '../../../contexts/CinematicEffectsContext';

interface ListCardProps {
  list: ListResponse;
  onEdit: (list: ListResponse) => void;
  onDelete: (listId: string) => void;
  onToggleArchive?: (list: ListResponse) => void;
  onOpenEvent?: (eventId: string) => void;
}

export function ListCard({ list, onEdit, onDelete, onToggleArchive, onOpenEvent }: ListCardProps) {
  const [newItemText, setNewItemText] = useState('');
  const [showNotes, setShowNotes] = useState(true);

  const createListItem = useCreateListItem();
  const updateListItem = useUpdateListItem();
  const deleteListItem = useDeleteListItem();
  const updateList = useUpdateList();
  const { triggerEffect } = useCinematicEffects();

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
      }
    );
  };

  const handleToggleItem = (
    item: ListItemResponse,
    event?: React.MouseEvent<HTMLButtonElement>,
  ) => {
    const origin = resolveEffectOrigin(event);
    const willCheck = !item.checked;
    updateListItem.mutate(
      {
        listId: list.id,
        itemId: item.id,
        input: { checked: willCheck },
      },
      {
        onSuccess: () => {
          if (willCheck) {
            triggerEffect('sparkle_burst', origin);
          }
        },
      },
    );
  };

  const handleDeleteItem = (itemId: string) => {
    deleteListItem.mutate({ listId: list.id, itemId });
  };

  const items = list.items ?? [];
  const uncheckedItems = items.filter((i) => !i.checked);
  const checkedItems = items.filter((i) => i.checked);

  return (
    <div className="flex flex-col justify-between rounded-xl border border-gray-200 bg-white p-5 shadow-sm transition hover:shadow-md dark:border-gray-700 dark:bg-gray-800 text-gray-900 dark:text-gray-100">
      <div>
        {/* Header */}
        <div className="flex items-start justify-between gap-2 border-b pb-3 dark:border-gray-700">
          <div className="space-y-1.5">
            <div className="flex flex-wrap items-center gap-2">
              <h3 className="font-semibold text-base text-gray-900 dark:text-gray-100">
                {list.title}
              </h3>
              {list.category && (
                <span
                  data-testid="category-badge"
                  className={`inline-flex items-center rounded-full border px-2 py-0.5 text-xs font-medium ${getCategoryBadgeClass(
                    list.category
                  )}`}
                >
                  {list.category}
                </span>
              )}
              {list.isFeatured && (
                <span className="inline-flex items-center gap-1 rounded-full bg-amber-50 px-2 py-0.5 text-xs font-medium text-amber-700 dark:bg-amber-950 dark:text-amber-300">
                  <Star className="h-3 w-3 fill-amber-400 text-amber-400" />
                  Destaque
                </span>
              )}
              {list.isArchived && (
                <span
                  data-testid="archived-badge"
                  className="inline-flex items-center gap-1 rounded-full bg-gray-100 px-2 py-0.5 text-xs font-medium text-gray-600 dark:bg-gray-700 dark:text-gray-300"
                >
                  <Archive className="h-3 w-3" />
                  Arquivada
                </span>
              )}
            </div>

            <div className="flex flex-wrap items-center gap-2 text-xs">
              {list.visibility === 'personal' ? (
                <span className="inline-flex items-center gap-1 text-gray-500 dark:text-gray-400">
                  <Lock className="h-3 w-3" /> Pessoal
                </span>
              ) : (
                <span className="inline-flex items-center gap-1 text-blue-600 dark:text-blue-400">
                  <Globe className="h-3 w-3" /> Pública
                </span>
              )}

              {list.event && (
                <button
                  type="button"
                  data-testid="linked-event-badge"
                  onClick={(e) => {
                    e.stopPropagation();
                    const targetId = list.eventId || list.event?.id;
                    if (targetId && onOpenEvent) {
                      onOpenEvent(targetId);
                    }
                  }}
                  className="inline-flex items-center gap-1 rounded-md bg-indigo-50 px-2 py-0.5 text-xs font-medium text-indigo-700 hover:bg-indigo-100 hover:text-indigo-800 dark:bg-indigo-950/60 dark:text-indigo-300 dark:hover:bg-indigo-900/60 border border-indigo-200/60 dark:border-indigo-800/60 cursor-pointer transition focus:outline-none focus:ring-1 focus:ring-indigo-500 text-left"
                  title={`Ver detalhes do evento: ${list.event.title}`}
                  aria-label={`Ver detalhes do evento: ${list.event.title}`}
                >
                  <Calendar className="h-3 w-3 flex-shrink-0" />
                  <span className="max-w-[150px] truncate">{list.event.title}</span>
                  <span className="text-indigo-400 dark:text-indigo-500">·</span>
                  <span>{formatDate(list.event.startTime)}</span>
                </button>
              )}
            </div>
          </div>

          <div className="flex items-center gap-1">
            <button
              type="button"
              onClick={() => {
                if (onToggleArchive) {
                  onToggleArchive(list);
                } else {
                  updateList.mutate({ id: list.id, input: { isArchived: !list.isArchived } });
                }
              }}
              className="rounded p-1.5 text-gray-400 hover:bg-gray-100 hover:text-gray-600 dark:hover:bg-gray-700 dark:hover:text-gray-200"
              title={list.isArchived ? 'Desarquivar Lista' : 'Arquivar Lista'}
              aria-label={list.isArchived ? 'Desarquivar Lista' : 'Arquivar Lista'}
            >
              {list.isArchived ? (
                <ArchiveRestore className="h-4 w-4" />
              ) : (
                <Archive className="h-4 w-4" />
              )}
            </button>
            <button
              type="button"
              onClick={() => onEdit(list)}
              className="rounded p-1.5 text-gray-400 hover:bg-gray-100 hover:text-gray-600 dark:hover:bg-gray-700 dark:hover:text-gray-200"
              title="Editar Lista"
            >
              <Edit2 className="h-4 w-4" />
            </button>
            <button
              type="button"
              onClick={() => onDelete(list.id)}
              className="rounded p-1.5 text-gray-400 hover:bg-red-50 hover:text-red-600 dark:hover:bg-red-950 dark:hover:text-red-400"
              title="Excluir Lista"
            >
              <Trash2 className="h-4 w-4" />
            </button>
          </div>
        </div>

        {/* Markdown Notes Section */}
        {list.notes && (
          <div className="mt-3 rounded-lg bg-gray-50 p-3 dark:bg-gray-900/50 border border-gray-100 dark:border-gray-800">
            <div className="flex items-center justify-between">
              <span className="text-xs font-medium uppercase tracking-wider text-gray-400">
                Anotações
              </span>
              <button
                type="button"
                onClick={() => setShowNotes(!showNotes)}
                className="text-gray-400 hover:text-gray-600 dark:hover:text-gray-200"
              >
                {showNotes ? <ChevronUp className="h-3.5 w-3.5" /> : <ChevronDown className="h-3.5 w-3.5" />}
              </button>
            </div>
            {showNotes && (
              <div className="mt-2">
                <MarkdownRenderer content={list.notes} />
              </div>
            )}
          </div>
        )}

        {/* Checklist Section */}
        <div className="mt-4 space-y-2">
          <div className="flex items-center justify-between text-xs font-medium text-gray-500 dark:text-gray-400">
            <span>Checklist</span>
            <span>
              {checkedItems.length}/{items.length} concluídos
            </span>
          </div>

          <div className="space-y-1.5 max-h-60 overflow-y-auto pr-1">
            {/* Unchecked Items */}
            {uncheckedItems.map((item) => (
              <div
                key={item.id}
                className="group flex items-center justify-between rounded-lg p-1.5 hover:bg-gray-50 dark:hover:bg-gray-700/50"
              >
                <button
                  type="button"
                  onClick={(e) => handleToggleItem(item, e)}
                  className="flex items-center gap-2 text-left text-sm text-gray-800 dark:text-gray-200"
                >
                  <Square className="h-4 w-4 text-gray-400 hover:text-emerald-600 flex-shrink-0" />
                  <span>{item.body}</span>
                </button>
                <button
                  type="button"
                  onClick={() => handleDeleteItem(item.id)}
                  className="opacity-0 group-hover:opacity-100 p-1 text-gray-400 hover:text-red-500 transition"
                  title="Remover Item"
                >
                  <Trash2 className="h-3.5 w-3.5" />
                </button>
              </div>
            ))}

            {/* Checked Items (Moved to bottom & struck-through) */}
            {checkedItems.map((item) => (
              <div
                key={item.id}
                className="group flex items-center justify-between rounded-lg p-1.5 opacity-60 hover:opacity-100 hover:bg-gray-50 dark:hover:bg-gray-700/50"
              >
                <button
                  type="button"
                  onClick={() => handleToggleItem(item)}
                  className="flex items-center gap-2 text-left text-sm text-gray-500 line-through dark:text-gray-400"
                >
                  <CheckSquare className="h-4 w-4 text-emerald-600 flex-shrink-0" />
                  <span>{item.body}</span>
                </button>
                <button
                  type="button"
                  onClick={() => handleDeleteItem(item.id)}
                  className="opacity-0 group-hover:opacity-100 p-1 text-gray-400 hover:text-red-500 transition"
                  title="Remover Item"
                >
                  <Trash2 className="h-3.5 w-3.5" />
                </button>
              </div>
            ))}

            {items.length === 0 && (
              <p className="text-xs italic text-gray-400 py-1 text-center">
                Nenhum item na lista ainda.
              </p>
            )}
          </div>
        </div>
      </div>

      {/* Add New Item Form */}
      {!list.isArchived && (
      <form onSubmit={handleAddItem} className="mt-4 flex gap-2 pt-3 border-t dark:border-gray-700">
        <input
          type="text"
          value={newItemText}
          onChange={(e) => setNewItemText(e.target.value)}
          placeholder="Adicionar item..."
          className="flex-1 rounded-lg border border-gray-300 bg-white px-3 py-1.5 text-xs focus:border-emerald-500 focus:outline-none focus:ring-1 focus:ring-emerald-500 dark:border-gray-600 dark:bg-gray-700"
        />
        <button
          type="submit"
          disabled={!newItemText.trim() || createListItem.isPending}
          className="rounded-lg bg-emerald-600 px-3 py-1.5 text-xs font-medium text-white hover:bg-emerald-700 disabled:opacity-50 flex items-center gap-1"
        >
          <Plus className="h-3.5 w-3.5" />
          Add
        </button>
      </form>
      )}
    </div>
  );
}
