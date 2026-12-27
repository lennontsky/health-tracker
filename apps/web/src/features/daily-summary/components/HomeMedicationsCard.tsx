import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { AlertCircle, Check, CheckCircle2, Clock, Pill, User } from 'lucide-react';
import type {
  DailySummaryResponse,
  FamilyMemberMedicationItem,
  PendingMedication,
} from '@health-tracker/shared';
import { Card } from '../../../components/ui/Card';
import { Button } from '../../../components/ui/Button';
import { useCreateMedicationLog } from '../../medications/hooks/useMedications';
import { useFamilyMedicationsOverview } from '../../medications/hooks/useFamilyMedicationsOverview';
import { FamilyMemberNavigator } from './FamilyMemberNavigator';
import {
  resolveEffectOrigin,
  useCinematicEffects,
} from '../../../contexts/CinematicEffectsContext';

export type MedicationScope = 'mine' | 'family';

type HomeMedicationsCardProps = {
  summary: Pick<DailySummaryResponse, 'pendingMedications' | 'completedMedications'> & {
    asNeededMedications?: PendingMedication[];
  };
  scope: MedicationScope;
  onScopeChange: (scope: MedicationScope) => void;
};

function DosesCounter({ taken, perDay }: { taken: number; perDay: number }) {
  if (perDay <= 1) return null;
  return (
    <span className="ml-2 inline-flex items-center rounded-full bg-emerald-100 px-2 py-0.5 text-[10px] font-medium text-emerald-800 dark:bg-emerald-950 dark:text-emerald-300">
      {taken}/{perDay} doses
    </span>
  );
}

function CompletedBadge() {
  return (
    <span className="inline-flex items-center gap-1 rounded-full bg-emerald-100 px-2 py-0.5 text-xs font-medium text-emerald-800 dark:bg-emerald-950 dark:text-emerald-300">
      <Check className="h-3 w-3" aria-hidden="true" /> Concluído
    </span>
  );
}

function PatientBadge({ med }: { med: PendingMedication }) {
  if (!med.subjectName) return null;

  if (med.subjectType === 'pet') {
    return (
      <span className="inline-flex items-center gap-1 rounded-full border border-amber-200 bg-amber-50 px-2 py-0.5 text-[11px] font-medium text-amber-700 dark:border-amber-800/40 dark:bg-amber-950/40 dark:text-amber-300">
        <span aria-hidden="true">🐾</span>
        <span>{med.subjectName}</span>
      </span>
    );
  }

  if (med.subjectType === 'child') {
    return (
      <span className="inline-flex items-center gap-1 rounded-full border border-sky-200 bg-sky-50 px-2 py-0.5 text-[11px] font-medium text-sky-700 dark:border-sky-800/40 dark:bg-sky-950/40 dark:text-sky-300">
        <span aria-hidden="true">👶</span>
        <span>{med.subjectName}</span>
      </span>
    );
  }

  return (
    <span className="inline-flex items-center gap-1 rounded-full border border-indigo-200 bg-indigo-50 px-2 py-0.5 text-[11px] font-medium text-indigo-700 dark:border-indigo-800/40 dark:bg-indigo-950/40 dark:text-indigo-300">
      <User className="h-3 w-3" />
      <span>{med.subjectName}</span>
    </span>
  );
}

function AllDoneMessage({ detail }: { detail: string }) {
  return (
    <div className="flex items-center gap-3 rounded-lg border border-emerald-100 bg-emerald-50/60 p-4 text-emerald-800 dark:border-emerald-900/40 dark:bg-emerald-950/30 dark:text-emerald-300">
      <CheckCircle2 className="h-5 w-5 shrink-0 text-emerald-600 dark:text-emerald-400" />
      <div>
        <p className="text-sm font-medium">Parabéns! Todos os medicamentos de hoje foram tomados.</p>
        <p className="text-xs text-emerald-600 dark:text-emerald-400">{detail}</p>
      </div>
    </div>
  );
}

/* ------------------------------------------------------------------ */
/* Escopo "Apenas meus": pendentes com ação + concluídos tachados      */
/* ------------------------------------------------------------------ */

