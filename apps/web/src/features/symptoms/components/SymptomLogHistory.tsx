import { useState } from 'react';
import type { SymptomLogWithSymptom } from '@health-tracker/shared';
import { Pencil, Trash2 } from 'lucide-react';
import { useDeleteSymptomLog, useSymptomLogs } from '../hooks/useSymptoms';
import { formatDateTime } from '../../../lib/date';
import { Card } from '../../../components/ui/Card';
import { SymptomLogEditModal } from './SymptomLogEditModal';

const INTENSITY_COLORS: Record<number, string> = {
  1: '#22c55e',
  2: '#84cc16',
  3: '#f59e0b',
  4: '#ea580c',
  5: '#dc2626',
};

export function SymptomLogHistory() {
  const { data: logs, isLoading, isError } = useSymptomLogs();
  const deleteSymptomLog = useDeleteSymptomLog();
  const [editingLog, setEditingLog] = useState<SymptomLogWithSymptom | null>(null);

  if (isLoading) {
    return <p className="text-sm text-slate-500 dark:text-slate-400">Carregando histórico...</p>;
  }

  if (isError) {
    return <p className="text-sm text-red-600 dark:text-red-400">Erro ao carregar ocorrências.</p>;
  }

  if (!logs || logs.length === 0) {
    return <p className="text-sm text-slate-500 dark:text-slate-400">Nenhuma ocorrência registrada ainda.</p>;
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
                  style={{ backgroundColor: INTENSITY_COLORS[log.intensity] ?? '#64748b' }}
                >
                  {log.intensity}
                </span>
                <div>
                  <p className="text-sm font-semibold text-slate-800 dark:text-slate-100">{log.symptomName}</p>
                  <p className="text-xs text-slate-400 dark:text-slate-500">{formatDateTime(log.loggedAt)}</p>
                  {log.medicationLogId && (
                    <p className="mt-1 text-xs text-indigo-600 dark:text-indigo-400">
                      Vinculado a uma tomada de medicamento
                    </p>
                  )}
                  {log.notes && <p className="mt-2 text-sm text-slate-600 dark:text-slate-300">{log.notes}</p>}
                </div>
              </div>

              <div className="flex shrink-0 items-center gap-1">
                <button
                  type="button"
                  onClick={() => setEditingLog(log)}
                  className="rounded-lg p-2 text-slate-400 hover:bg-indigo-50 hover:text-indigo-600 dark:hover:bg-indigo-950/40 dark:hover:text-indigo-400"
                  aria-label="Editar ocorrência de sintoma"
                >
                  <Pencil className="h-4 w-4" />
                </button>
                <button
                  type="button"
                  onClick={() => deleteSymptomLog.mutate(log.id)}
                  className="shrink-0 rounded-lg p-2 text-slate-400 hover:bg-red-50 hover:text-red-600 dark:hover:bg-red-950/40 dark:hover:text-red-400"
                  aria-label="Remover ocorrência"
                >
                  <Trash2 className="h-4 w-4" />
                </button>
              </div>
            </Card>
          </li>
        ))}
      </ul>

      <SymptomLogEditModal
        open={Boolean(editingLog)}
        onClose={() => setEditingLog(null)}
        log={editingLog}
      />
    </>
  );
}
