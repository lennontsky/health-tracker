import React, { useState } from 'react';
import { CycleLog } from '@health-tracker/shared';
import { Droplet } from 'lucide-react';
import { useCycleLogs, useCyclePredictions } from '../features/cycle/hooks/useCycle';
import { CycleStatsWidget } from '../features/cycle/components/CycleStatsWidget';
import { CycleCalendarView } from '../features/cycle/components/CycleCalendarView';
import { CycleHistoryList } from '../features/cycle/components/CycleHistoryList';
import { CycleDayLogModal } from '../features/cycle/components/CycleDayLogModal';

export const CyclePage: React.FC = () => {
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [selectedDate, setSelectedDate] = useState(() => {
    const now = new Date();
    const y = now.getFullYear();
    const m = String(now.getMonth() + 1).padStart(2, '0');
    const d = String(now.getDate()).padStart(2, '0');
    return `${y}-${m}-${d}`;
  });
  const [selectedLog, setSelectedLog] = useState<CycleLog | null>(null);

  const { data: logs = [] } = useCycleLogs();
  const { data: prediction, isLoading: isLoadingPrediction } = useCyclePredictions();

  const handleOpenTodayModal = () => {
    const now = new Date();
    const todayStr = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}-${String(
      now.getDate(),
    ).padStart(2, '0')}`;
    const todayLog = logs.find((l) => l.date === todayStr) ?? null;

    setSelectedDate(todayStr);
    setSelectedLog(todayLog);
    setIsModalOpen(true);
  };

  const handleSelectCalendarDate = (dateStr: string, log?: CycleLog) => {
    setSelectedDate(dateStr);
    setSelectedLog(log ?? null);
    setIsModalOpen(true);
  };

  const handleEditLog = (log: CycleLog) => {
    setSelectedDate(log.date);
    setSelectedLog(log);
    setIsModalOpen(true);
  };

  return (
    <div className="max-w-5xl mx-auto px-4 sm:px-6 py-6 sm:py-8 space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2.5">
            <span className="p-2.5 rounded-2xl bg-rose-100 dark:bg-rose-950/40 text-rose-600 dark:text-rose-400">
              <Droplet className="w-6 h-6 fill-current" />
            </span>
            <div>
              <h1 className="text-2xl font-bold text-slate-900 dark:text-white">
                Ciclo Menstrual
              </h1>
              <p className="text-sm text-slate-500 dark:text-slate-400">
                Acompanhamento de fluxo, sintomas e fases com privacidade 100% local
              </p>
            </div>
          </div>
        </div>
      </div>

      {/* Widget de Estatísticas & Previsão */}
      <CycleStatsWidget
        prediction={prediction}
        isLoading={isLoadingPrediction}
        onOpenLogModal={handleOpenTodayModal}
      />

      {/* Grid: Calendário e Histórico */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <div className="lg:col-span-2">
          <CycleCalendarView
            logs={logs}
            prediction={prediction}
            onSelectDate={handleSelectCalendarDate}
          />
        </div>

        <div className="lg:col-span-1">
          <CycleHistoryList logs={logs} onEditLog={handleEditLog} />
        </div>
      </div>

      {/* Modal de Registro / Edição */}
      <CycleDayLogModal
        isOpen={isModalOpen}
        onClose={() => setIsModalOpen(false)}
        selectedDate={selectedDate}
        existingLog={selectedLog}
      />
    </div>
  );
};
