import { useState } from 'react';
import { Pencil, Trash2 } from 'lucide-react';
import type { SleepLog } from '@health-tracker/shared';
import { useDeleteSleepLog, useSleepLogs } from '../hooks/useSleep';
import { formatDateTime, formatDurationBetween, formatTime } from '../../../lib/date';
import { Card } from '../../../components/ui/Card';
import { SleepEditModal } from './SleepEditModal';

const QUALITY_COLORS: Record<number, string> = {
  1: '#dc2626',
  2: '#ea580c',
  3: '#f59e0b',
  4: '#84cc16',
  5: '#22c55e',
};

export function SleepHistoryList() {
  const { data: logs, isLoading, isError } = useSleepLogs();
  const deleteSleepLog = useDeleteSleepLog();
  const [editingLog, setEditingLog] = useState<SleepLog | null>(null);

  if (isLoading) {
    return <p className="text-sm text-slate-500 dark:text-slate-400">Carregando histórico...</p>;
  }

  if (isError) {
    return <p className="text-sm text-red-600 dark:text-red-400">Erro ao carregar episódios de sono.</p>;
  }

  if (!logs || logs.length === 0) {
    return <p className="text-sm text-slate-500 dark:text-slate-400">Nenhum episódio de sono registrado ainda.</p>;
  }

  return (
    <>
      <ul className="space-y-3">
        {logs.map((log) => (
          <li key={log.id}>
            <Card className="flex items-start justify-between gap-3">
              <div className="flex items-start gap-3">
                <span
                  className="mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-full text-xs font-bold text-white"
                  style={{ backgroundColor: QUALITY_COLORS[log.quality] ?? '#64748b' }}
                >
                  {log.quality}
                </span>
                <div>
                  <p className="text-sm font-semibold text-slate-800 dark:text-slate-100">
                    {formatDurationBetween(log.startTime, log.endTime)} de sono
                  </p>
                  <p className="text-xs text-slate-400 dark:text-slate-500">
                    {formatDateTime(log.startTime)} até {formatTime(log.endTime)}
                  </p>
                  {log.notes && <p className="mt-2 text-sm text-slate-600 dark:text-slate-300">{log.notes}</p>}
                </div>
              </div>

              <div className="flex shrink-0 items-center gap-1">
                <button
                  type="button"
                  onClick={() => setEditingLog(log)}
                  className="rounded-lg p-2 text-slate-400 hover:bg-indigo-50 hover:text-indigo-600 dark:hover:bg-indigo-950/40 dark:hover:text-indigo-400"
                  aria-label="Editar episódio de sono"
                >
                  <Pencil className="h-4 w-4" />
                </button>
                <button
                  type="button"
                  onClick={() => deleteSleepLog.mutate(log.id)}
                  className="shrink-0 rounded-lg p-2 text-slate-400 hover:bg-red-50 hover:text-red-600 dark:hover:bg-red-950/40 dark:hover:text-red-400"
                  aria-label="Remover episódio de sono"
                >
                  <Trash2 className="h-4 w-4" />
                </button>
              </div>
            </Card>
          </li>
        ))}
      </ul>

      <SleepEditModal
        open={Boolean(editingLog)}
        onClose={() => setEditingLog(null)}
        log={editingLog}
      />
    </>
  );
}
