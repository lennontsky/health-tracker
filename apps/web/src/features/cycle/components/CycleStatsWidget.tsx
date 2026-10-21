import React from 'react';
import { CyclePrediction, CyclePhase } from '@health-tracker/shared';
import { Plus } from 'lucide-react';

interface CycleStatsWidgetProps {
  prediction?: CyclePrediction | null;
  isLoading?: boolean;
  onOpenLogModal: () => void;
}

const PHASE_DETAILS: Record<
  CyclePhase,
  { label: string; description: string; badgeClass: string; icon: string }
> = {
  menstrual: {
    label: 'Fase Menstrual',
    description: 'Menstruação ativa. Priorize descanso e hidratação.',
    badgeClass: 'bg-rose-100 text-rose-800 dark:bg-rose-950/60 dark:text-rose-300 border-rose-200 dark:border-rose-900',
    icon: '🩸',
  },
  follicular: {
    label: 'Fase Folicular',
    description: 'Aumento gradual de energia, foco e disposição.',
    badgeClass: 'bg-pink-100 text-pink-800 dark:bg-pink-950/60 dark:text-pink-300 border-pink-200 dark:border-pink-900',
    icon: '🌸',
  },
  ovulatory: {
    label: 'Fase Ovulatória (Janela Fértil)',
    description: 'Pico fértil do ciclo, alta energia e sociabilidade.',
    badgeClass: 'bg-purple-100 text-purple-800 dark:bg-purple-950/60 dark:text-purple-300 border-purple-200 dark:border-purple-900',
    icon: '✨',
  },
  luteal: {
    label: 'Fase Lútea',
    description: 'Pós-ovulação. Possíveis oscilações de humor ou sintomas pré-menstruais (TPM).',
    badgeClass: 'bg-amber-100 text-amber-800 dark:bg-amber-950/60 dark:text-amber-300 border-amber-200 dark:border-amber-900',
    icon: '🌙',
  },
  unknown: {
    label: 'Ciclo em Andamento',
    description: 'Registre seus dias de menstruação para calcular suas fases e previsões.',
    badgeClass: 'bg-slate-100 text-slate-800 dark:bg-slate-800 dark:text-slate-300 border-slate-200 dark:border-slate-700',
    icon: '📅',
  },
};

