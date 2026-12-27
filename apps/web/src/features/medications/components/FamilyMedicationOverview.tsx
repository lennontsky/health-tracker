import { useState } from 'react';
import {
  AlertCircle,
  Check,
  CheckCircle2,
  Pill,
  User,
  Users,
} from 'lucide-react';
import type { FamilyMemberMedicationStatus } from '@health-tracker/shared';
import { useFamilyMedicationsOverview } from '../hooks/useFamilyMedicationsOverview';
import { useCreateMedicationLog } from '../hooks/useMedications';
import { Card } from '../../../components/ui/Card';
import { Button } from '../../../components/ui/Button';
import {
  resolveEffectOrigin,
  useCinematicEffects,
} from '../../../contexts/CinematicEffectsContext';

export function FamilyMedicationOverview() {
  const { data, isLoading, isError } = useFamilyMedicationsOverview();
  const createMedicationLog = useCreateMedicationLog();
  const { triggerEffect, triggerCelebrationSalvo } = useCinematicEffects();
  const [justLoggedMedId, setJustLoggedMedId] = useState<string | null>(null);

  function handleTake(
    medId: string,
    subjectId: string,
    event?: React.MouseEvent<HTMLButtonElement>,
  ) {
    const origin = resolveEffectOrigin(event);
    const member = data?.members.find((m) => m.subjectId === subjectId);
    const med = member?.medications.find((item) => item.id === medId);
    const willCompleteAllMember = Boolean(
      member &&
        med &&
        !med.isAsNeeded &&
        !member.allCompleted &&
        member.totalDosesExpected > 0 &&
        member.totalDosesTaken + 1 >= member.totalDosesExpected,
    );

    setJustLoggedMedId(medId);
    createMedicationLog.mutate(
      {
        medicationId: medId,
        subjectId,
      },
      {
        onSuccess: () => {
          if (willCompleteAllMember) {
            triggerCelebrationSalvo();
          } else {
            triggerEffect('confetti', origin);
          }
        },
        onSettled: () => {
          setTimeout(() => setJustLoggedMedId(null), 1000);
        },
      },
    );
  }

  if (isLoading) {
    return (
      <Card>
        <p className="text-sm text-slate-500 dark:text-slate-400">
          Carregando visão familiar de medicamentos...
        </p>
      </Card>
    );
  }

  if (isError || !data) {
    return (
      <Card>
        <p className="text-sm text-red-600 dark:text-red-400">
          Erro ao carregar a visão familiar de medicamentos.
        </p>
      </Card>
    );
  }

  if (data.members.length === 0) {
    return (
      <Card>
        <div className="flex flex-col items-center justify-center p-6 text-center">
          <Users className="mb-2 h-10 w-10 text-slate-400 dark:text-slate-500" />
          <h3 className="text-sm font-semibold text-slate-700 dark:text-slate-200">
            Nenhum membro encontrado na família
          </h3>
          <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
            Cadastre membros e dependentes nas Configurações da Família para acompanhar seus medicamentos aqui.
          </p>
        </div>
      </Card>
    );
  }

  return (
    <div className="space-y-4">
      <div className="flex flex-col gap-1 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h2 className="text-base font-semibold text-slate-800 dark:text-slate-100">
            Adesão Diária da Família
          </h2>
          <p className="text-xs text-slate-500 dark:text-slate-400">
            Acompanhe o cumprimento de medicamentos de cada membro e dependente hoje
          </p>
        </div>
        <span className="self-start rounded-full bg-slate-100 px-3 py-1 text-xs font-medium text-slate-600 dark:bg-slate-800 dark:text-slate-300 sm:self-auto">
          {data.members.length} perfil(is) na família
        </span>
      </div>

      <div className="grid gap-4 md:grid-cols-2">
        {data.members.map((member) => (
          <MemberOverviewCard
            key={member.subjectId}
            member={member}
            onTake={handleTake}
            isLoggingMedId={justLoggedMedId}
            isPending={createMedicationLog.isPending}
          />
        ))}
      </div>
    </div>
  );
}

interface MemberOverviewCardProps {
  member: FamilyMemberMedicationStatus;
  onTake: (
    medId: string,
    subjectId: string,
    event?: React.MouseEvent<HTMLButtonElement>,
  ) => void;
  isLoggingMedId: string | null;
  isPending: boolean;
}

