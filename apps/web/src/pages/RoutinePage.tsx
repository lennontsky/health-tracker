import React, { useState } from 'react';
import type { RoutineBlock, RoutineBlockInput, RoutinePresetId } from '@health-tracker/shared';
import {
  useApplyRoutinePreset,
  useCreateRoutineBlock,
  useDeleteRoutineBlock,
  useRoutineBlocks,
  useRoutineSummary,
  useUpdateRoutineBlock,
} from '../features/routine/hooks/useRoutine';
import { RoutineBalanceBar } from '../features/routine/components/RoutineBalanceBar';
import { RoutineWeekGrid } from '../features/routine/components/RoutineWeekGrid';
import { RoutineListView } from '../features/routine/components/RoutineListView';
import { RoutineBlockFormModal } from '../features/routine/components/RoutineBlockFormModal';
import { RoutinePresetsModal } from '../features/routine/components/RoutinePresetsModal';
import { CalendarRange, LayoutGrid, List, Plus, Sparkles } from 'lucide-react';

export const RoutinePage: React.FC = () => {
  const [viewMode, setViewMode] = useState<'grid' | 'list'>('grid');
  const [isFormOpen, setIsFormOpen] = useState(false);
  const [isPresetsOpen, setIsPresetsOpen] = useState(false);
  const [editingBlock, setEditingBlock] = useState<RoutineBlock | null>(null);
  const [slotPrefill, setSlotPrefill] = useState<{ day?: number; hour?: number }>({});

  const { data: blocks = [] } = useRoutineBlocks();
  const { data: summary, isLoading: isLoadingSummary } = useRoutineSummary();

  const createMutation = useCreateRoutineBlock();
  const updateMutation = useUpdateRoutineBlock();
  const deleteMutation = useDeleteRoutineBlock();
  const applyPresetMutation = useApplyRoutinePreset();

  const handleOpenNewBlock = (day?: number, hour?: number) => {
    setEditingBlock(null);
    setSlotPrefill({ day, hour });
    setIsFormOpen(true);
  };

  const handleOpenEditBlock = (block: RoutineBlock) => {
    setEditingBlock(block);
    setSlotPrefill({});
    setIsFormOpen(true);
  };

  const handleSaveBlock = async (data: RoutineBlockInput) => {
    if (editingBlock) {
      await updateMutation.mutateAsync({ id: editingBlock.id, input: data });
    } else {
      await createMutation.mutateAsync(data);
    }
  };

  const handleDeleteBlock = async () => {
    if (editingBlock) {
      await deleteMutation.mutateAsync(editingBlock.id);
    }
  };

  const handleApplyPreset = async (presetId: RoutinePresetId) => {
    await applyPresetMutation.mutateAsync(presetId);
  };

  return (
    <div className="space-y-6 pb-12">
      {/* Top Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2">
            <CalendarRange className="h-6 w-6 text-indigo-600 dark:text-indigo-400" />
            <h1 className="text-xl sm:text-2xl font-bold text-slate-800 dark:text-slate-100">
              Planejador de Rotina Semanal
            </h1>
          </div>
          <p className="text-xs sm:text-sm text-slate-500 dark:text-slate-400 mt-1">
            Projete sua <strong>Semana Ideal</strong> em blocos de tempo (time-blocking) e equilibre suas 168 horas.
          </p>
        </div>

        {/* Action Buttons */}
        <div className="flex items-center gap-2 flex-wrap">
          {/* View switcher */}
          <div className="flex items-center rounded-lg border border-slate-200 bg-white p-0.5 dark:border-slate-800 dark:bg-slate-900 shadow-sm">
            <button
              type="button"
              onClick={() => setViewMode('grid')}
              className={`flex items-center gap-1.5 rounded-md px-2.5 py-1.5 text-xs font-medium transition-colors ${
                viewMode === 'grid'
                  ? 'bg-indigo-600 text-white shadow-sm'
                  : 'text-slate-600 hover:text-slate-900 dark:text-slate-300 dark:hover:text-white'
              }`}
            >
              <LayoutGrid className="h-3.5 w-3.5" />
              <span>Grade Semanal</span>
            </button>
            <button
              type="button"
              onClick={() => setViewMode('list')}
              className={`flex items-center gap-1.5 rounded-md px-2.5 py-1.5 text-xs font-medium transition-colors ${
                viewMode === 'list'
                  ? 'bg-indigo-600 text-white shadow-sm'
                  : 'text-slate-600 hover:text-slate-900 dark:text-slate-300 dark:hover:text-white'
              }`}
            >
              <List className="h-3.5 w-3.5" />
              <span>Meus Blocos ({blocks.length})</span>
            </button>
          </div>

          {/* Presets Button */}
          <button
            type="button"
            onClick={() => setIsPresetsOpen(true)}
            className="flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-50 dark:border-slate-800 dark:bg-slate-900 dark:text-slate-200 dark:hover:bg-slate-800 shadow-sm transition-colors"
          >
            <Sparkles className="h-3.5 w-3.5 text-indigo-500" />
            <span>Modelos Prontos</span>
          </button>

          {/* Add Block Button */}
          <button
            type="button"
            onClick={() => handleOpenNewBlock()}
            className="flex items-center gap-1.5 rounded-lg bg-indigo-600 px-3.5 py-1.5 text-xs font-medium text-white hover:bg-indigo-700 shadow-sm transition-colors"
          >
            <Plus className="h-4 w-4" />
            <span>Adicionar Bloco</span>
          </button>
        </div>
      </div>

      {/* Balance Bar (168h summary) */}
      <RoutineBalanceBar summary={summary} isLoading={isLoadingSummary} />

      {/* Main Content: Week Grid or List */}
      {viewMode === 'grid' ? (
        <RoutineWeekGrid
          blocks={blocks}
          onSelectSlot={(day, hour) => handleOpenNewBlock(day, hour)}
          onSelectBlock={handleOpenEditBlock}
        />
      ) : (
        <RoutineListView
          blocks={blocks}
          onEditBlock={handleOpenEditBlock}
          onDeleteBlock={(id) => deleteMutation.mutate(id)}
        />
      )}

      {/* Modals */}
      <RoutineBlockFormModal
        isOpen={isFormOpen}
        onClose={() => setIsFormOpen(false)}
        onSave={handleSaveBlock}
        onDelete={editingBlock ? handleDeleteBlock : undefined}
        initialData={editingBlock}
        defaultDay={slotPrefill.day}
        defaultHour={slotPrefill.hour}
      />

      <RoutinePresetsModal
        isOpen={isPresetsOpen}
        onClose={() => setIsPresetsOpen(false)}
        onApply={handleApplyPreset}
        hasExistingBlocks={blocks.length > 0}
      />
    </div>
  );
};