function MineMedicationList({
  pending,
  completed,
  asNeeded = [],
}: {
  pending: PendingMedication[];
  completed: PendingMedication[];
  asNeeded?: PendingMedication[];
}) {
  const createMedicationLog = useCreateMedicationLog();
  const { triggerEffect, triggerCelebrationSalvo } = useCinematicEffects();
  const [justLoggedMedId, setJustLoggedMedId] = useState<string | null>(null);

  function handleTake(
    med: PendingMedication,
    event?: React.MouseEvent<HTMLButtonElement>,
  ) {
    const origin = resolveEffectOrigin(event);
    const isRoutinePending = pending.some((p) => p.id === med.id);
    const remainingRoutineDoses = pending.reduce(
      (sum, p) => sum + Math.max(0, p.dosesPerDay - p.dosesTaken),
      0,
    );

    setJustLoggedMedId(med.id);
    createMedicationLog.mutate(
      { medicationId: med.id, subjectId: med.subjectId ?? undefined },
      {
        onSuccess: () => {
          if (isRoutinePending && remainingRoutineDoses === 1) {
            triggerCelebrationSalvo();
          } else {
            triggerEffect('confetti', origin);
          }
        },
        onSettled: () => setTimeout(() => setJustLoggedMedId(null), 1000),
      },
    );
  }

  if (pending.length === 0 && completed.length === 0 && asNeeded.length === 0) {
    return (
      <p className="py-4 text-center text-sm text-slate-500 dark:text-slate-400">
        Nenhum medicamento agendado para hoje.
      </p>
    );
  }

  return (
    <div className="space-y-3">
      {pending.length === 0 && <AllDoneMessage detail="Nenhuma tomada pendente para o seu perfil." />}

      {(pending.length > 0 || completed.length > 0) && (
        <ul className="divide-y divide-slate-100 dark:divide-slate-800">
          {pending.map((med) => {
            const isLogging = createMedicationLog.isPending && justLoggedMedId === med.id;
            return (
              <li key={med.id} className="flex items-center justify-between py-3 first:pt-0 last:pb-0">
                <div className="flex items-center gap-3">
                  <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-slate-100 text-slate-600 dark:bg-slate-800 dark:text-slate-300">
                    <Clock className="h-5 w-5" />
                  </div>
                  <div>
                    <div className="flex flex-wrap items-center gap-2">
                      <p className="text-sm font-semibold text-slate-800 dark:text-slate-100">{med.name}</p>
                      <PatientBadge med={med} />
                    </div>
                    <p className="text-xs text-slate-500 dark:text-slate-400">
                      {med.dosage} · Horário base: {med.scheduledTime}
                      <DosesCounter taken={med.dosesTaken} perDay={med.dosesPerDay} />
                    </p>
                  </div>
                </div>

                <Button
                  onClick={(e) => handleTake(med, e)}
                  disabled={createMedicationLog.isPending}
                  className="flex items-center gap-1.5 px-3 py-1.5 text-xs"
                >
                  <Check className="h-3.5 w-3.5" />
                  {isLogging ? 'Salvando...' : 'Tomei agora'}
                </Button>
              </li>
            );
          })}

          {completed.map((med) => (
            <li
              key={med.id}
              data-testid="completed-medication"
              className="flex items-center justify-between py-3 opacity-60 first:pt-0 last:pb-0"
            >
              <div className="flex items-center gap-3">
                <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-emerald-50 text-emerald-600 dark:bg-emerald-950/60 dark:text-emerald-400">
                  <Check className="h-5 w-5" aria-hidden="true" />
                </div>
                <div>
                  <p className="text-sm font-semibold text-slate-800 line-through dark:text-slate-100">{med.name}</p>
                  <p className="text-xs text-slate-500 line-through dark:text-slate-400">
                    {med.dosage} · Horário base: {med.scheduledTime}
                  </p>
                </div>
              </div>
              <CompletedBadge />
            </li>
          ))}
        </ul>
      )}

      {asNeeded.length > 0 && (
        <div className="pt-3 border-t border-slate-100 dark:border-slate-800">
          <p className="mb-2 text-xs font-semibold uppercase tracking-wider text-amber-600 dark:text-amber-400">
            Medicamentos de Crise / SOS
          </p>
          <ul className="divide-y divide-slate-100 dark:divide-slate-800">
            {asNeeded.map((med) => {
              const isLogging = createMedicationLog.isPending && justLoggedMedId === med.id;
              return (
                <li key={med.id} className="flex items-center justify-between py-2.5 first:pt-0 last:pb-0">
                  <div className="flex items-center gap-3">
                    <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-amber-50 text-amber-600 dark:bg-amber-950/60 dark:text-amber-400">
                      <AlertCircle className="h-4 w-4" />
                    </div>
                    <div>
                      <div className="flex flex-wrap items-center gap-2">
                        <p className="text-sm font-semibold text-slate-800 dark:text-slate-100">{med.name}</p>
                        <PatientBadge med={med} />
                        {med.dosesTaken > 0 && (
                          <span className="inline-flex items-center rounded-full bg-emerald-100 px-2 py-0.5 text-[10px] font-medium text-emerald-800 dark:bg-emerald-950 dark:text-emerald-300">
                            {med.dosesTaken} tomada{med.dosesTaken > 1 ? 's' : ''} hoje
                          </span>
                        )}
                      </div>
                      <p className="text-xs text-slate-500 dark:text-slate-400">
                        {med.dosage} · Uso sob demanda
                      </p>
                    </div>
                  </div>

                  <Button
                    onClick={(e) => handleTake(med, e)}
                    disabled={createMedicationLog.isPending}
                    variant="secondary"
                    className="flex items-center gap-1.5 px-3 py-1.5 text-xs text-amber-700 hover:bg-amber-50 dark:text-amber-300 dark:hover:bg-amber-950/40"
                  >
                    <Check className="h-3.5 w-3.5" />
                    {isLogging ? 'Salvando...' : 'Tomei agora'}
                  </Button>
                </li>
              );
            })}
          </ul>
        </div>
      )}
    </div>
  );
}

