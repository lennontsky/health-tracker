import { useState } from 'react';
import { Link } from 'react-router-dom';
import {
  Activity as ActivityIcon,
  Calendar,
  Clock,
  Moon,
  Pencil,
  Pill,
  SlidersHorizontal,
  Smile,
  Sparkles,
  UtensilsCrossed,
  Cigarette,
  LayoutGrid,
} from 'lucide-react';
import type {
  DailyTimelineItem,
  CalendarFeedItem,
  PolaroidActivityPost,
  HomeWidgetId,
} from '@health-tracker/shared';
import { useDailySummary } from '../features/daily-summary/hooks/useDailySummary';
import { HomeMedicationsCard } from '../features/daily-summary/components/HomeMedicationsCard';
import { formatDateFull, formatRelative, formatTime, isPlannedTime } from '../lib/date';
import { formatAppointmentInterval } from '../features/appointments/utils/duration';
import { Card } from '../components/ui/Card';
import { Modal } from '../components/ui/Modal';
import { Button } from '../components/ui/Button';
import { MoodForm } from '../features/mood/components/MoodForm';
import { SymptomLogForm } from '../features/symptoms/components/SymptomLogForm';
import { MealForm } from '../features/meals/components/MealForm';
import { SleepForm } from '../features/sleep/components/SleepForm';
import { ActivityFormModal } from '../features/activities/components/ActivityFormModal';
import { SubstanceFormModal } from '../features/substances/components/SubstanceFormModal';
import { MedicationFormModal } from '../features/medications/components/MedicationFormModal';
import { AppointmentFormModal } from '../features/appointments/components/AppointmentFormModal';
import { EventFormModal } from '../components/calendar/EventFormModal';
import { CustomizeShortcutsModal } from '../components/dashboard/CustomizeShortcutsModal';
import { CustomizeHomeModal } from '../features/dashboard/components/CustomizeHomeModal';
import { useQuickShortcuts } from '../features/dashboard/hooks/useQuickShortcuts';
import { useHomePreferences } from '../features/dashboard/hooks/useHomePreferences';
import { HomeListsWidget } from '../features/lists/components/HomeListsWidget';
import { PhysicalActivityWidget } from '../components/home/PhysicalActivityWidget';
import { useTags, useDeleteEvent } from '../hooks/use-calendar';
import { DailyHabitsWidget } from '../features/habits/components/DailyHabitsWidget';
import { TodayMealPlanCard } from '../features/meals/components/TodayMealPlanCard';

type QuickModalType =
  | 'mood'
  | 'symptom'
  | 'meal'
  | 'activity'
  | 'physicalActivity'
  | 'sleep'
  | 'substance'
  | 'medication'
  | 'appointment'
  | 'event'
  | null;

