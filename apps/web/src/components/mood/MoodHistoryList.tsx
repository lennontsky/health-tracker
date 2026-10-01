import { getMoodScaleEntry } from '@health-tracker/shared';
import { Trash2 } from 'lucide-react';
import { useDeleteMoodLog, useMoodLogs } from '../../hooks/useMood';
import { formatDateTime } from '../../lib/date';
import { Card } from '../ui/Card';

export function MoodHistoryList() {
  const { data: moodLogs, isLoading, isError } = useMoodLogs();
  const deleteMoodLog = useDeleteMoodLog();

  if (isLoading) {
    return <p className="text-sm text-slate-500">Carregando histórico...</p>;
  }

  if (isError) {
    return <p className="text-sm text-red-600">Erro ao carregar histórico de humor.</p>;
  }

  if (!moodLogs || moodLogs.length === 0) {
    return <p className="text-sm text-slate-500">Nenhum registro de humor ainda.</p>;
  }

  return (
    <ul className="space-y-3">
      {moodLogs.map((log) => {
        const scaleEntry = getMoodScaleEntry(log.score);

        return (
          <li key={log.id}>
            <Card className="flex items-start justify-between gap-3">
              <div className="flex items-start gap-3">
                <span
                  className="mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-full text-xs font-bold text-white"
                  style={{ backgroundColor: scaleEntry?.color ?? '#64748b' }}
                >
                  {log.score > 0 ? `+${log.score}` : log.score}
                </span>
                <div>
                  <p className="text-sm font-semibold text-slate-800">
                    {log.label ?? scaleEntry?.label ?? 'Humor'}
                  </p>
                  <p className="text-xs text-slate-400">{formatDateTime(log.loggedAt)}</p>
                  {log.tags.length > 0 && (
                    <div className="mt-2 flex flex-wrap gap-1">
                      {log.tags.map((tag) => (
                        <span
                          key={tag}
                          className="rounded-full bg-indigo-50 px-2 py-0.5 text-xs font-medium text-indigo-600"
                        >
                          {tag}
                        </span>
                      ))}
                    </div>
                  )}
                  {log.notes && <p className="mt-2 text-sm text-slate-600">{log.notes}</p>}
                </div>
              </div>

              <button
                type="button"
                onClick={() => deleteMoodLog.mutate(log.id)}
                className="shrink-0 rounded-lg p-2 text-slate-400 hover:bg-red-50 hover:text-red-600"
                aria-label="Remover registro"
              >
                <Trash2 className="h-4 w-4" />
              </button>
            </Card>
          </li>
        );
      })}
    </ul>
  );
}
