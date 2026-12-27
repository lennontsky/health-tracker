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
import {
  resolveEffectOrigin,
  useCinematicEffects,
} from '../../../contexts/CinematicEffectsContext';

export function MedicationList() {
  const { data: medications, isLoading, isError } = useMedications();
  const { data: medicationLogs } = useMedicationLogs();
  const deleteMedication = useDeleteMedication();
  const createMedicationLog = useCreateMedicationLog();
  const { triggerEffect, triggerCelebrationSalvo } = useCinematicEffects();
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

  function handleLogTaken(medicationId: string, event?: React.MouseEvent<HTMLButtonElement>) {
    const origin = resolveEffectOrigin(event);
    const targetMed = medications?.find((m) => m.id === medicationId);
    const isRoutine = Boolean(targetMed && !targetMed.isAsNeeded);
    const remainingRoutineDoses = (medications ?? [])
      .filter((m) => !m.isAsNeeded)
      .reduce((sum, m) => {
        const taken = todayTakenCountByMedId.get(m.id) ?? 0;
        return sum + Math.max(0, m.dosesPerDay - taken);
      }, 0);

    createMedicationLog.mutate(
      { medicationId },
      {
        onSuccess: () => {
          setJustLoggedId(medicationId);
          setTimeout(() => setJustLoggedId(null), 2000);
          if (isRoutine && remainingRoutineDoses === 1) {
            triggerCelebrationSalvo();
          } else {
            triggerEffect('confetti', origin);
          }
        },
      },
    );
  }

  const routineMedications = useMemo(() => {
    return medications?.filter((m) => !m.isAsNeeded) ?? [];
  }, [medications]);

  const asNeededMedications = useMemo(() => {
    return medications?.filter((m) => m.isAsNeeded) ?? [];
  }, [medications]);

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

      {routineMedications.length > 0 && (
        <div className="space-y-2">
          {asNeededMedications.length > 0 && (
            <h3 className="text-xs font-semibold uppercase tracking-wider text-slate-400 dark:text-slate-500 pt-1">
              Uso contínuo / Rotina
            </h3>
          )}
          <ul className="space-y-3">
            {routineMedications.map((medication) => {
              const takenCount = todayTakenCountByMedId.get(medication.id) ?? 0;
              const isCompleted = takenCount >= medication.dosesPerDay;

              return (
                <li key={medication.id}>
                  <Card className="flex items-center justify-between gap-3">
                    <div>
                      <div className="flex flex-wrap items-center gap-2">
                        <p className="text-sm font-semibold text-slate-800 dark:text-slate-100">{medication.name}</p>
                        <span className="inline-flex items-center rounded-full bg-slate-100 px-2 py-0.5 text-[10px] font-medium text-slate-700 dark:bg-slate-800 dark:text-slate-300">
                          {takenCount}/{medication.dosesPerDay} doses
                        </span>
                      </div>
                      <p className="text-xs text-slate-500 dark:text-slate-400">
                        {medication.dosage} · {medication.dosesPerDay}x ao dia · horário recomendado: {medication.scheduledTime}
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
                          onClick={(e) => handleLogTaken(medication.id, e)}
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
        </div>
      )}

      {asNeededMedications.length > 0 && (
        <div className="mt-5 space-y-2">
          <h3 className="text-xs font-semibold uppercase tracking-wider text-amber-600 dark:text-amber-400 pt-1">
            Uso em crise / SOS (Sob demanda)
          </h3>
          <ul className="space-y-3">
            {asNeededMedications.map((medication) => {
              const takenCount = todayTakenCountByMedId.get(medication.id) ?? 0;

              return (
                <li key={medication.id}>
                  <Card className="flex items-center justify-between gap-3 border-amber-100 dark:border-amber-950/30">
                    <div>
                      <div className="flex flex-wrap items-center gap-2">
                        <p className="text-sm font-semibold text-slate-800 dark:text-slate-100">{medication.name}</p>
                        <span className="inline-flex items-center gap-1 rounded-full border border-amber-200 bg-amber-50 px-2 py-0.5 text-[10px] font-medium text-amber-700 dark:border-amber-800/40 dark:bg-amber-950/40 dark:text-amber-300">
                          SOS / Crise
                        </span>
                        {takenCount > 0 && (
                          <span className="inline-flex items-center rounded-full bg-emerald-100 px-2 py-0.5 text-[10px] font-medium text-emerald-800 dark:bg-emerald-950 dark:text-emerald-300">
                            {takenCount} dose{takenCount > 1 ? 's' : ''} hoje
                          </span>
                        )}
                      </div>
                      <p className="text-xs text-slate-500 dark:text-slate-400">
                        {medication.dosage} · Uso sob demanda
                      </p>
                    </div>

                    <div className="flex shrink-0 items-center gap-2">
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
        </div>
      )}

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