function MemberOverviewCard({
  member,
  onTake,
  isLoggingMedId,
  isPending,
}: MemberOverviewCardProps) {
  const percentage =
    member.totalDosesExpected > 0
      ? Math.min(100, Math.round((member.totalDosesTaken / member.totalDosesExpected) * 100))
      : 100;

  const typeConfig = {
    member: {
      label: 'Membro',
      icon: <User className="h-3.5 w-3.5" />,
      badgeClass:
        'border-indigo-200 bg-indigo-50 text-indigo-700 dark:border-indigo-800/40 dark:bg-indigo-950/40 dark:text-indigo-300',
    },
    child: {
      label: 'Criança',
      icon: <span aria-hidden="true">👶</span>,
      badgeClass:
        'border-sky-200 bg-sky-50 text-sky-700 dark:border-sky-800/40 dark:bg-sky-950/40 dark:text-sky-300',
    },
    pet: {
      label: 'Pet',
      icon: <span aria-hidden="true">🐾</span>,
      badgeClass:
        'border-amber-200 bg-amber-50 text-amber-700 dark:border-amber-800/40 dark:bg-amber-950/40 dark:text-amber-300',
    },
  }[member.subjectType];

  return (
    <Card className="flex flex-col justify-between space-y-4">
      <div className="space-y-3">
        {/* Header do Cartão */}
        <div className="flex items-start justify-between gap-2">
          <div className="flex items-center gap-2.5">
            <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-slate-100 font-semibold text-slate-700 dark:bg-slate-800 dark:text-slate-200">
              {member.subjectType === 'pet' ? (
                '🐾'
              ) : member.subjectType === 'child' ? (
                '👶'
              ) : (
                member.subjectName.slice(0, 2).toUpperCase()
              )}
            </div>
            <div>
              <h3 className="text-sm font-semibold text-slate-800 dark:text-slate-100">
                {member.subjectName}
              </h3>
              <span
                className={`mt-0.5 inline-flex items-center gap-1 rounded-full border px-2 py-0.5 text-[11px] font-medium ${typeConfig.badgeClass}`}
              >
                {typeConfig.icon}
                <span>{typeConfig.label}</span>
              </span>
            </div>
          </div>

          <div>
            {member.totalDosesExpected === 0 ? (
              <span className="inline-flex items-center gap-1 rounded-full border border-emerald-200 bg-emerald-50 px-2.5 py-0.5 text-xs font-medium text-emerald-700 dark:border-emerald-800/40 dark:bg-emerald-950/40 dark:text-emerald-300">
                <CheckCircle2 className="h-3.5 w-3.5" />
                Em dia
              </span>
            ) : member.allCompleted ? (
              <span className="inline-flex items-center gap-1 rounded-full border border-emerald-200 bg-emerald-50 px-2.5 py-0.5 text-xs font-semibold text-emerald-700 dark:border-emerald-800/40 dark:bg-emerald-950/40 dark:text-emerald-300">
                <CheckCircle2 className="h-3.5 w-3.5" />
                100% Concluído
              </span>
            ) : (
              <span className="inline-flex items-center rounded-full border border-amber-200 bg-amber-50 px-2.5 py-0.5 text-xs font-semibold text-amber-700 dark:border-amber-800/40 dark:bg-amber-950/40 dark:text-amber-300">
                {member.totalDosesTaken}/{member.totalDosesExpected} tomadas
              </span>
            )}
          </div>
        </div>

        {/* Barra de Progresso Diário */}
        {member.totalDosesExpected > 0 && (
          <div className="space-y-1">
            <div className="flex justify-between text-xs text-slate-500 dark:text-slate-400">
              <span>Progresso de hoje</span>
              <span className="font-semibold text-slate-700 dark:text-slate-300">
                {percentage}%
              </span>
            </div>
            <div className="h-2 w-full overflow-hidden rounded-full bg-slate-100 dark:bg-slate-800">
              <div
                className="h-full bg-emerald-500 transition-all duration-300"
                style={{ width: `${percentage}%` }}
              />
            </div>
          </div>
        )}

        {/* Lista de Medicamentos */}
        {member.medications.length === 0 ? (
          <div className="rounded-xl border border-dashed border-slate-200 p-3 text-center text-xs text-slate-500 dark:border-slate-800 dark:text-slate-400">
            Nenhum medicamento ativo cadastrado.
          </div>
        ) : (
          <div className="space-y-3">
            {/* Medicamentos de Rotina */}
            {member.medications.filter((m) => !m.isAsNeeded).length > 0 && (
              <div className="space-y-2">
                {member.medications
                  .filter((m) => !m.isAsNeeded)
                  .map((med) => {
                    const isLogging = isPending && isLoggingMedId === med.id;
                    return (
                      <div
                        key={med.id}
                        className="flex items-center justify-between rounded-xl border border-slate-100 bg-slate-50/60 p-2.5 dark:border-slate-800 dark:bg-slate-800/50"
                      >
                        <div className="flex items-center gap-2">
                          <div className="flex h-7 w-7 shrink-0 items-center justify-center rounded-lg bg-emerald-50 text-emerald-600 dark:bg-emerald-950/60 dark:text-emerald-400">
                            <Pill className="h-3.5 w-3.5" />
                          </div>
                          <div>
                            <p className="text-xs font-semibold text-slate-800 dark:text-slate-200">
                              {med.name}
                            </p>
                            <p className="text-[11px] text-slate-500 dark:text-slate-400">
                              {med.dosage} · {med.scheduledTime} ({med.dosesTaken}/{med.dosesPerDay})
                            </p>
                          </div>
                        </div>

                        <div className="flex items-center gap-2">
                          {med.isCompleted ? (
                            <span className="inline-flex items-center gap-1 rounded-md bg-emerald-100 px-2 py-0.5 text-[11px] font-medium text-emerald-800 dark:bg-emerald-950 dark:text-emerald-300">
                              <Check className="h-3 w-3" />
                              Concluído
                            </span>
                          ) : (
                            <Button
                              onClick={(e) => onTake(med.id, member.subjectId, e)}
                              disabled={isPending}
                              className="flex items-center gap-1 px-2.5 py-1 text-xs"
                            >
                              <Check className="h-3 w-3" />
                              {isLogging ? 'Salvando...' : 'Tomar'}
                            </Button>
                          )}
                        </div>
                      </div>
                    );
                  })}
              </div>
            )}

            {/* Medicamentos de Crise / SOS */}
            {member.medications.filter((m) => m.isAsNeeded).length > 0 && (
              <div className="pt-1">
                <p className="mb-1.5 text-[11px] font-semibold uppercase tracking-wider text-amber-600 dark:text-amber-400">
                  Uso em crise / Resgate (Sob demanda)
                </p>
                <div className="space-y-1.5">
                  {member.medications
                    .filter((m) => m.isAsNeeded)
                    .map((med) => {
                      const isLogging = isPending && isLoggingMedId === med.id;
                      return (
                        <div
                          key={med.id}
                          className="flex items-center justify-between rounded-xl border border-amber-100 bg-amber-50/40 p-2.5 dark:border-amber-950/40 dark:bg-amber-950/20"
                        >
                          <div className="flex items-center gap-2">
                            <div className="flex h-7 w-7 shrink-0 items-center justify-center rounded-lg bg-amber-100 text-amber-700 dark:bg-amber-950/80 dark:text-amber-300">
                              <AlertCircle className="h-3.5 w-3.5" />
                            </div>
                            <div>
                              <div className="flex items-center gap-1.5">
                                <p className="text-xs font-semibold text-slate-800 dark:text-slate-200">
                                  {med.name}
                                </p>
                                {med.dosesTaken > 0 && (
                                  <span className="inline-flex items-center rounded-full bg-emerald-100 px-1.5 py-0.2 text-[10px] font-medium text-emerald-800 dark:bg-emerald-950 dark:text-emerald-300">
                                    {med.dosesTaken} tomada{med.dosesTaken > 1 ? 's' : ''}
                                  </span>
                                )}
                              </div>
                              <p className="text-[11px] text-slate-500 dark:text-slate-400">
                                {med.dosage} · Uso sob demanda
                              </p>
                            </div>
                          </div>

                          <Button
                            variant="secondary"
                            onClick={(e) => onTake(med.id, member.subjectId, e)}
                            disabled={isPending}
                            className="flex items-center gap-1 px-2.5 py-1 text-xs text-amber-800 hover:bg-amber-100 dark:text-amber-300 dark:hover:bg-amber-900/40"
                          >
                            <Check className="h-3 w-3" />
                            {isLogging ? 'Salvando...' : 'Registrar dose'}
                          </Button>
                        </div>
                      );
                    })}
                </div>
              </div>
            )}
          </div>
        )}
      </div>
    </Card>
  );
}
