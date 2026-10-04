import { useState } from 'react';
import { Link } from 'react-router-dom';
import {
  Activity as ActivityIcon,
  Calendar,
  Check,
  CheckCircle2,
  Clock,
  Moon,
  Pill,
  Smile,
  Sparkles,
  UtensilsCrossed,
  Cigarette,
  User,
} from 'lucide-react';
import type { DailyTimelineItem, PendingMedication } from '@health-tracker/shared';
import { useDailySummary } from '../features/daily-summary/hooks/useDailySummary';
import { useCreateMedicationLog } from '../features/medications/hooks/useMedications';
import { formatDateFull, formatRelative, formatTime } from '../lib/date';
import { formatAppointmentInterval } from '../features/appointments/utils/duration';
import { Card } from '../components/ui/Card';
import { Button } from '../components/ui/Button';
import { Modal } from '../components/ui/Modal';
import { MoodForm } from '../features/mood/components/MoodForm';
import { SymptomLogForm } from '../features/symptoms/components/SymptomLogForm';
import { MealForm } from '../features/meals/components/MealForm';
import { SleepForm } from '../features/sleep/components/SleepForm';
import { ActivityFormModal } from '../features/activities/components/ActivityFormModal';
import { SubstanceFormModal } from '../features/substances/components/SubstanceFormModal';
import { HomeListsWidget } from '../features/lists/components/HomeListsWidget';


type QuickModalType = 'mood' | 'symptom' | 'meal' | 'activity' | 'sleep' | 'substance' | null;

