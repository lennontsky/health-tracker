import { Ruler, Scale, Trash2 } from 'lucide-react';
import type { BiometricLog } from '@health-tracker/shared';
import { Card } from '../../../components/ui/Card';
import { formatDateTime } from '../../../lib/date';

type BiometricHistoryTableProps = {
  logs: BiometricLog[];
  isLoading: boolean;
  onDelete?: (id: string) => void;
};

function calculateBmi(weight?: number | null, heightCm?: number | null): string | null {
  if (!weight || !heightCm || heightCm <= 0) return null;
  const heightMeters = heightCm / 100;
  const bmi = weight / (heightMeters * heightMeters);
  if (!Number.isFinite(bmi) || bmi <= 0) return null;
  return bmi.toFixed(1);
}

export function BiometricHistoryTable({
  logs,
  isLoading,
  onDelete,
}: BiometricHistoryTableProps) {
  if (isLoading) {
    return (
      <Card>
        <p className="text-sm text-slate-500 dark:text-slate-400">
          Carregando histórico biométrico...
        </p>
      </Card>
    );
  }

  const latestWeightLog = logs.find((l) => l.weight != null);
  const latestHeightLog = logs.find((l) => l.height != null);
  const latestBmi = calculateBmi(latestWeightLog?.weight, latestHeightLog?.height);

  return (
    <div className="space-y-4">
      <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
        <Card className="flex items-center gap-3">
          <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-teal-50 text-teal-600 dark:bg-teal-950/50 dark:text-teal-400">
            <Scale className="h-5 w-5" />
          </div>
          <div>
            <p className="text-xs font-medium text-slate-500 dark:text-slate-400">
              Último Peso
            </p>
            <p className="text-lg font-bold text-slate-800 dark:text-slate-100">
              {latestWeightLog?.weight != null ? `${latestWeightLog.weight} kg` : '—'}
            </p>
          </div>
        </Card>

        <Card className="flex items-center gap-3">
          <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-indigo-50 text-indigo-600 dark:bg-indigo-950/50 dark:text-indigo-400">
            <Ruler className="h-5 w-5" />
          </div>
          <div>
            <p className="text-xs font-medium text-slate-500 dark:text-slate-400">
              Última Altura
            </p>
            <p className="text-lg font-bold text-slate-800 dark:text-slate-100">
              {latestHeightLog?.height != null ? `${latestHeightLog.height} cm` : '—'}
            </p>
          </div>
        </Card>

        <Card className="flex items-center gap-3">
          <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-amber-50 text-amber-600 dark:bg-amber-950/50 dark:text-amber-400">
            <span className="text-xs font-bold">IMC</span>
          </div>
          <div>
            <p className="text-xs font-medium text-slate-500 dark:text-slate-400">
              IMC Estimado
            </p>
            <p className="text-lg font-bold text-slate-800 dark:text-slate-100">
              {latestBmi ? `${latestBmi} kg/m²` : '—'}
            </p>
          </div>
        </Card>
      </div>

      {logs.length === 0 ? (
        <Card>
          <p className="text-center text-sm text-slate-500 dark:text-slate-400 py-4">
            Nenhum registro biométrico encontrado para este membro.
          </p>
        </Card>
      ) : (
        <Card className="overflow-hidden p-0">
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="border-b border-slate-200 bg-slate-50 text-xs font-semibold uppercase text-slate-500 dark:border-slate-800 dark:bg-slate-800/50 dark:text-slate-400">
                <tr>
                  <th className="px-4 py-3">Data</th>
                  <th className="px-4 py-3">Peso</th>
                  <th className="px-4 py-3">Altura</th>
                  <th className="px-4 py-3">IMC</th>
                  <th className="px-4 py-3">Observações</th>
                  {onDelete && <th className="px-4 py-3 text-right">Ações</th>}
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                {logs.map((log) => {
                  const rowBmi = calculateBmi(log.weight, log.height);
                  return (
                    <tr
                      key={log.id}
                      className="hover:bg-slate-50/70 dark:hover:bg-slate-800/40"
                    >
                      <td className="whitespace-nowrap px-4 py-3 font-medium text-slate-700 dark:text-slate-200">
                        {formatDateTime(log.loggedAt)}
                      </td>
                      <td className="whitespace-nowrap px-4 py-3 text-slate-700 dark:text-slate-200">
                        {log.weight != null ? `${log.weight} kg` : '—'}
                      </td>
                      <td className="whitespace-nowrap px-4 py-3 text-slate-700 dark:text-slate-200">
                        {log.height != null ? `${log.height} cm` : '—'}
                      </td>
                      <td className="whitespace-nowrap px-4 py-3 text-slate-600 dark:text-slate-300">
                        {rowBmi ?? '—'}
                      </td>
                      <td className="px-4 py-3 text-slate-500 dark:text-slate-400">
                        {log.notes || '—'}
                      </td>
                      {onDelete && (
                        <td className="whitespace-nowrap px-4 py-3 text-right">
                          <button
                            type="button"
                            onClick={() => onDelete(log.id)}
                            className="rounded-lg p-1.5 text-slate-400 hover:bg-red-50 hover:text-red-600 dark:hover:bg-red-950/40 dark:hover:text-red-400"
                            aria-label="Excluir registro biométrico"
                          >
                            <Trash2 className="h-4 w-4" />
                          </button>
                        </td>
                      )}
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </Card>
      )}
    </div>
  );
}