export const CycleStatsWidget: React.FC<CycleStatsWidgetProps> = ({
  prediction,
  isLoading,
  onOpenLogModal,
}) => {
  if (isLoading) {
    return (
      <div className="bg-white dark:bg-slate-900 rounded-2xl p-6 border border-slate-200 dark:border-slate-800 animate-pulse">
        <div className="h-6 w-48 bg-slate-200 dark:bg-slate-800 rounded-lg mb-4" />
        <div className="h-16 bg-slate-100 dark:bg-slate-800/60 rounded-xl mb-4" />
        <div className="grid grid-cols-3 gap-4">
          <div className="h-12 bg-slate-100 dark:bg-slate-800/60 rounded-xl" />
          <div className="h-12 bg-slate-100 dark:bg-slate-800/60 rounded-xl" />
          <div className="h-12 bg-slate-100 dark:bg-slate-800/60 rounded-xl" />
        </div>
      </div>
    );
  }

  const phase = prediction?.currentPhase ?? 'unknown';
  const phaseInfo = PHASE_DETAILS[phase];
  const hasEnoughData = prediction?.hasEnoughData ?? false;

  return (
    <div className="bg-gradient-to-br from-rose-50/60 via-white to-pink-50/40 dark:from-slate-900 dark:via-slate-900 dark:to-rose-950/20 rounded-2xl p-6 border border-rose-100 dark:border-slate-800 shadow-sm">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 mb-6">
        <div>
          <div className="flex items-center gap-2 mb-1.5">
            <span className={`inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-semibold border ${phaseInfo.badgeClass}`}>
              <span>{phaseInfo.icon}</span>
              <span>{phaseInfo.label}</span>
            </span>
            {prediction?.currentDayOfCycle && (
              <span className="text-xs font-medium text-slate-500 dark:text-slate-400">
                Dia {prediction.currentDayOfCycle} do ciclo
              </span>
            )}
          </div>
          <p className="text-sm text-slate-600 dark:text-slate-300">
            {phaseInfo.description}
          </p>
        </div>

        <button
          type="button"
          onClick={onOpenLogModal}
          className="inline-flex items-center justify-center gap-2 px-4 py-2.5 text-sm font-semibold text-white bg-rose-600 hover:bg-rose-700 active:scale-[0.98] rounded-xl shadow-sm transition"
        >
          <Plus className="w-4 h-4" />
          <span>Registrar Hoje</span>
        </button>
      </div>

      {/* Cards de Métricas */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
        {/* Próxima Menstruação */}
        <div className="p-3.5 bg-white/80 dark:bg-slate-800/60 rounded-xl border border-slate-200/80 dark:border-slate-800">
          <span className="text-[11px] font-medium text-slate-500 dark:text-slate-400 block mb-1">
            Próxima Menstruação
          </span>
          {prediction?.nextPeriodStartDate ? (
            <div>
              <span className="text-base font-bold text-slate-900 dark:text-white">
                {prediction.daysUntilNextPeriod !== null && prediction.daysUntilNextPeriod >= 0
                  ? `Em ${prediction.daysUntilNextPeriod} dias`
                  : prediction.daysUntilNextPeriod !== null
                  ? `Atrasada (${Math.abs(prediction.daysUntilNextPeriod)}d)`
                  : '—'}
              </span>
              <span className="text-xs text-slate-500 dark:text-slate-400 block mt-0.5">
                {prediction.nextPeriodStartDate.split('-').reverse().slice(0, 2).join('/')}
              </span>
            </div>
          ) : (
            <span className="text-sm font-semibold text-slate-400">Em cálculo</span>
          )}
        </div>

        {/* Média do Ciclo */}
        <div className="p-3.5 bg-white/80 dark:bg-slate-800/60 rounded-xl border border-slate-200/80 dark:border-slate-800">
          <span className="text-[11px] font-medium text-slate-500 dark:text-slate-400 block mb-1">
            Duração do Ciclo
          </span>
          <span className="text-base font-bold text-slate-900 dark:text-white">
            {hasEnoughData && prediction?.averageCycleLength
              ? `${prediction.averageCycleLength} dias`
              : '28 dias (méd.)'}
          </span>
          <span className="text-xs text-slate-500 dark:text-slate-400 block mt-0.5">
            {hasEnoughData ? 'Calculado do seu histórico' : 'Estimativa inicial'}
          </span>
        </div>

        {/* Média do Fluxo */}
        <div className="p-3.5 bg-white/80 dark:bg-slate-800/60 rounded-xl border border-slate-200/80 dark:border-slate-800">
          <span className="text-[11px] font-medium text-slate-500 dark:text-slate-400 block mb-1">
            Duração da Menstruação
          </span>
          <span className="text-base font-bold text-slate-900 dark:text-white">
            {prediction?.averagePeriodLength
              ? `${prediction.averagePeriodLength} dias`
              : '5 dias (méd.)'}
          </span>
          <span className="text-xs text-slate-500 dark:text-slate-400 block mt-0.5">
            Dias de sangramento
          </span>
        </div>

        {/* Ciclos Registrados */}
        <div className="p-3.5 bg-white/80 dark:bg-slate-800/60 rounded-xl border border-slate-200/80 dark:border-slate-800">
          <span className="text-[11px] font-medium text-slate-500 dark:text-slate-400 block mb-1">
            Histórico Registrado
          </span>
          <span className="text-base font-bold text-slate-900 dark:text-white">
            {prediction?.totalCyclesRecorded ?? 0} {prediction?.totalCyclesRecorded === 1 ? 'ciclo' : 'ciclos'}
          </span>
          <span className="text-xs text-slate-500 dark:text-slate-400 block mt-0.5">
            {hasEnoughData ? 'Previsões calibradas' : 'Registre 2+ para calibrar'}
          </span>
        </div>
      </div>
    </div>
  );
};
