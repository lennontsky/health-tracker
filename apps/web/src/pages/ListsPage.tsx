import { useState, useMemo } from 'react';

import type { CreateListInput, ListResponse, CalendarFeedItem } from '@health-tracker/shared';
import { Plus, ListCheck, Search, Archive } from 'lucide-react';
import { ListCard } from '../features/lists/components/ListCard';
import { ListFormModal } from '../features/lists/components/ListFormModal';
import {
  useLists,
  useCreateList,
  useUpdateList,
  useDeleteList,
} from '../features/lists/hooks/useLists';
import { useEvent } from '../hooks/use-calendar';
import { EventDetailPopover } from '../components/calendar/EventDetailPopover';
import { EventFormModal } from '../components/calendar/EventFormModal';
import { calendarEventToFeedItem } from '../features/calendar/utils/event-adapter';

export function ListsPage() {
  const [activeTab, setActiveTab] = useState<'active' | 'archived'>('active');
  const { data: lists, isLoading } = useLists({ archived: activeTab === 'archived' });
  const createList = useCreateList();
  const updateList = useUpdateList();
  const deleteList = useDeleteList();

  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingList, setEditingList] = useState<ListResponse | null>(null);
  const [searchTerm, setSearchTerm] = useState('');
  const [selectedCategory, setSelectedCategory] = useState<string>('all');
  const [deletingId, setDeletingId] = useState<string | null>(null);

  // Estados para visualização e edição do evento vinculado
  const [selectedEventId, setSelectedEventId] = useState<string | null>(null);
  const [editingEventItem, setEditingEventItem] = useState<CalendarFeedItem | null>(null);
  const [isEventFormOpen, setIsEventFormOpen] = useState(false);

  const { data: eventData } = useEvent(selectedEventId);

  const activeListWithEvent = (lists ?? []).find(
    (l) => (l.eventId || l.event?.id) === selectedEventId
  );

  const selectedEventFeedItem = useMemo<CalendarFeedItem | null>(() => {
    if (eventData) {
      return calendarEventToFeedItem(eventData);
    }
    if (activeListWithEvent?.event) {
      return {
        id: activeListWithEvent.event.id,
        type: 'event',
        title: activeListWithEvent.event.title,
        startTime: activeListWithEvent.event.startTime,
        endTime: activeListWithEvent.event.endTime,
        isAllDay: Boolean(activeListWithEvent.event.isAllDay),
      };
    }
    return null;
  }, [eventData, activeListWithEvent]);

  const handleOpenCreateModal = () => {
    setEditingList(null);
    setIsModalOpen(true);
  };

  const handleOpenEditModal = (list: ListResponse) => {
    setEditingList(list);
    setIsModalOpen(true);
  };

  const handleSubmitForm = (data: CreateListInput) => {
    if (editingList) {
      updateList.mutate(
        { id: editingList.id, input: data },
        {
          onSuccess: () => setIsModalOpen(false),
        }
      );
    } else {
      createList.mutate(data, {
        onSuccess: () => setIsModalOpen(false),
      });
    }
  };

  const handleConfirmDelete = () => {
    if (!deletingId) return;
    deleteList.mutate(deletingId, {
      onSuccess: () => setDeletingId(null),
    });
  };

  const handleEditEventFromDetail = (item: CalendarFeedItem) => {
    setSelectedEventId(null);
    setEditingEventItem(item);
    setIsEventFormOpen(true);
  };

  const availableCategories = useMemo(() => {
    const categoriesSet = new Set<string>();
    let hasUncategorized = false;

    for (const list of lists ?? []) {
      if (list.category && list.category.trim()) {
        categoriesSet.add(list.category.trim());
      } else {
        hasUncategorized = true;
      }
    }

    return {
      categories: Array.from(categoriesSet).sort((a, b) => a.localeCompare(b)),
      hasUncategorized,
    };
  }, [lists]);

  const filteredLists = useMemo(() => {
    return (lists ?? []).filter((l) => {
      const matchesSearch =
        l.title.toLowerCase().includes(searchTerm.toLowerCase()) ||
        l.notes.toLowerCase().includes(searchTerm.toLowerCase());
      if (!matchesSearch) return false;

      if (selectedCategory === 'all') return true;
      if (selectedCategory === 'uncategorized') return !l.category || !l.category.trim();
      return l.category?.trim().toLowerCase() === selectedCategory.toLowerCase();
    });
  }, [lists, searchTerm, selectedCategory]);

  return (
    <div className="space-y-6 pb-12">
      {/* Header */}
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="flex items-center gap-2 text-2xl font-bold text-gray-900 dark:text-gray-100">
            <ListCheck className="h-7 w-7 text-emerald-600" />
            Listas Personalizadas
          </h1>
          <p className="text-sm text-gray-500 dark:text-gray-400">
            Gerencie suas listas de tarefas, compras, bagagens e notas rápidas.
          </p>
        </div>

        <button
          type="button"
          onClick={handleOpenCreateModal}
          className="flex items-center justify-center gap-2 rounded-xl bg-emerald-600 px-4 py-2.5 text-sm font-semibold text-white shadow hover:bg-emerald-700 transition"
        >
          <Plus className="h-4 w-4" />
          Nova Lista
        </button>
      </div>

      {/* Tabs: Ativas / Arquivadas */}
      <div className="flex border-b border-gray-200 dark:border-gray-700">
        <button
          type="button"
          onClick={() => {
            setActiveTab('active');
            setSelectedCategory('all');
          }}
          className={`flex items-center gap-2 border-b-2 px-4 py-2.5 text-sm font-medium transition ${
            activeTab === 'active'
              ? 'border-emerald-600 text-emerald-600 dark:border-emerald-400 dark:text-emerald-400'
              : 'border-transparent text-gray-500 hover:border-gray-300 hover:text-gray-700 dark:text-gray-400 dark:hover:text-gray-200'
          }`}
        >
          <ListCheck className="h-4 w-4" />
          Ativas
        </button>
        <button
          type="button"
          onClick={() => {
            setActiveTab('archived');
            setSelectedCategory('all');
          }}
          className={`flex items-center gap-2 border-b-2 px-4 py-2.5 text-sm font-medium transition ${
            activeTab === 'archived'
              ? 'border-emerald-600 text-emerald-600 dark:border-emerald-400 dark:text-emerald-400'
              : 'border-transparent text-gray-500 hover:border-gray-300 hover:text-gray-700 dark:text-gray-400 dark:hover:text-gray-200'
          }`}
        >
          <Archive className="h-4 w-4" />
          Arquivadas
        </button>
      </div>

      {/* Filter / Search Bar & Category Chips */}
      <div className="space-y-3">
        <div className="relative">
          <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-gray-400" />
          <input
            type="text"
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            placeholder="Buscar listas por título ou anotações..."
            className="w-full rounded-xl border border-gray-200 bg-white pl-9 pr-4 py-2 text-sm focus:border-emerald-500 focus:outline-none focus:ring-1 focus:ring-emerald-500 dark:border-gray-700 dark:bg-gray-800 dark:text-gray-100"
          />
        </div>

        {/* Category Filter Chips */}
        {(availableCategories.categories.length > 0 || availableCategories.hasUncategorized) && (
          <div className="flex flex-wrap items-center gap-2 pt-1" data-testid="category-filter-bar">
            <button
              type="button"
              onClick={() => setSelectedCategory('all')}
              className={`rounded-full px-3 py-1 text-xs font-medium transition ${
                selectedCategory === 'all'
                  ? 'bg-emerald-600 text-white shadow-sm'
                  : 'bg-gray-100 text-gray-600 hover:bg-gray-200 dark:bg-gray-800 dark:text-gray-300 dark:hover:bg-gray-700'
              }`}
            >
              Todas
            </button>

            {availableCategories.categories.map((cat) => {
              const isSelected = selectedCategory.toLowerCase() === cat.toLowerCase();
              return (
                <button
                  key={cat}
                  type="button"
                  onClick={() => setSelectedCategory(isSelected ? 'all' : cat)}
                  className={`rounded-full px-3 py-1 text-xs font-medium border transition ${
                    isSelected
                      ? 'border-emerald-600 bg-emerald-50 text-emerald-700 dark:bg-emerald-950 dark:text-emerald-300 font-semibold shadow-sm'
                      : 'border-gray-200 bg-white text-gray-600 hover:bg-gray-50 dark:border-gray-700 dark:bg-gray-800 dark:text-gray-300 dark:hover:bg-gray-700'
                  }`}
                >
                  {cat}
                </button>
              );
            })}

            {availableCategories.hasUncategorized && (
              <button
                type="button"
                onClick={() =>
                  setSelectedCategory(selectedCategory === 'uncategorized' ? 'all' : 'uncategorized')
                }
                className={`rounded-full px-3 py-1 text-xs font-medium border transition ${
                  selectedCategory === 'uncategorized'
                    ? 'border-emerald-600 bg-emerald-50 text-emerald-700 dark:bg-emerald-950 dark:text-emerald-300 font-semibold shadow-sm'
                    : 'border-dashed border-gray-300 bg-white text-gray-500 hover:bg-gray-50 dark:border-gray-700 dark:bg-gray-800 dark:text-gray-400 dark:hover:bg-gray-700'
                }`}
              >
                Sem categoria
              </button>
            )}
          </div>
        )}
      </div>

      {/* Loading state */}
      {isLoading && (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {[1, 2, 3].map((n) => (
            <div
              key={n}
              className="h-64 rounded-xl border border-gray-200 bg-white p-5 dark:border-gray-700 dark:bg-gray-800 animate-pulse"
            />
          ))}
        </div>
      )}

      {/* Empty State */}
      {!isLoading && filteredLists.length === 0 && (
        <div className="flex flex-col items-center justify-center rounded-2xl border border-dashed border-gray-300 p-12 text-center dark:border-gray-700">
          {activeTab === 'archived' ? (
            <Archive className="h-12 w-12 text-gray-300 dark:text-gray-600 mb-3" />
          ) : (
            <ListCheck className="h-12 w-12 text-gray-300 dark:text-gray-600 mb-3" />
          )}
          <h3 className="text-base font-semibold text-gray-700 dark:text-gray-300">
            {searchTerm || selectedCategory !== 'all'
              ? activeTab === 'archived'
                ? 'Nenhuma lista arquivada encontrada'
                : 'Nenhuma lista encontrada'
              : activeTab === 'archived'
                ? 'Nenhuma lista arquivada'
                : 'Nenhuma lista criada'}
          </h3>
          <p className="mt-1 text-sm text-gray-500 dark:text-gray-400 max-w-sm">
            {searchTerm || selectedCategory !== 'all'
              ? 'Tente ajustar os termos de busca ou o filtro por categoria.'
              : activeTab === 'archived'
                ? 'Listas concluídas ou passadas arquivadas aparecerão aqui.'
                : 'Crie sua primeira lista de tarefas, mala de viagem ou notas com checklist.'}
          </p>
          {!searchTerm && selectedCategory === 'all' && activeTab === 'active' && (
            <button
              type="button"
              onClick={handleOpenCreateModal}
              className="mt-4 flex items-center gap-2 rounded-xl bg-emerald-600 px-4 py-2 text-sm font-medium text-white hover:bg-emerald-700"
            >
              <Plus className="h-4 w-4" />
              Criar Primeira Lista
            </button>
          )}
        </div>
      )}

      {/* Grid of List Cards */}
      {!isLoading && filteredLists.length > 0 && (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6 items-start">
          {filteredLists.map((list) => (
            <ListCard
              key={list.id}
              list={list}
              onEdit={handleOpenEditModal}
              onDelete={(id) => setDeletingId(id)}
              onOpenEvent={(eventId) => setSelectedEventId(eventId)}
            />
          ))}
        </div>
      )}

      {/* List Form Modal */}
      <ListFormModal
        isOpen={isModalOpen}
        onClose={() => setIsModalOpen(false)}
        onSubmit={handleSubmitForm}
        initialData={editingList}
        isSubmitting={createList.isPending || updateList.isPending}
      />

      {/* Delete Confirmation Modal */}
      {deletingId && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4">
          <div className="w-full max-w-sm rounded-xl bg-white p-6 shadow-xl dark:bg-gray-800 text-gray-900 dark:text-gray-100">
            <h3 className="text-lg font-bold">Excluir Lista?</h3>
            <p className="mt-2 text-sm text-gray-500 dark:text-gray-400">
              Esta ação removerá a lista e todos os seus itens permanentemente.
            </p>
            <div className="mt-6 flex justify-end gap-3">
              <button
                type="button"
                onClick={() => setDeletingId(null)}
                className="rounded-lg px-4 py-2 text-sm font-medium text-gray-600 hover:bg-gray-100 dark:text-gray-300 dark:hover:bg-gray-700"
              >
                Cancelar
              </button>
              <button
                type="button"
                onClick={handleConfirmDelete}
                disabled={deleteList.isPending}
                className="rounded-lg bg-red-600 px-4 py-2 text-sm font-medium text-white hover:bg-red-700 disabled:opacity-50"
              >
                {deleteList.isPending ? 'Excluindo...' : 'Excluir'}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Popover / Modal de detalhes do evento vinculado */}
      <EventDetailPopover
        item={selectedEventFeedItem}
        open={Boolean(selectedEventId && selectedEventFeedItem)}
        onClose={() => setSelectedEventId(null)}
        onEditEvent={handleEditEventFromDetail}
      />

      {/* Modal para edição completa de evento se acionada a partir dos detalhes */}
      <EventFormModal
        open={isEventFormOpen}
        onClose={() => {
          setIsEventFormOpen(false);
          setEditingEventItem(null);
        }}
        itemToEdit={editingEventItem}
      />
    </div>
  );
}
