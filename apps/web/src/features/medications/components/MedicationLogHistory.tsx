import { useState } from 'react';
import type { MedicationLog } from '@health-tracker/shared';
import { Pencil, Trash2 } from 'lucide-react';
import {
  useDeleteMedicationLog,
  useMedicationLogs,
  useMedications,
} from '../hooks/useMedications';
import { formatDateTime } from '../../../lib/date';
import { Card } from '../../../components/ui/Card';
import { MedicationLogEditModal } from './MedicationLogEditModal';

export function MedicationLogHistory() {
  const { data: logs, isLoading, isError } = useMedicationLogs();
  const { data: medications } = useMedications();
  const deleteMedicationLog = useDeleteMedicationLog();
  const [editingLog, setEditingLog] = useState<MedicationLog | null>(null);

  const medicationNameById = new Map(
    medications?.map((medication) => [medication.id, medication.name]) ?? [],
  );

  if (isLoading) {
    return <p className="text-sm text-slate-500 dark:text-slate-400">Carregando histórico...</p>;
  }

  if (isError) {
    return <p className="text-sm text-red-600 dark:text-red-400">Erro ao carregar histórico de tomadas.</p>;
  }

  if (!logs || logs.length === 0) {
    return <p className="text-sm text-slate-500 dark:text-slate-400">Nenhuma tomada registrada ainda.</p>;
  }

  return (
    <>
      <ul className="space-y-3">
        {logs.map((log) => (
          <li key={log.id}>
            <Card className="flex items-center justify-between gap-3">
              <div>
                <p className="text-sm font-semibold text-slate-800 dark:text-slate-100">
                  {medicationNameById.get(log.medicationId) ?? 'Medicamento removido'}
                </p>
                <p className="text-xs text-slate-400 dark:text-slate-500">{formatDateTime(log.takenAt)}</p>
                {log.notes && <p className="mt-1 text-sm text-slate-600 dark:text-slate-300">{log.notes}</p>}
              </div>

              <div className="flex shrink-0 items-center gap-1">
                <button
                  type="button"
                  onClick={() => setEditingLog(log)}
                  className="rounded-lg p-2 text-slate-400 hover:bg-indigo-50 hover:text-indigo-600 dark:hover:bg-indigo-950/40 dark:hover:text-indigo-400"
                  aria-label="Editar tomada de medicamento"
                >
                  <Pencil className="h-4 w-4" />
                </button>
                <button
                  type="button"
                  onClick={() => deleteMedicationLog.mutate(log.id)}
                  className="rounded-lg p-2 text-slate-400 hover:bg-red-50 hover:text-red-600 dark:hover:bg-red-950/40 dark:hover:text-red-400"
                  aria-label="Remover tomada"
                >
                  <Trash2 className="h-4 w-4" />
                </button>
              </div>
            </Card>
          </li>
        ))}
      </ul>

      <MedicationLogEditModal
        open={Boolean(editingLog)}
        onClose={() => setEditingLog(null)}
        log={editingLog}
        medicationName={
          editingLog ? medicationNameById.get(editingLog.medicationId) : undefined
        }
      />
    </>
  );
}