export function HomePage() {
  const [activeModal, setActiveModal] = useState<QuickModalType>(null);
  const [justLoggedMedId, setJustLoggedMedId] = useState<string | null>(null);
  const [medicationScope, setMedicationScope] = useState<'mine' | 'family'>('mine');

  const { data, isLoading, isError } = useDailySummary(undefined, medicationScope);
  const createMedicationLog = useCreateMedicationLog();

  function handleTakeMedication(med: PendingMedication) {
    setJustLoggedMedId(med.id);
    createMedicationLog.mutate(
      {
        medicationId: med.id,
        subjectId: med.subjectId ?? undefined,
      },
      {
        onSettled: () => {
          setTimeout(() => setJustLoggedMedId(null), 1000);
        },
      },
    );
  }

  function renderPatientBadge(med: PendingMedication) {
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

  const timelineIconMap: Record<
    DailyTimelineItem['type'],
    { icon: typeof Smile; color: string; bg: string }
  > = {
    mood: { icon: Smile, color: 'text-indigo-600', bg: 'bg-indigo-50 border-indigo-200' },
    medication: { icon: Pill, color: 'text-emerald-600', bg: 'bg-emerald-50 border-emerald-200' },
    symptom: { icon: ActivityIcon, color: 'text-rose-600', bg: 'bg-rose-50 border-rose-200' },
    sleep: { icon: Moon, color: 'text-sky-600', bg: 'bg-sky-50 border-sky-200' },
    meal: { icon: UtensilsCrossed, color: 'text-amber-600', bg: 'bg-amber-50 border-amber-200' },
    activity: { icon: Sparkles, color: 'text-purple-600', bg: 'bg-purple-50 border-purple-200' },
    substance: { icon: Cigarette, color: 'text-violet-600', bg: 'bg-violet-50 border-violet-200' },
  };

  return (
    <div className="space-y-6">
      {/* 1. Resumo do Dia */}
      <div className="flex flex-col gap-2 rounded-2xl bg-gradient-to-r from-indigo-600 via-indigo-700 to-purple-700 p-6 text-white shadow-md sm:flex-row sm:items-center sm:justify-between">
        <div>
          <span className="text-xs font-semibold uppercase tracking-wider text-indigo-200">
            Visão Diária
          </span>
          <h1 className="text-2xl font-bold sm:text-3xl">{formatDateFull()}</h1>
          <p className="mt-1 text-sm text-indigo-100">
            Acompanhe sua rotina e registre seu bem-estar hoje
          </p>
        </div>
        <div className="mt-2 flex items-center gap-3 self-start rounded-xl bg-white/15 px-4 py-3 backdrop-blur-sm sm:mt-0 sm:self-auto">
          <div className="text-right">
            <span className="text-xs text-indigo-200">Registros hoje</span>
            <p className="text-2xl font-extrabold leading-none">
              {isLoading ? '...' : data?.totalLogs ?? 0}
            </p>
          </div>
        </div>
      </div>

      {isLoading && (
        <p className="text-sm text-slate-500">Carregando resumo do dia...</p>
      )}

      {isError && (
        <p className="text-sm text-red-600">Erro ao carregar os dados de hoje.</p>
      )}

      {data && (
        <div className="grid gap-6 lg:grid-cols-3">
          {/* Coluna Principal: Medicamentos Pendentes & Timeline (2 colunas) */}
          <div className="space-y-6 lg:col-span-2">
            {/* 2. Medicamentos Pendentes do Dia */}
            <Card>
              <div className="mb-4 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                <div className="flex items-center gap-2">
                  <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-emerald-50 text-emerald-600 dark:bg-emerald-950/60 dark:text-emerald-400">
                    <Pill className="h-4 w-4" />
                  </div>
                  <div>
                    <h2 className="text-base font-semibold text-slate-800 dark:text-slate-100">
                      Medicamentos do Dia
                    </h2>
                    <p className="text-xs text-slate-500 dark:text-slate-400">
                      {data.pendingMedications.length === 0
                        ? 'Todos os horários foram cumpridos'
                        : `${data.pendingMedications.length} pendente(s) para hoje`}
                    </p>
                  </div>
                </div>

                <div className="flex items-center gap-2 self-start sm:self-auto">
                  <div className="inline-flex rounded-lg border border-slate-200 bg-slate-100 p-0.5 text-xs dark:border-slate-800 dark:bg-slate-800">
                    <button
                      type="button"
                      onClick={() => setMedicationScope('mine')}
                      className={`rounded-md px-2.5 py-1 font-medium transition-colors ${
                        medicationScope === 'mine'
                          ? 'bg-white text-slate-800 shadow-sm dark:bg-slate-900 dark:text-slate-100'
                          : 'text-slate-500 hover:text-slate-800 dark:text-slate-400 dark:hover:text-slate-200'
                      }`}
                    >
                      Apenas meus
                    </button>
                    <button
                      type="button"
                      onClick={() => setMedicationScope('family')}
                      className={`rounded-md px-2.5 py-1 font-medium transition-colors ${
                        medicationScope === 'family'
                          ? 'bg-white text-slate-800 shadow-sm dark:bg-slate-900 dark:text-slate-100'
                          : 'text-slate-500 hover:text-slate-800 dark:text-slate-400 dark:hover:text-slate-200'
                      }`}
                    >
                      Toda a família
                    </button>
                  </div>

                  <Link
                    to="/medicamentos"
                    className="text-xs font-medium text-indigo-600 hover:text-indigo-700 dark:text-indigo-400 dark:hover:text-indigo-300 pl-1"
                  >
                    Gerenciar &rarr;
                  </Link>
                </div>
              </div>

              {data.pendingMedications.length === 0 ? (
                <div className="flex items-center gap-3 rounded-lg border border-emerald-100 bg-emerald-50/60 p-4 text-emerald-800 dark:border-emerald-900/40 dark:bg-emerald-950/30 dark:text-emerald-300">
                  <CheckCircle2 className="h-5 w-5 shrink-0 text-emerald-600 dark:text-emerald-400" />
                  <div>
                    <p className="text-sm font-medium">
                      Parabéns! Todos os medicamentos de hoje foram tomados.
                    </p>
                    <p className="text-xs text-emerald-600 dark:text-emerald-400">
                      {medicationScope === 'family'
                        ? 'Nenhuma tomada pendente para toda a família.'
                        : 'Nenhuma tomada pendente para o seu perfil.'}
                    </p>
                  </div>
                </div>
              ) : (
                <div className="divide-y divide-slate-100 dark:divide-slate-800">
                  {data.pendingMedications.map((med) => {
                    const isLogging =
                      createMedicationLog.isPending && justLoggedMedId === med.id;
                    return (
                      <div
                        key={med.id}
                        className="flex items-center justify-between py-3 first:pt-0 last:pb-0"
                      >
                        <div className="flex items-center gap-3">
                          <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-slate-100 text-slate-600 dark:bg-slate-800 dark:text-slate-300">
                            <Clock className="h-5 w-5" />
                          </div>
                          <div>
                            <div className="flex items-center gap-2 flex-wrap">
                              <p className="text-sm font-semibold text-slate-800 dark:text-slate-100">
                                {med.name}
                              </p>
                              {renderPatientBadge(med)}
                            </div>
                            <p className="text-xs text-slate-500 dark:text-slate-400">
                              {med.dosage} · Horário base: {med.scheduledTime}
                              {med.dosesPerDay > 1 && (
                                <span className="ml-2 inline-flex items-center rounded-full bg-emerald-100 px-2 py-0.5 text-[10px] font-medium text-emerald-800 dark:bg-emerald-950 dark:text-emerald-300">
                                  {med.dosesTaken}/{med.dosesPerDay} doses
                                </span>
                              )}
                            </p>
                          </div>
                        </div>

                        <Button
                          onClick={() => handleTakeMedication(med)}
                          disabled={createMedicationLog.isPending}
                          className="flex items-center gap-1.5 px-3 py-1.5 text-xs"
                        >
                          <Check className="h-3.5 w-3.5" />
                          {isLogging ? 'Salvando...' : 'Tomar'}
                        </Button>
                      </div>
                    );
                  })}
                </div>
              )}
            </Card>

            {/* 3. Feed do Dia (Timeline Cronológica) */}
            <Card>
              <div className="mb-4 flex items-center justify-between">
                <div>
                  <h2 className="text-base font-semibold text-slate-800 dark:text-slate-100">
                    Linha do Tempo de Hoje
                  </h2>
                  <p className="text-xs text-slate-500 dark:text-slate-400">
                    Atividades e registros organizados por horário
                  </p>
                </div>
                <span className="rounded-full bg-slate-100 px-2.5 py-0.5 text-xs font-medium text-slate-600 dark:bg-slate-800 dark:text-slate-300">
                  {data.timeline.length} evento(s)
                </span>
              </div>

              {data.timeline.length === 0 ? (
                <div className="py-8 text-center">
                  <div className="mx-auto mb-3 flex h-12 w-12 items-center justify-center rounded-full bg-slate-100 text-slate-400 dark:bg-slate-800 dark:text-slate-500">
                    <Clock className="h-6 w-6" />
                  </div>
                  <p className="text-sm font-medium text-slate-700 dark:text-slate-300">
                    Nenhum registro feito hoje ainda.
                  </p>
                  <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
                    Use os atalhos rápidos acima para registrar seu humor, refeições ou atividades!
                  </p>
                </div>
              ) : (
                <div className="relative pl-6 before:absolute before:bottom-3 before:left-[11px] before:top-3 before:w-0.5 before:bg-slate-200 dark:before:bg-slate-800">
                  <div className="space-y-4">
                    {data.timeline.map((item) => {
                      const iconConfig =
                        timelineIconMap[item.type] ?? timelineIconMap.mood;
                      const Icon = iconConfig.icon;

                      return (
                        <div key={item.id} className="relative flex items-start gap-3">
                          <div
                            className={`absolute -left-6 mt-0.5 flex h-6 w-6 items-center justify-center rounded-full border border-slate-200 bg-white dark:border-slate-700 dark:bg-slate-900 ${iconConfig.color}`}
                          >
                            <Icon className="h-3.5 w-3.5" />
                          </div>

                          <div className="flex-1 rounded-lg border border-slate-100 bg-slate-50/50 p-3 transition hover:bg-slate-50 dark:border-slate-800 dark:bg-slate-800/50 dark:hover:bg-slate-800">
                            <div className="flex flex-wrap items-center justify-between gap-1">
                              <span className="text-sm font-semibold text-slate-800 dark:text-slate-100">
                                {item.title}
                              </span>
                              <div className="flex items-center gap-2">
                                {item.badge && (
                                  <span
                                    className="rounded-full px-2 py-0.5 text-[10px] font-semibold text-white"
                                    style={{
                                      backgroundColor: item.badgeColor ?? '#64748b',
                                    }}
                                  >
                                    {item.badge}
                                  </span>
                                )}
                                <span className="text-xs font-mono text-slate-400 dark:text-slate-500">
                                  {formatTime(item.timestamp)}
                                </span>
                              </div>
                            </div>
                            {item.description && (
                              <p className="mt-1 text-xs text-slate-600 dark:text-slate-300">
                                {item.description}
                              </p>
                            )}
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </div>
              )}
            </Card>
          </div>

          {/* Coluna Lateral: Atalhos Rápidos & Destaque Próxima Consulta */}
          <div className="space-y-6">
            {/* Atalhos Rápidos */}
            <Card>
              <h2 className="mb-3 text-sm font-semibold uppercase tracking-wide text-slate-500 dark:text-slate-400">
                Atalhos Rápidos
              </h2>
              <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-3 lg:grid-cols-1">
                <button
                  type="button"
                  onClick={() => setActiveModal('mood')}
                  className="flex items-center gap-3 rounded-xl border border-indigo-100 bg-indigo-50/50 p-3 text-left transition hover:border-indigo-300 hover:bg-indigo-50 dark:border-indigo-900/40 dark:bg-indigo-950/20 dark:hover:border-indigo-800 dark:hover:bg-indigo-950/40"
                >
                  <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-indigo-600 text-white dark:bg-indigo-600">
                    <Smile className="h-5 w-5" />
                  </div>
                  <div>
                    <span className="text-sm font-semibold text-indigo-950 dark:text-indigo-200">
                      + Humor
                    </span>
                    <p className="text-[11px] text-indigo-600 dark:text-indigo-400">Escala clínica</p>
                  </div>
                </button>

                <button
                  type="button"
                  onClick={() => setActiveModal('symptom')}
                  className="flex items-center gap-3 rounded-xl border border-rose-100 bg-rose-50/50 p-3 text-left transition hover:border-rose-300 hover:bg-rose-50 dark:border-rose-900/40 dark:bg-rose-950/20 dark:hover:border-rose-800 dark:hover:bg-rose-950/40"
                >
                  <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-rose-600 text-white dark:bg-rose-600">
                    <ActivityIcon className="h-5 w-5" />
                  </div>
                  <div>
                    <span className="text-sm font-semibold text-rose-950 dark:text-rose-200">
                      + Sintoma
                    </span>
                    <p className="text-[11px] text-rose-600 dark:text-rose-400">Intensidade 1 a 5</p>
                  </div>
                </button>

                <button
                  type="button"
                  onClick={() => setActiveModal('meal')}
                  className="flex items-center gap-3 rounded-xl border border-amber-100 bg-amber-50/50 p-3 text-left transition hover:border-amber-300 hover:bg-amber-50 dark:border-amber-900/40 dark:bg-amber-950/20 dark:hover:border-amber-800 dark:hover:bg-amber-950/40"
                >
                  <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-amber-600 text-white dark:bg-amber-600">
                    <UtensilsCrossed className="h-5 w-5" />
                  </div>
                  <div>
                    <span className="text-sm font-semibold text-amber-950 dark:text-amber-200">
                      + Refeição
                    </span>
                    <p className="text-[11px] text-amber-600 dark:text-amber-400">Foto e descrição</p>
                  </div>
                </button>

                <button
                  type="button"
                  onClick={() => setActiveModal('activity')}
                  className="flex items-center gap-3 rounded-xl border border-purple-100 bg-purple-50/50 p-3 text-left transition hover:border-purple-300 hover:bg-purple-50 dark:border-purple-900/40 dark:bg-purple-950/20 dark:hover:border-purple-800 dark:hover:bg-purple-950/40"
                >
                  <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-purple-600 text-white dark:bg-purple-600">
                    <Sparkles className="h-5 w-5" />
                  </div>
                  <div>
                    <span className="text-sm font-semibold text-purple-950 dark:text-purple-200">
                      + Atividade
                    </span>
                    <p className="text-[11px] text-purple-600 dark:text-purple-400">Evento e impacto</p>
                  </div>
                </button>

                <button
                  type="button"
                  onClick={() => setActiveModal('sleep')}
                  className="flex items-center gap-3 rounded-xl border border-sky-100 bg-sky-50/50 p-3 text-left transition hover:border-sky-300 hover:bg-sky-50 dark:border-sky-900/40 dark:bg-sky-950/20 dark:hover:border-sky-800 dark:hover:bg-sky-950/40"
                >
                  <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-sky-600 text-white dark:bg-sky-600">
                    <Moon className="h-5 w-5" />
                  </div>
                  <div>
                    <span className="text-sm font-semibold text-sky-950 dark:text-sky-200">
                      + Sono
                    </span>
                    <p className="text-[11px] text-sky-600 dark:text-sky-400">Início e qualidade</p>
                  </div>
                </button>

                <button
                  type="button"
                  onClick={() => setActiveModal('substance')}
                  className="flex items-center gap-3 rounded-xl border border-violet-100 bg-violet-50/50 p-3 text-left transition hover:border-violet-300 hover:bg-violet-50 dark:border-violet-900/40 dark:bg-violet-950/20 dark:hover:border-violet-800 dark:hover:bg-violet-950/40"
                >
                  <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-violet-600 text-white dark:bg-violet-600">
                    <Cigarette className="h-5 w-5" />
                  </div>
                  <div>
                    <span className="text-sm font-semibold text-violet-950 dark:text-violet-200">
                      + Substância
                    </span>
                    <p className="text-[11px] text-violet-600 dark:text-violet-400">Café, álcool, etc</p>
                  </div>
                </button>
              </div>
            </Card>

            {/* Destaque de Próxima Consulta */}
            <Card>
              <div className="mb-3 flex items-center justify-between">
                <h2 className="text-sm font-semibold uppercase tracking-wide text-slate-500 dark:text-slate-400">
                  Próxima Consulta
                </h2>
                <Link
                  to="/consultas"
                  className="text-xs font-medium text-indigo-600 hover:text-indigo-700 dark:text-indigo-400 dark:hover:text-indigo-300"
                >
                  Ver todas &rarr;
                </Link>
              </div>

              {data.upcomingAppointment ? (
                <div className="rounded-xl border border-indigo-100 bg-indigo-50/40 p-4 dark:border-indigo-900/40 dark:bg-indigo-950/20">
                  <div className="flex items-center gap-2 text-indigo-700 dark:text-indigo-300">
                    <Calendar className="h-4 w-4" />
                    <span className="text-xs font-semibold">
                      {formatRelative(data.upcomingAppointment.appointmentAt)}
                    </span>
                  </div>
                  <h3 className="mt-2 text-base font-bold text-slate-800 dark:text-slate-100">
                    {data.upcomingAppointment.specialty}
                  </h3>
                  <p className="text-sm text-slate-600 dark:text-slate-300">
                    Dr(a). {data.upcomingAppointment.professionalName}
                  </p>
                  <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
                    {formatAppointmentInterval(
                      data.upcomingAppointment.appointmentAt,
                      data.upcomingAppointment.endTime,
                    )}
                  </p>

                  {data.upcomingAppointment.preNotes && (
                    <div className="mt-3 rounded-lg border border-indigo-50 bg-white p-2.5 text-xs text-slate-600 dark:border-slate-800 dark:bg-slate-900 dark:text-slate-300">
                      <p className="mb-0.5 font-semibold text-slate-700 dark:text-slate-200">
                        Anotações pré-consulta:
                      </p>
                      <p className="line-clamp-2">
                        {data.upcomingAppointment.preNotes}
                      </p>
                    </div>
                  )}
                </div>
              ) : (
                <div className="py-5 text-center text-slate-400 dark:text-slate-500">
                  <Calendar className="mx-auto mb-2 h-6 w-6 opacity-40" />
                  <p className="text-xs">Nenhuma consulta agendada.</p>
                  <Link
                    to="/consultas"
                    className="mt-2 inline-block text-xs font-medium text-indigo-600 hover:underline dark:text-indigo-400"
                  >
                    Agendar consulta
                  </Link>
                </div>
              )}
            </Card>

            {/* Módulo de Listas Personalizadas */}
            <HomeListsWidget />
          </div>
        </div>
      )}


      {/* Modais Rápidos */}
      <Modal
        open={activeModal === 'mood'}
        onClose={() => setActiveModal(null)}
        title="Registrar Humor"
      >
        <MoodForm unstyled onSuccess={() => setActiveModal(null)} />
      </Modal>

      <Modal
        open={activeModal === 'symptom'}
        onClose={() => setActiveModal(null)}
        title="Registrar Sintoma"
      >
        <SymptomLogForm unstyled onSuccess={() => setActiveModal(null)} />
      </Modal>

      <Modal
        open={activeModal === 'meal'}
        onClose={() => setActiveModal(null)}
        title="Registrar Refeição"
      >
        <MealForm unstyled onSuccess={() => setActiveModal(null)} />
      </Modal>

      <ActivityFormModal
        open={activeModal === 'activity'}
        onClose={() => setActiveModal(null)}
      />

      <Modal
        open={activeModal === 'sleep'}
        onClose={() => setActiveModal(null)}
        title="Registrar Sono"
      >
        <SleepForm unstyled onSuccess={() => setActiveModal(null)} />
      </Modal>

      <SubstanceFormModal
        open={activeModal === 'substance'}
        onClose={() => setActiveModal(null)}
      />
    </div>
  );
}