/* ------------------------------------------------------------------ */
/* Escopo "Toda a família": navegação por familiar, somente leitura    */
/* ------------------------------------------------------------------ */

function FamilyMedicationList() {
  // Só é montado no escopo "Toda a família", então a query só dispara quando necessário.
  const { data, isLoading, isError } = useFamilyMedicationsOverview();
  const [activeIndex, setActiveIndex] = useState(0);

  const subjects = data?.members ?? [];

  // Se a lista de familiares mudar e o índice ficar inválido, volta ao primeiro.
  useEffect(() => {
    if (activeIndex >= subjects.length) setActiveIndex(0);
  }, [subjects.length, activeIndex]);

  if (isLoading) {
    return <p className="py-4 text-sm text-slate-500 dark:text-slate-400">Carregando medicamentos da família...</p>;
  }

  if (isError) {
    return <p className="py-4 text-sm text-red-600">Erro ao carregar os medicamentos da família.</p>;
  }

  if (subjects.length === 0) {
    return (
      <p className="py-4 text-center text-sm text-slate-500 dark:text-slate-400">
        Nenhum familiar encontrado.
      </p>
    );
  }

  const active = subjects[Math.min(activeIndex, subjects.length - 1)];
  const meds: FamilyMemberMedicationItem[] = active.medications;
  const routineMeds = meds.filter((m) => !m.isAsNeeded);
  const sosMeds = meds.filter((m) => m.isAsNeeded);

  return (
    <div className="space-y-3">
      <FamilyMemberNavigator subjects={subjects} activeIndex={activeIndex} onChange={setActiveIndex} />

      {routineMeds.length === 0 ? (
        <p className="py-4 text-center text-sm text-slate-500 dark:text-slate-400">
          {sosMeds.length > 0
            ? `Nenhum medicamento de rotina agendado para ${active.subjectName} hoje.`
            : `Nenhum medicamento agendado para ${active.subjectName} hoje.`}
        </p>
      ) : (
        <ul className="divide-y divide-slate-100 dark:divide-slate-800" aria-label={`Medicamentos de ${active.subjectName}`}>
          {routineMeds.map((med) => (
            <li
              key={med.id}
              data-testid="family-medication"
              className="flex items-center justify-between py-3 first:pt-0 last:pb-0"
            >
              <div className="flex items-center gap-3">
                <div
                  className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-full ${
                    med.isCompleted
                      ? 'bg-emerald-50 text-emerald-600 dark:bg-emerald-950/60 dark:text-emerald-400'
                      : 'bg-slate-100 text-slate-600 dark:bg-slate-800 dark:text-slate-300'
                  }`}
                >
                  {med.isCompleted ? <Check className="h-5 w-5" /> : <Clock className="h-5 w-5" />}
                </div>
                <div>
                  <p className="text-sm font-semibold text-slate-800 dark:text-slate-100">{med.name}</p>
                  <p className="text-xs text-slate-500 dark:text-slate-400">
                    {med.dosage} · Horário base: {med.scheduledTime}
                    <span className="ml-2 inline-flex items-center rounded-full bg-slate-100 px-2 py-0.5 text-[10px] font-medium text-slate-700 dark:bg-slate-800 dark:text-slate-300">
                      {med.dosesTaken}/{med.dosesPerDay} doses
                    </span>
                  </p>
                </div>
              </div>

              {med.isCompleted ? (
                <CompletedBadge />
              ) : (
                <span className="text-xs font-medium text-slate-400 dark:text-slate-500">Pendente</span>
              )}
            </li>
          ))}
        </ul>
      )}

      {sosMeds.length > 0 && (
        <div className="pt-3 border-t border-slate-100 dark:border-slate-800">
          <p className="mb-2 text-xs font-semibold uppercase tracking-wider text-amber-600 dark:text-amber-400">
            Medicamentos de Crise / SOS
          </p>
          <ul className="divide-y divide-slate-100 dark:divide-slate-800">
            {sosMeds.map((med) => (
              <li
                key={med.id}
                data-testid="family-sos-medication"
                className="flex items-center justify-between py-2.5 first:pt-0 last:pb-0"
              >
                <div className="flex items-center gap-3">
                  <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-amber-50 text-amber-600 dark:bg-amber-950/60 dark:text-amber-400">
                    <AlertCircle className="h-4 w-4" />
                  </div>
                  <div>
                    <div className="flex flex-wrap items-center gap-2">
                      <p className="text-sm font-semibold text-slate-800 dark:text-slate-100">{med.name}</p>
                      {med.dosesTaken > 0 ? (
                        <span className="inline-flex items-center rounded-full bg-emerald-100 px-2 py-0.5 text-[10px] font-medium text-emerald-800 dark:bg-emerald-950 dark:text-emerald-300">
                          {med.dosesTaken} tomada{med.dosesTaken > 1 ? 's' : ''} hoje
                        </span>
                      ) : (
                        <span className="inline-flex items-center rounded-full bg-slate-100 px-2 py-0.5 text-[10px] font-medium text-slate-600 dark:bg-slate-800 dark:text-slate-400">
                          Nenhuma tomada hoje
                        </span>
                      )}
                    </div>
                    <p className="text-xs text-slate-500 dark:text-slate-400">
                      {med.dosage} · Uso sob demanda
                    </p>
                  </div>
                </div>
              </li>
            ))}
          </ul>
        </div>
      )}
    </div>
  );
}

/* ------------------------------------------------------------------ */

export function HomeMedicationsCard({ summary, scope, onScopeChange }: HomeMedicationsCardProps) {
  const pendingCount = summary.pendingMedications.length;

  const scopeButtonClass = (value: MedicationScope) =>
    `rounded-md px-2.5 py-1 font-medium transition-colors ${
      scope === value
        ? 'bg-white text-slate-800 shadow-sm dark:bg-slate-900 dark:text-slate-100'
        : 'text-slate-500 hover:text-slate-800 dark:text-slate-400 dark:hover:text-slate-200'
    }`;

  return (
    <Card>
      <div className="mb-4 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex items-center gap-2">
          <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-emerald-50 text-emerald-600 dark:bg-emerald-950/60 dark:text-emerald-400">
            <Pill className="h-4 w-4" />
          </div>
          <div>
            <h2 className="text-base font-semibold text-slate-800 dark:text-slate-100">Medicamentos do Dia</h2>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              {scope === 'family'
                ? 'Acompanhe o progresso de cada familiar'
                : pendingCount === 0
                  ? 'Todos os horários foram cumpridos'
                  : `${pendingCount} pendente(s) para hoje`}
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2 self-start sm:self-auto">
          <div className="inline-flex rounded-lg border border-slate-200 bg-slate-100 p-0.5 text-xs dark:border-slate-800 dark:bg-slate-800">
            <button type="button" onClick={() => onScopeChange('mine')} className={scopeButtonClass('mine')}>
              Apenas meus
            </button>
            <button type="button" onClick={() => onScopeChange('family')} className={scopeButtonClass('family')}>
              Toda a família
            </button>
          </div>

          <Link
            to="/medicamentos"
            className="pl-1 text-xs font-medium text-indigo-600 hover:text-indigo-700 dark:text-indigo-400 dark:hover:text-indigo-300"
          >
            Gerenciar &rarr;
          </Link>
        </div>
      </div>

      {scope === 'family' ? (
        <FamilyMedicationList />
      ) : (
        <MineMedicationList
          pending={summary.pendingMedications}
          completed={summary.completedMedications ?? []}
          asNeeded={summary.asNeededMedications ?? []}
        />
      )}
    </Card>
  );
}
