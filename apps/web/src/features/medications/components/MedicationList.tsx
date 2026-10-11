import { useMemo, useState } from 'react';
import { isToday, parseISO } from 'date-fns';
import { Check, Pencil, Plus, Trash2 } from 'lucide-react';
import type { Medication } from '@health-tracker/shared';
import {
  useCreateMedicationLog,
  useDeleteMedication,
  useMedicationLogs,
  useMedications,
} from '../hooks/useMedications';
import { Card } from '../../../components/ui/Card';
import { Button } from '../../../components/ui/Button';
import { MedicationFormModal } from './MedicationFormModal';

export function MedicationList() {
  const { data: medications, isLoading, isError } = useMedications();
  const { data: medicationLogs } = useMedicationLogs();
  const deleteMedication = useDeleteMedication();
  const createMedicationLog = useCreateMedicationLog();
  const [formOpen, setFormOpen] = useState(false);
  const [editingMedication, setEditingMedication] = useState<Medication | null>(null);
  const [justLoggedId, setJustLoggedId] = useState<string | null>(null);

  const todayTakenCountByMedId = useMemo(() => {
    const map = new Map<string, number>();
    if (!medicationLogs) return map;
    for (const log of medicationLogs) {
      if (isToday(parseISO(log.takenAt))) {
        map.set(log.medicationId, (map.get(log.medicationId) ?? 0) + 1);
      }
    }
    return map;
  }, [medicationLogs]);

  function handleLogTaken(medicationId: string) {
    createMedicationLog.mutate(
      { medicationId },
      {
        onSuccess: () => {
          setJustLoggedId(medicationId);
          setTimeout(() => setJustLoggedId(null), 2000);
        },
      },
    );
  }

  return (
    <div>
      <div className="mb-3 flex items-center justify-between">
        <h2 className="text-sm font-semibold uppercase tracking-wide text-slate-500 dark:text-slate-400">
          Meus medicamentos
        </h2>
        <Button variant="secondary" onClick={() => setFormOpen(true)}>
          <Plus className="h-4 w-4" />
          Novo
        </Button>
      </div>

      {isLoading && <p className="text-sm text-slate-500 dark:text-slate-400">Carregando...</p>}
      {isError && <p className="text-sm text-red-600 dark:text-red-400">Erro ao carregar medicamentos.</p>}
      {medications && medications.length === 0 && (
        <p className="text-sm text-slate-500 dark:text-slate-400">Nenhum medicamento cadastrado ainda.</p>
      )}

      <ul className="space-y-3">
        {medications?.map((medication) => {
          const takenCount = todayTakenCountByMedId.get(medication.id) ?? 0;
          const isCompleted = takenCount >= medication.dosesPerDay;

          return (
            <li key={medication.id}>
              <Card className="flex items-center justify-between gap-3">
                <div>
                  <p className="text-sm font-semibold text-slate-800 dark:text-slate-100">{medication.name}</p>
                  <p className="text-xs text-slate-500 dark:text-slate-400">
                    {medication.dosage} · horário recomendado: {medication.scheduledTime}
                  </p>
                </div>

                <div className="flex shrink-0 items-center gap-2">
                  {isCompleted ? (
                    <span className="inline-flex items-center gap-1 rounded-md bg-emerald-100 px-2 py-0.5 text-[11px] font-medium text-emerald-800 dark:bg-emerald-950 dark:text-emerald-300">
                      <Check className="h-3 w-3" />
                      Concluído
                    </span>
                  ) : (
                    <Button
                      variant={justLoggedId === medication.id ? 'secondary' : 'primary'}
                      onClick={() => handleLogTaken(medication.id)}
                      disabled={createMedicationLog.isPending}
                    >
                      {justLoggedId === medication.id ? (
                        <Check className="h-4 w-4" />
                      ) : (
                        'Tomei agora'
                      )}
                    </Button>
                  )}
                  <button
                    type="button"
                    onClick={() => setEditingMedication(medication)}
                    className="rounded-lg p-2 text-slate-400 hover:bg-indigo-50 hover:text-indigo-600 dark:hover:bg-indigo-950/40 dark:hover:text-indigo-400"
                    aria-label="Editar medicamento"
                  >
                    <Pencil className="h-4 w-4" />
                  </button>
                  <button
                    type="button"
                    onClick={() => deleteMedication.mutate(medication.id)}
                    className="rounded-lg p-2 text-slate-400 hover:bg-red-50 hover:text-red-600 dark:hover:bg-red-950/40 dark:hover:text-red-400"
                    aria-label="Remover medicamento"
                  >
                    <Trash2 className="h-4 w-4" />
                  </button>
                </div>
              </Card>
            </li>
          );
        })}
      </ul>

      <MedicationFormModal
        open={formOpen || Boolean(editingMedication)}
        onClose={() => {
          setFormOpen(false);
          setEditingMedication(null);
        }}
        medication={editingMedication}
      />
    </div>
  );
}
