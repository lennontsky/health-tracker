import { Trash2 } from 'lucide-react';
import {
  useDeleteMedicationLog,
  useMedicationLogs,
  useMedications,
} from '../../hooks/useMedications';
import { formatDateTime } from '../../lib/date';
import { Card } from '../ui/Card';

export function MedicationLogHistory() {
  const { data: logs, isLoading, isError } = useMedicationLogs();
  const { data: medications } = useMedications();
  const deleteMedicationLog = useDeleteMedicationLog();

  const medicationNameById = new Map(
    medications?.map((medication) => [medication.id, medication.name]) ?? [],
  );

  if (isLoading) {
    return <p className="text-sm text-slate-500">Carregando histórico...</p>;
  }

  if (isError) {
    return <p className="text-sm text-red-600">Erro ao carregar histórico de tomadas.</p>;
  }

  if (!logs || logs.length === 0) {
    return <p className="text-sm text-slate-500">Nenhuma tomada registrada ainda.</p>;
  }

  return (
    <ul className="space-y-3">
      {logs.map((log) => (
        <li key={log.id}>
          <Card className="flex items-center justify-between gap-3">
            <div>
              <p className="text-sm font-semibold text-slate-800">
                {medicationNameById.get(log.medicationId) ?? 'Medicamento removido'}
              </p>
              <p className="text-xs text-slate-400">{formatDateTime(log.takenAt)}</p>
              {log.notes && <p className="mt-1 text-sm text-slate-600">{log.notes}</p>}
            </div>

            <button
              type="button"
              onClick={() => deleteMedicationLog.mutate(log.id)}
              className="shrink-0 rounded-lg p-2 text-slate-400 hover:bg-red-50 hover:text-red-600"
              aria-label="Remover tomada"
            >
              <Trash2 className="h-4 w-4" />
            </button>
          </Card>
        </li>
      ))}
    </ul>
  );
}
