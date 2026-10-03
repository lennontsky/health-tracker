import { useMemo, useState } from 'react';
import { PageHeader } from '../components/layout/PageHeader';
import { SubstanceFormModal } from '../features/substances/components/SubstanceFormModal';
import { SubstancesChart } from '../features/dashboard/components/SubstancesChart';
import { DateRangePicker } from '../features/dashboard/components/DateRangePicker';
import { Button } from '../components/ui/Button';
import { Card } from '../components/ui/Card';
import { Cigarette, Trash2, Pencil } from 'lucide-react';
import { useSubstanceLogs, useDeleteSubstanceLog } from '../features/substances/hooks/useSubstances';
import { formatDateTime } from '../lib/date';
import type { SubstanceLog } from '@health-tracker/shared';

export function SubstancesPage() {
  const [modalOpen, setModalOpen] = useState(false);
  const [editingLog, setEditingLog] = useState<SubstanceLog | undefined>(undefined);
  const [selectedFilter, setSelectedFilter] = useState<string>('all');
  const [days, setDays] = useState(30);
  
  const { data: logs, isLoading } = useSubstanceLogs();
  const deleteLog = useDeleteSubstanceLog();

  const chartLogs = useMemo(() => {
    if (!logs) return [];
    const limitDate = new Date(new Date().getTime() - days * 24 * 60 * 60 * 1000);
    return logs.filter(log => new Date(log.loggedAt) >= limitDate);
  }, [logs, days]);

  const uniqueSubstances = useMemo(() => {
    if (!logs) return [];
    return Array.from(new Set(logs.map(log => log.name))).sort();
  }, [logs]);

  function handleAdd() {
    setEditingLog(undefined);
    setModalOpen(true);
  }

  function handleEdit(log: SubstanceLog) {
    setEditingLog(log);
    setModalOpen(true);
  }

  function handleCloseModal() {
    setModalOpen(false);
    setEditingLog(undefined);
  }

  return (
    <div>
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 mb-6">
        <PageHeader
          title="Substâncias"
          description="Acompanhe o consumo de café, álcool e outras substâncias"
        />
        <Button onClick={handleAdd} className="w-full sm:w-auto">
          <Cigarette className="mr-2 h-4 w-4" /> Registrar Substância
        </Button>
      </div>

      <SubstanceFormModal 
        open={modalOpen} 
        onClose={handleCloseModal} 
        initialData={editingLog} 
      />

      {logs && logs.length > 0 && (
        <Card className="mb-6">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 mb-4">
            <h2 className="text-sm font-semibold uppercase tracking-wide text-slate-500 dark:text-slate-400">
              Tendência de Consumo
            </h2>
            <div className="flex flex-wrap items-center gap-3">
              <DateRangePicker selectedDays={days} onChange={setDays} />
              <select
                value={selectedFilter}
                onChange={(e) => setSelectedFilter(e.target.value)}
                className="rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-sm text-slate-700 outline-none focus:border-indigo-400 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100 dark:focus:border-indigo-500"
              >
                <option value="all">Todas as Substâncias</option>
                {uniqueSubstances.map(name => (
                  <option key={name} value={name}>{name}</option>
                ))}
              </select>
            </div>
          </div>
          <SubstancesChart substances={chartLogs} selectedSubstance={selectedFilter} />
        </Card>
      )}

      <div>
        <h2 className="mb-3 text-sm font-semibold uppercase tracking-wide text-slate-500 dark:text-slate-400">
          Histórico recente
        </h2>
        {isLoading ? (
          <p className="text-sm text-slate-500 dark:text-slate-400">Carregando...</p>
        ) : !logs?.length ? (
          <p className="text-sm text-slate-500 dark:text-slate-400">Nenhum registro encontrado.</p>
        ) : (
          <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
            {logs.map((log) => (
              <Card key={log.id} className="p-4 flex flex-col justify-between">
                <div>
                  <div className="flex items-start justify-between gap-2 mb-2">
                    <h3 className="font-semibold text-slate-800 break-words min-w-0 dark:text-slate-100">{log.name}</h3>
                    <div className="flex shrink-0 items-center gap-1">
                      <span className="text-xs font-medium bg-violet-100 text-violet-800 px-2 py-0.5 rounded-full dark:bg-violet-950/60 dark:text-violet-300">
                        {log.amount} {log.unit}
                      </span>
                      <button
                        type="button"
                        onClick={() => handleEdit(log)}
                        className="rounded-lg p-1 text-slate-400 hover:bg-indigo-50 hover:text-indigo-600 transition dark:hover:bg-indigo-950/40 dark:hover:text-indigo-400"
                        aria-label="Editar registro de substância"
                      >
                        <Pencil className="h-4 w-4" />
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          if (confirm('Excluir este registro?')) {
                            deleteLog.mutate(log.id);
                          }
                        }}
                        disabled={deleteLog.isPending}
                        className="rounded-lg p-1 text-slate-400 hover:bg-rose-50 hover:text-rose-600 transition disabled:opacity-50 dark:hover:bg-red-950/40 dark:hover:text-red-400"
                        aria-label="Excluir registro de substância"
                      >
                        <Trash2 className="h-4 w-4" />
                      </button>
                    </div>
                  </div>
                  <p className="text-xs text-slate-500 mb-2 dark:text-slate-400">
                    {formatDateTime(log.loggedAt)}
                    {log.consumptionMethod && ` · ${log.consumptionMethod}`}
                  </p>
                  {log.effects && log.effects.length > 0 && (
                    <div className="flex flex-wrap gap-1 mt-2">
                      {log.effects.map(effect => (
                        <span key={effect} className="text-[10px] bg-slate-100 text-slate-600 px-1.5 py-0.5 rounded dark:bg-slate-800 dark:text-slate-300">
                          {effect}
                        </span>
                      ))}
                    </div>
                  )}
                  {log.notes && (
                    <p className="mt-2 text-sm text-slate-600 italic dark:text-slate-300">"{log.notes}"</p>
                  )}
                </div>
              </Card>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
