import { useState } from 'react';
import type { MoodLog } from '@health-tracker/shared';
import { getMoodScaleEntry } from '@health-tracker/shared';
import { Pencil, Trash2, Send } from 'lucide-react';
import { useDeleteMoodLog, useMoodLogs } from '../hooks/useMood';
import { formatDateTime } from '../../../lib/date';
import { Card } from '../../../components/ui/Card';
import { MoodEditModal } from './MoodEditModal';

export function MoodHistoryList() {
  const { data: moodLogs, isLoading, isError } = useMoodLogs();
  const deleteMoodLog = useDeleteMoodLog();
  const [editingLog, setEditingLog] = useState<MoodLog | null>(null);

  if (isLoading) {
    return <p className="text-sm text-slate-500 dark:text-slate-400">Carregando histórico...</p>;
  }

  if (isError) {
    return <p className="text-sm text-red-600 dark:text-red-400">Erro ao carregar histórico de humor.</p>;
  }

  if (!moodLogs || moodLogs.length === 0) {
    return <p className="text-sm text-slate-500 dark:text-slate-400">Nenhum registro de humor ainda.</p>;
  }

  return (
    <>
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
                    <p className="text-sm font-semibold text-slate-800 dark:text-slate-100">
                      {log.label ?? scaleEntry?.label ?? 'Humor'}
                    </p>
                    <div className="flex flex-wrap items-center gap-2">
                      <p className="text-xs text-slate-400 dark:text-slate-500">{formatDateTime(log.loggedAt)}</p>
                      {log.sentToPsychologist && (
                        <span
                          className="inline-flex items-center gap-1 rounded-full bg-purple-50 px-2 py-0.5 text-[10px] font-semibold text-purple-700 border border-purple-200 dark:bg-purple-950/50 dark:text-purple-300 dark:border-purple-800"
                          title={`Enviado para a psicóloga na HumanTrack${log.humanTrackSyncedAt ? ` em ${formatDateTime(log.humanTrackSyncedAt)}` : ''}`}
                        >
                          <Send className="h-2.5 w-2.5" />
                          Enviado à psicóloga
                        </span>
                      )}
                    </div>
                    {log.tags.length > 0 && (
                      <div className="mt-2 flex flex-wrap gap-1">
                        {log.tags.map((tag) => (
                          <span
                            key={tag}
                            className="rounded-full bg-indigo-50 px-2 py-0.5 text-xs font-medium text-indigo-600 dark:bg-indigo-950/60 dark:text-indigo-400"
                          >
                            {tag}
                          </span>
                        ))}
                      </div>
                    )}
                    {log.notes && <p className="mt-2 text-sm text-slate-600 dark:text-slate-300">{log.notes}</p>}
                    {log.psychologistNote && (
                      <p className="mt-1.5 text-xs italic text-purple-700 dark:text-purple-300">
                        Recado p/ psicóloga: "{log.psychologistNote}"
                      </p>
                    )}
                  </div>
                </div>

                <div className="flex shrink-0 items-center gap-1">
                  <button
                    type="button"
                    onClick={() => setEditingLog(log)}
                    className="rounded-lg p-2 text-slate-400 hover:bg-indigo-50 hover:text-indigo-600 dark:hover:bg-indigo-950/40 dark:hover:text-indigo-400"
                    aria-label="Editar registro de humor"
                  >
                    <Pencil className="h-4 w-4" />
                  </button>
                  <button
                    type="button"
                    onClick={() => deleteMoodLog.mutate(log.id)}
                    className="rounded-lg p-2 text-slate-400 hover:bg-red-50 hover:text-red-600 dark:hover:bg-red-950/40 dark:hover:text-red-400"
                    aria-label="Remover registro de humor"
                  >
                    <Trash2 className="h-4 w-4" />
                  </button>
                </div>
              </Card>
            </li>
          );
        })}
      </ul>

      <MoodEditModal
        open={Boolean(editingLog)}
        onClose={() => setEditingLog(null)}
        log={editingLog}
      />
    </>
  );
}
