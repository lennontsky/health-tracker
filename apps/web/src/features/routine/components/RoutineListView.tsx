import React from 'react';
import type { RoutineBlock } from '@health-tracker/shared';
import { ROUTINE_AREA_METADATA } from '@health-tracker/shared';
import { DAYS_CONFIG } from './RoutineWeekGrid';
import { Clock, Edit2, Trash2 } from 'lucide-react';

interface RoutineListViewProps {
  blocks: RoutineBlock[];
  onEditBlock: (block: RoutineBlock) => void;
  onDeleteBlock: (id: string) => void;
}

function calculateBlockDurationHours(startTime: string, endTime: string, numDays: number): number {
  const [sh, sm] = startTime.split(':').map(Number);
  const [eh, em] = endTime.split(':').map(Number);
  const startM = sh * 60 + sm;
  const endM = eh * 60 + em;
  const duration = endM > startM ? endM - startM : 1440 - startM + endM;
  return Math.round(((duration * numDays) / 60) * 10) / 10;
}

export const RoutineListView: React.FC<RoutineListViewProps> = ({
  blocks,
  onEditBlock,
  onDeleteBlock,
}) => {
  if (blocks.length === 0) {
    return (
      <div className="rounded-xl border border-dashed border-slate-300 dark:border-slate-800 p-8 text-center bg-white dark:bg-slate-900">
        <Clock className="h-8 w-8 text-slate-400 mx-auto mb-2" />
        <h3 className="text-sm font-semibold text-slate-700 dark:text-slate-200">
          Nenhum bloco cadastrado ainda
        </h3>
        <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
          Clique no botão "Adicionar Bloco" ou carregue um modelo pronto para começar.
        </p>
      </div>
    );
  }

  return (
    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3">
      {blocks.map((block) => {
        const meta = ROUTINE_AREA_METADATA[block.area];
        const weeklyHours = calculateBlockDurationHours(
          block.startTime,
          block.endTime,
          block.daysOfWeek.length,
        );

        return (
          <div
            key={block.id}
            className="rounded-xl border border-slate-200 bg-white p-4 shadow-sm hover:shadow-md transition-shadow dark:border-slate-800 dark:bg-slate-900 flex flex-col justify-between"
          >
            <div>
              <div className="flex items-start justify-between gap-2">
                <div className="flex items-center gap-2">
                  <span className="text-lg">{meta.icon}</span>
                  <div>
                    <h4 className="text-sm font-bold text-slate-800 dark:text-slate-100">
                      {block.title}
                    </h4>
                    <span
                      className="inline-block rounded-md px-2 py-0.5 text-[10px] font-semibold mt-0.5"
                      style={{
                        backgroundColor: `${meta.color}20`,
                        color: meta.color,
                      }}
                    >
                      {meta.label}
                    </span>
                  </div>
                </div>

                <div className="text-right">
                  <span className="text-xs font-bold text-slate-700 dark:text-slate-200 block">
                    {weeklyHours}h / sem
                  </span>
                  <span className="text-[11px] text-slate-400 dark:text-slate-500">
                    {block.startTime} às {block.endTime}
                  </span>
                </div>
              </div>

              {/* Dias da semana */}
              <div className="mt-3 flex flex-wrap gap-1">
                {DAYS_CONFIG.map((d) => {
                  const isActive = block.daysOfWeek.includes(d.dayOfWeek);
                  return (
                    <span
                      key={d.dayOfWeek}
                      className={`rounded px-1.5 py-0.5 text-[10px] font-medium ${
                        isActive
                          ? 'bg-indigo-100 text-indigo-700 dark:bg-indigo-950 dark:text-indigo-300 font-semibold'
                          : 'bg-slate-100 text-slate-400 dark:bg-slate-800 dark:text-slate-600'
                      }`}
                    >
                      {d.short}
                    </span>
                  );
                })}
              </div>

              {block.notes && (
                <p className="mt-2 text-xs text-slate-500 dark:text-slate-400 italic">
                  "{block.notes}"
                </p>
              )}
            </div>

            {/* Ações */}
            <div className="mt-4 pt-3 border-t border-slate-100 dark:border-slate-800 flex items-center justify-end gap-1">
              <button
                type="button"
                onClick={() => onEditBlock(block)}
                className="flex items-center gap-1 rounded-lg px-2.5 py-1 text-xs font-medium text-slate-600 hover:bg-slate-100 dark:text-slate-300 dark:hover:bg-slate-800 transition-colors"
              >
                <Edit2 className="h-3.5 w-3.5" />
                <span>Editar</span>
              </button>
              <button
                type="button"
                onClick={() => {
                  if (window.confirm(`Deseja excluir "${block.title}"?`)) {
                    onDeleteBlock(block.id);
                  }
                }}
                className="flex items-center gap-1 rounded-lg px-2.5 py-1 text-xs font-medium text-rose-600 hover:bg-rose-50 dark:hover:bg-rose-950/40 transition-colors"
              >
                <Trash2 className="h-3.5 w-3.5" />
                <span>Excluir</span>
              </button>
            </div>
          </div>
        );
      })}
    </div>
  );
};
