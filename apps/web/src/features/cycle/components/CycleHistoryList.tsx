import React from 'react';
import {
  CycleLog,
  FLOW_METADATA,
  CRAMPS_METADATA,
  CYCLE_COMMON_SYMPTOMS,
} from '@health-tracker/shared';
import { Calendar, Droplet, Edit2, Trash2 } from 'lucide-react';
import { useDeleteCycleLog } from '../hooks/useCycle';

interface CycleHistoryListProps {
  logs: CycleLog[];
  onEditLog: (log: CycleLog) => void;
}

export const CycleHistoryList: React.FC<CycleHistoryListProps> = ({
  logs,
  onEditLog,
}) => {
  const deleteMutation = useDeleteCycleLog();

  if (logs.length === 0) {
    return (
      <div className="bg-white dark:bg-slate-900 rounded-2xl p-8 border border-slate-200 dark:border-slate-800 text-center">
        <span className="p-3 bg-rose-50 dark:bg-rose-950/40 text-rose-500 rounded-2xl inline-flex mb-3">
          <Droplet className="w-6 h-6" />
        </span>
        <h4 className="text-sm font-semibold text-slate-900 dark:text-white mb-1">
          Nenhum registro encontrado
        </h4>
        <p className="text-xs text-slate-500 dark:text-slate-400 max-w-sm mx-auto">
          Utilize o calendário acima ou o botão de registro para acompanhar seu fluxo menstrual e sintomas.
        </p>
      </div>
    );
  }

  const handleDelete = async (id: string, e: React.MouseEvent) => {
    e.stopPropagation();
    if (window.confirm('Deseja excluir este registro?')) {
      await deleteMutation.mutateAsync(id);
    }
  };

  const getSymptomLabel = (id: string) => {
    const found = CYCLE_COMMON_SYMPTOMS.find((s) => s.id === id);
    return found ? found.label : id;
  };

  return (
    <div className="bg-white dark:bg-slate-900 rounded-2xl p-6 border border-slate-200 dark:border-slate-800 shadow-sm">
      <div className="flex items-center justify-between mb-4">
        <div>
          <h3 className="text-base font-semibold text-slate-900 dark:text-white">
            Histórico de Registros
          </h3>
          <p className="text-xs text-slate-500 dark:text-slate-400">
            Acompanhe a linha do tempo recente
          </p>
        </div>
        <span className="text-xs font-medium text-slate-400">
          {logs.length} {logs.length === 1 ? 'registro' : 'registros'}
        </span>
      </div>

      <div className="space-y-2.5">
        {logs.map((log) => {
          const flowMeta = FLOW_METADATA[log.flow];
          const crampsMeta = log.cramps ? CRAMPS_METADATA[log.cramps] : null;

          return (
            <div
              key={log.id}
              onClick={() => onEditLog(log)}
              className="p-4 rounded-xl border border-slate-100 dark:border-slate-800 bg-slate-50/50 dark:bg-slate-800/40 hover:bg-slate-100/70 dark:hover:bg-slate-800/80 transition cursor-pointer flex flex-col sm:flex-row sm:items-center justify-between gap-3 group"
            >
              <div className="flex items-start sm:items-center gap-3">
                <div className="flex items-center gap-1.5 min-w-[110px]">
                  <Calendar className="w-4 h-4 text-slate-400" />
                  <span className="text-sm font-semibold text-slate-900 dark:text-white">
                    {log.date.split('-').reverse().join('/')}
                  </span>
                </div>

                <div className="flex flex-wrap items-center gap-1.5">
                  <span className={`inline-flex items-center gap-1 text-xs px-2.5 py-1 rounded-full font-medium ${flowMeta.badgeColor}`}>
                    <span
                      className="w-2 h-2 rounded-full"
                      style={{ backgroundColor: flowMeta.color }}
                    />
                    {flowMeta.label}
                  </span>

                  {crampsMeta && log.cramps !== 'none' && (
                    <span className={`inline-flex items-center gap-1 text-xs px-2 py-0.5 rounded-full ${crampsMeta.badgeColor}`}>
                      <span>{crampsMeta.icon}</span>
                      <span>{crampsMeta.label}</span>
                    </span>
                  )}

                  {log.mood && (
                    <span className="text-xs px-2 py-0.5 rounded-full bg-slate-200/70 dark:bg-slate-700 text-slate-700 dark:text-slate-300">
                      😊 {log.mood}
                    </span>
                  )}
                </div>
              </div>

              {/* Sintomas & Notas */}
              <div className="flex items-center justify-between sm:justify-end gap-3">
                <div className="text-right">
                  {log.symptoms && log.symptoms.length > 0 && (
                    <div className="flex flex-wrap sm:justify-end gap-1 mb-1">
                      {log.symptoms.map((s) => (
                        <span
                          key={s}
                          className="text-[10px] px-2 py-0.5 rounded-md bg-rose-50 dark:bg-rose-950/40 text-rose-600 dark:text-rose-400 font-medium"
                        >
                          {getSymptomLabel(s)}
                        </span>
                      ))}
                    </div>
                  )}
                  {log.notes && (
                    <p className="text-xs text-slate-500 dark:text-slate-400 italic line-clamp-1 max-w-xs">
                      "{log.notes}"
                    </p>
                  )}
                </div>

                <div className="flex items-center gap-1 opacity-0 group-hover:opacity-100 transition">
                  <button
                    type="button"
                    onClick={(e) => {
                      e.stopPropagation();
                      onEditLog(log);
                    }}
                    className="p-1.5 text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 rounded-lg hover:bg-slate-200/60 dark:hover:bg-slate-700"
                    title="Editar"
                  >
                    <Edit2 className="w-3.5 h-3.5" />
                  </button>
                  <button
                    type="button"
                    onClick={(e) => handleDelete(log.id, e)}
                    className="p-1.5 text-slate-400 hover:text-red-600 dark:hover:text-red-400 rounded-lg hover:bg-red-50 dark:hover:bg-red-950/30"
                    title="Excluir"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
};
