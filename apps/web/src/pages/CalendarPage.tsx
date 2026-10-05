import { useState, useMemo } from 'react';
import {
  addMonths,
  subMonths,
  addWeeks,
  subWeeks,
  startOfMonth,
  endOfMonth,
  startOfWeek,
  endOfWeek,
} from 'date-fns';
import { ptBR } from 'date-fns/locale';
import { PageHeader } from '../components/layout/PageHeader';
import { CalendarHeader } from '../components/calendar/CalendarHeader';
import { MonthView } from '../components/calendar/MonthView';
import { WeekView } from '../components/calendar/WeekView';
import { EventFormModal } from '../components/calendar/EventFormModal';
import { EventDetailPopover } from '../components/calendar/EventDetailPopover';
import { useCalendarFeed } from '../hooks/use-calendar';
import type { CalendarFeedItem } from '@health-tracker/shared';

export function CalendarPage() {
  const [currentDate, setCurrentDate] = useState<Date>(new Date());
  const [viewMode, setViewMode] = useState<'month' | 'week'>('month');

  // Modal de formulário
  const [formModalOpen, setFormModalOpen] = useState(false);
  const [itemToEdit, setItemToEdit] = useState<CalendarFeedItem | null>(null);
  const [duplicateItem, setDuplicateItem] = useState<CalendarFeedItem | null>(null);
  const [initialSlotStart, setInitialSlotStart] = useState<string | undefined>(undefined);
  const [initialSlotEnd, setInitialSlotEnd] = useState<string | undefined>(undefined);
  const [initialSlotDate, setInitialSlotDate] = useState<Date | undefined>(undefined);

  // Modal/Popover de detalhes
  const [selectedItem, setSelectedItem] = useState<CalendarFeedItem | null>(null);
  const [detailOpen, setDetailOpen] = useState(false);

  // Intervalo de busca do feed
  const queryInterval = useMemo(() => {
    if (viewMode === 'month') {
      const monthStart = startOfMonth(currentDate);
      const monthEnd = endOfMonth(monthStart);
      const start = startOfWeek(monthStart, { locale: ptBR });
      const end = endOfWeek(monthEnd, { locale: ptBR });
      return {
        startDate: start.toISOString(),
        endDate: end.toISOString(),
      };
    } else {
      const start = startOfWeek(currentDate, { locale: ptBR });
      const end = endOfWeek(currentDate, { locale: ptBR });
      return {
        startDate: start.toISOString(),
        endDate: end.toISOString(),
      };
    }
  }, [currentDate, viewMode]);

  const { data: feedItems = [], isLoading } = useCalendarFeed(queryInterval);

  // Navegação
  const handlePrev = () => {
    if (viewMode === 'month') {
      setCurrentDate((prev) => subMonths(prev, 1));
    } else {
      setCurrentDate((prev) => subWeeks(prev, 1));
    }
  };

  const handleNext = () => {
    if (viewMode === 'month') {
      setCurrentDate((prev) => addMonths(prev, 1));
    } else {
      setCurrentDate((prev) => addWeeks(prev, 1));
    }
  };

  const handleToday = () => {
    setCurrentDate(new Date());
  };

  // Abertura de formulário ao clicar em um dia no mês
  const handleSelectDay = (day: Date) => {
    setInitialSlotDate(day);
    setInitialSlotStart(undefined);
    setInitialSlotEnd(undefined);
    setItemToEdit(null);
    setDuplicateItem(null);
    setFormModalOpen(true);
  };

  // Abertura de formulário ao clicar em um slot de horário na semana
  const handleSelectTimeSlot = (day: Date, hour: number) => {
    const start = new Date(day);
    start.setHours(hour, 0, 0, 0);
    const end = new Date(day);
    end.setHours(hour + 1, 0, 0, 0);

    setInitialSlotDate(day);
    setInitialSlotStart(start.toISOString());
    setInitialSlotEnd(end.toISOString());
    setItemToEdit(null);
    setDuplicateItem(null);
    setFormModalOpen(true);
  };

  // Abertura do botão genérico "Novo Evento"
  const handleNewEvent = () => {
    setInitialSlotDate(new Date());
    setInitialSlotStart(undefined);
    setInitialSlotEnd(undefined);
    setItemToEdit(null);
    setDuplicateItem(null);
    setFormModalOpen(true);
  };

  // Abertura de detalhes ao clicar no card de evento/consulta
  const handleSelectItem = (item: CalendarFeedItem) => {
    setSelectedItem(item);
    setDetailOpen(true);
  };

  // Transição de Detalhes -> Edição
  const handleEditFromDetail = (item: CalendarFeedItem) => {
    setDuplicateItem(null);
    setItemToEdit(item);
    setFormModalOpen(true);
  };

  // Transição de Detalhes -> Duplicação
  const handleDuplicateFromDetail = (item: CalendarFeedItem) => {
    setItemToEdit(null);
    setDuplicateItem(item);
    setFormModalOpen(true);
  };

  return (
    <div>
      <PageHeader
        title="Calendário"
        description="Organize seus compromissos, rotinas e consultas médicas em uma visão unificada"
      />

      <CalendarHeader
        currentDate={currentDate}
        viewMode={viewMode}
        onViewModeChange={setViewMode}
        onNavigatePrev={handlePrev}
        onNavigateNext={handleNext}
        onNavigateToday={handleToday}
        onNewEvent={handleNewEvent}
      />

      {isLoading ? (
        <div className="flex h-64 items-center justify-center rounded-xl border border-slate-200 bg-white dark:border-slate-800 dark:bg-slate-900">
          <p className="text-sm font-medium text-slate-400">Carregando calendário...</p>
        </div>
      ) : viewMode === 'month' ? (
        <MonthView
          currentDate={currentDate}
          feedItems={feedItems}
          onSelectDay={handleSelectDay}
          onSelectItem={handleSelectItem}
        />
      ) : (
        <WeekView
          currentDate={currentDate}
          feedItems={feedItems}
          onSelectTimeSlot={handleSelectTimeSlot}
          onSelectItem={handleSelectItem}
        />
      )}

      {/* Modal de criação e edição */}
      <EventFormModal
        open={formModalOpen}
        onClose={() => {
          setFormModalOpen(false);
          setDuplicateItem(null);
          setItemToEdit(null);
        }}
        initialDate={initialSlotDate}
        initialStartTime={initialSlotStart}
        initialEndTime={initialSlotEnd}
        itemToEdit={itemToEdit}
        duplicateItem={duplicateItem}
      />

      {/* Popover / Modal de detalhes */}
      <EventDetailPopover
        item={selectedItem}
        open={detailOpen}
        onClose={() => setDetailOpen(false)}
        onEditEvent={handleEditFromDetail}
        onDuplicate={handleDuplicateFromDetail}
      />
    </div>
  );
}
