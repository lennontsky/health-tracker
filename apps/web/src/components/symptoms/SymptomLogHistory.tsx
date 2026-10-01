import { Trash2 } from 'lucide-react';
import { useDeleteSymptomLog, useSymptomLogs } from '../../hooks/useSymptoms';
import { formatDateTime } from '../../lib/date';
import { Card } from '../ui/Card';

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

  if (isLoading) {
    return <p className="text-sm text-slate-500">Carregando histórico...</p>;
  }

  if (isError) {
    return <p className="text-sm text-red-600">Erro ao carregar ocorrências.</p>;
  }

  if (!logs || logs.length === 0) {
    return <p className="text-sm text-slate-500">Nenhuma ocorrência registrada ainda.</p>;
  }

  return (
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
                <p className="text-sm font-semibold text-slate-800">{log.symptomName}</p>
                <p className="text-xs text-slate-400">{formatDateTime(log.loggedAt)}</p>
                {log.medicationLogId && (
                  <p className="mt-1 text-xs text-indigo-600">
                    Vinculado a uma tomada de medicamento
                  </p>
                )}
                {log.notes && <p className="mt-2 text-sm text-slate-600">{log.notes}</p>}
              </div>
            </div>

            <button
              type="button"
              onClick={() => deleteSymptomLog.mutate(log.id)}
              className="shrink-0 rounded-lg p-2 text-slate-400 hover:bg-red-50 hover:text-red-600"
              aria-label="Remover ocorrência"
            >
              <Trash2 className="h-4 w-4" />
            </button>
          </Card>
        </li>
      ))}
    </ul>
  );
}