export function HomePage() {
  const [activeModal, setActiveModal] = useState<QuickModalType>(null);
  const [retroactiveDate, setRetroactiveDate] = useState<Date | undefined>(undefined);
  const [editingActivity, setEditingActivity] = useState<CalendarFeedItem | null>(null);
  const [isCustomizeShortcutsOpen, setIsCustomizeShortcutsOpen] = useState(false);
  const [isCustomizeHomeOpen, setIsCustomizeHomeOpen] = useState(false);
  const [medicationScope, setMedicationScope] = useState<'mine' | 'family'>('mine');

  const { activeShortcutIds, activeShortcuts, saveShortcuts } = useQuickShortcuts();
  const {
    widgets,
    visibleWidgetIds,
    savePreferences,
    isSaving: isSavingHomePreferences,
  } = useHomePreferences();
  const { data: tags = [] } = useTags();
  const deleteEventMutation = useDeleteEvent();

  const exerciseTag = tags.find(
    (t) =>
      t.name
        .trim()
        .toLowerCase()
        .normalize('NFD')
        .replace(/[\u0300-\u036f]/g, '') === 'exercicio',
  );

  const { data, isLoading, isError } = useDailySummary(undefined, medicationScope);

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

  const isWideWidget = (id: HomeWidgetId) =>
    ['medications', 'habits', 'mealPlan', 'timeline', 'physicalActivity'].includes(id);

  const visibleContentWidgets = widgets.filter(
    (w) => w.id !== 'dailyOverview' && w.visible,
  );
  const hasWide = visibleContentWidgets.some((w) => isWideWidget(w.id));
  const hasCompact = visibleContentWidgets.some((w) => !isWideWidget(w.id));
  const isOverviewVisible = visibleWidgetIds.has('dailyOverview');
  const allHidden = !isOverviewVisible && visibleContentWidgets.length === 0;

  return (
    <div className="space-y-6">
      {/* Barra de Personalização Permanente da Home - Desktop, Tablet e Mobile */}
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-slate-200/80 bg-white p-3.5 shadow-xs dark:border-slate-800 dark:bg-slate-900">
        <div className="flex items-center gap-2.5">
          <div className="flex h-8 w-8 items-center justify-center rounded-xl bg-indigo-50 text-indigo-600 dark:bg-indigo-950/60 dark:text-indigo-400">
            <SlidersHorizontal className="h-4 w-4" />
          </div>
          <div>
            <h2 className="text-xs font-bold text-slate-800 dark:text-slate-100">
              Personalização da Home
            </h2>
            <p className="text-[11px] text-slate-500 dark:text-slate-400">
              Ajuste a ordem e quais seções (centro ou laterais) devem aparecer
            </p>
          </div>
        </div>

        <button
          type="button"
          onClick={() => setIsCustomizeHomeOpen(true)}
          title="Personalizar blocos da Home"
          aria-label="Personalizar blocos da Home"
          className="flex items-center gap-2 rounded-xl bg-indigo-600 px-3.5 py-2 text-xs font-bold text-white shadow-sm transition hover:bg-indigo-700 active:scale-95"
        >
          <SlidersHorizontal className="h-4 w-4" />
          <span>Personalizar Home</span>
        </button>
      </div>

      {/* 1. Resumo do Dia / Visão Diária */}
      {isOverviewVisible && (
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
          <div className="mt-3 flex flex-wrap items-center gap-3 self-start sm:mt-0 sm:self-auto">
            <button
              type="button"
              onClick={() => setIsCustomizeHomeOpen(true)}
              title="Personalizar blocos da Home"
              aria-label="Personalizar blocos da Home"
              className="flex items-center gap-2 rounded-xl bg-white px-3.5 py-2 text-xs font-bold text-indigo-700 shadow-md transition hover:bg-indigo-50 active:scale-95"
            >
              <SlidersHorizontal className="h-4 w-4 text-indigo-600" />
              <span>Personalizar Home</span>
            </button>
            <div className="rounded-xl bg-white/15 px-4 py-2 backdrop-blur-sm text-right">
              <span className="text-xs text-indigo-200">Registros hoje</span>
              <p className="text-2xl font-extrabold leading-none">
                {isLoading ? '...' : data?.totalLogs ?? 0}
              </p>
            </div>
          </div>
        </div>
      )}

      {isLoading && (
        <p className="text-sm text-slate-500">Carregando resumo do dia...</p>
      )}

      {isError && (
        <p className="text-sm text-red-600">Erro ao carregar os dados de hoje.</p>
      )}

      {/* Estado Vazio (quando todos os blocos foram ocultados) */}
      {allHidden && !isLoading && (
        <div className="flex flex-col items-center justify-center rounded-2xl border-2 border-dashed border-slate-200 bg-slate-50/50 py-16 text-center dark:border-slate-800 dark:bg-slate-900/50">
          <div className="mx-auto mb-3 flex h-12 w-12 items-center justify-center rounded-full bg-slate-100 text-slate-400 dark:bg-slate-800 dark:text-slate-500">
            <LayoutGrid className="h-6 w-6" />
          </div>
          <h3 className="text-base font-semibold text-slate-800 dark:text-slate-200">
            Todos os blocos estão ocultos
          </h3>
          <p className="mt-1 max-w-sm text-xs text-slate-500 dark:text-slate-400">
            Você ocultou todas as seções da sua tela inicial. Clique abaixo para escolher os blocos
            que deseja visualizar.
          </p>
          <Button
            className="mt-4"
            onClick={() => setIsCustomizeHomeOpen(true)}
          >
            Personalizar Home
          </Button>
        </div>
      )}

      {data && visibleContentWidgets.length > 0 && (
        <div className="grid grid-cols-1 gap-6 md:grid-cols-2 lg:grid-cols-3 grid-flow-row-dense items-start">
          {visibleContentWidgets.map((widget) => {
            const isWide = isWideWidget(widget.id);
            const colSpan = isWide
              ? hasCompact
                ? 'md:col-span-2 lg:col-span-2'
                : 'md:col-span-2 lg:col-span-3'
              : hasWide
              ? 'md:col-span-1 lg:col-span-1'
              : 'md:col-span-1 lg:col-span-1';

            switch (widget.id) {
              case 'medications':
                return (
                  <div key="medications" className={colSpan}>
                    <HomeMedicationsCard
                      summary={data}
                      scope={medicationScope}
                      onScopeChange={setMedicationScope}
                    />
                  </div>
                );

              case 'habits':
                return (
                  <div key="habits" className={colSpan}>
                    <DailyHabitsWidget />
                  </div>
                );

              case 'mealPlan':
                return (
                  <div key="mealPlan" className={colSpan}>
                    <TodayMealPlanCard />
                  </div>
                );

              case 'timeline':
                return (
                  <div key="timeline" className={colSpan}>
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
                              const isPlanned = item.isPlanned ?? isPlannedTime(item.timestamp);

                              return (
                                <div
                                  key={item.id}
                                  className={`relative flex items-start gap-3 transition-opacity ${
                                    isPlanned ? 'opacity-75' : ''
                                  }`}
                                >
                                  <div
                                    className={`absolute -left-6 mt-0.5 flex h-6 w-6 items-center justify-center rounded-full border bg-white dark:bg-slate-900 ${
                                      isPlanned
                                        ? 'border-dashed border-slate-300 text-slate-400 dark:border-slate-700 dark:text-slate-500'
                                        : `border-slate-200 dark:border-slate-700 ${iconConfig.color}`
                                    }`}
                                  >
                                    <Icon className="h-3.5 w-3.5" />
                                  </div>

                                  <div
                                    className={`flex-1 rounded-lg border p-3 transition ${
                                      isPlanned
                                        ? 'border-dashed border-slate-200 bg-slate-50/30 hover:bg-slate-50/60 dark:border-slate-800 dark:bg-slate-800/30 dark:hover:bg-slate-800/50'
                                        : 'border-slate-100 bg-slate-50/50 hover:bg-slate-50 dark:border-slate-800 dark:bg-slate-800/50 dark:hover:bg-slate-800'
                                    }`}
                                  >
                                    <div className="flex flex-wrap items-center justify-between gap-1">
                                      <div className="flex items-center gap-2">
                                        <span
                                          className={`text-sm font-semibold ${
                                            isPlanned
                                              ? 'text-slate-600 dark:text-slate-300'
                                              : 'text-slate-800 dark:text-slate-100'
                                          }`}
                                        >
                                          {item.title}
                                        </span>
                                        {isPlanned && (
                                          <span
                                            data-testid="timeline-planned-badge"
                                            className="rounded-full border border-slate-200 bg-slate-100 px-2 py-0.5 text-[10px] font-semibold text-slate-600 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-300"
                                          >
                                            Planejado
                                          </span>
                                        )}
                                      </div>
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
                );

              case 'physicalActivity':
                return (
                  <div key="physicalActivity" className={colSpan}>
                    <PhysicalActivityWidget
                      onOpenRetroactiveRegister={(dateStr) => {
                        setEditingActivity(null);
                        setRetroactiveDate(new Date(`${dateStr}T12:00:00`));
                        setActiveModal('physicalActivity');
                      }}
                      onOpenNewActivity={() => {
                        setEditingActivity(null);
                        setRetroactiveDate(undefined);
                        setActiveModal('physicalActivity');
                      }}
                      onEditActivity={(post: PolaroidActivityPost) => {
                        setRetroactiveDate(undefined);
                        setEditingActivity({
                          id: post.eventId,
                          type: 'event',
                          title: post.title,
                          description: post.description || null,
                          location: post.location || null,
                          startTime: post.startTime,
                          endTime: post.endTime,
                          isAllDay: post.isAllDay,
                          tagId: exerciseTag?.id || null,
                          tag: exerciseTag || null,
                          subjectId: post.subjectId || null,
                          activityCategoryId: post.activityCategoryId || null,
                          durationMinutes: post.durationMinutes || null,
                          photoUrl: post.photoUrl || null,
                          isRecurring: post.isRecurring,
                          recurrence: post.recurrence || null,
                          originalItem: {
                            id: post.eventId,
                            userId: post.userId,
                            subjectId: post.subjectId || null,
                            title: post.title,
                            description: post.description || null,
                            location: post.location || null,
                            startTime: post.startTime,
                            endTime: post.endTime,
                            isAllDay: post.isAllDay,
                            tagId: exerciseTag?.id || null,
                            activityCategoryId: post.activityCategoryId || null,
                            durationMinutes: post.durationMinutes || null,
                            photoUrl: post.photoUrl || null,
                            isRecurring: post.isRecurring,
                            recurrence: post.recurrence || null,
                            createdAt: post.createdAt,
                          },
                        });
                        setActiveModal('physicalActivity');
                      }}
                      onDeleteActivity={async (post: PolaroidActivityPost) => {
                        try {
                          await deleteEventMutation.mutateAsync(post.eventId);
                        } catch (err) {
                          console.error('Falha ao excluir treino:', err);
                        }
                      }}
                    />
                  </div>
                );

              case 'shortcuts':
                return (
                  <div key="shortcuts" className={colSpan}>
                    <Card>
                      <div className="mb-3 flex items-center justify-between">
                        <h2 className="text-sm font-semibold uppercase tracking-wide text-slate-500 dark:text-slate-400">
                          Atalhos Rápidos
                        </h2>
                        <button
                          type="button"
                          onClick={() => setIsCustomizeShortcutsOpen(true)}
                          title="Personalizar atalhos rápidos"
                          aria-label="Personalizar atalhos rápidos"
                          className="rounded-lg p-1.5 text-slate-400 transition hover:bg-slate-100 hover:text-slate-600 dark:hover:bg-slate-800 dark:hover:text-slate-200"
                        >
                          <Pencil className="h-4 w-4" />
                        </button>
                      </div>
                      <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-3 lg:grid-cols-1">
                        {activeShortcuts.map((shortcut) => {
                          const Icon = shortcut.icon;
                          return (
                            <button
                              key={shortcut.id}
                              type="button"
                              onClick={() => setActiveModal(shortcut.id)}
                              className={`flex items-center gap-3 rounded-xl border p-3 text-left transition ${shortcut.theme.card}`}
                            >
                              <div
                                className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-lg ${shortcut.theme.iconBg}`}
                              >
                                <Icon className="h-5 w-5" />
                              </div>
                              <div>
                                <span className={`text-sm font-semibold ${shortcut.theme.textLabel}`}>
                                  {shortcut.label}
                                </span>
                                <p className={`text-[11px] ${shortcut.theme.textDesc}`}>
                                  {shortcut.description}
                                </p>
                              </div>
                            </button>
                          );
                        })}
                      </div>
                      <div className="mt-3 pt-2.5 border-t border-slate-100 dark:border-slate-800">
                        <button
                          type="button"
                          onClick={() => setIsCustomizeHomeOpen(true)}
                          className="flex w-full items-center justify-center gap-1.5 rounded-lg py-1.5 text-xs font-medium text-slate-500 transition hover:bg-slate-100 hover:text-indigo-600 dark:text-slate-400 dark:hover:bg-slate-800 dark:hover:text-indigo-300"
                        >
                          <SlidersHorizontal className="h-3.5 w-3.5" />
                          <span>Personalizar blocos da Home</span>
                        </button>
                      </div>
                    </Card>
                  </div>
                );

              case 'appointments':
                return (
                  <div key="appointments" className={colSpan}>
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
                  </div>
                );

              case 'lists':
                return (
                  <div key="lists" className={colSpan}>
                    <HomeListsWidget />
                  </div>
                );

              default:
                return null;
            }
          })}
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

      <MedicationFormModal
        open={activeModal === 'medication'}
        onClose={() => setActiveModal(null)}
      />

      <AppointmentFormModal
        open={activeModal === 'appointment'}
        onClose={() => setActiveModal(null)}
      />

      <EventFormModal
        open={activeModal === 'event'}
        onClose={() => setActiveModal(null)}
      />

      <EventFormModal
        open={activeModal === 'physicalActivity'}
        onClose={() => {
          setActiveModal(null);
          setRetroactiveDate(undefined);
          setEditingActivity(null);
        }}
        initialDate={retroactiveDate}
        initialTagId={exerciseTag?.id}
        itemToEdit={editingActivity}
      />

      <CustomizeShortcutsModal
        open={isCustomizeShortcutsOpen}
        onClose={() => setIsCustomizeShortcutsOpen(false)}
        currentShortcuts={activeShortcutIds}
        onSave={saveShortcuts}
      />

      <CustomizeHomeModal
        open={isCustomizeHomeOpen}
        onClose={() => setIsCustomizeHomeOpen(false)}
        currentWidgets={widgets}
        onSave={savePreferences}
        isSaving={isSavingHomePreferences}
      />
    </div>
  );
}
