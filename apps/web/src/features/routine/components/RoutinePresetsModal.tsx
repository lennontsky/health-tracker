import React, { useState } from 'react';
import type { RoutinePresetId } from '@health-tracker/shared';
import { X, Sparkles, Check, Briefcase, Sun, Home, AlertTriangle } from 'lucide-react';

interface RoutinePresetsModalProps {
  isOpen: boolean;
  onClose: () => void;
  onApply: (presetId: RoutinePresetId) => Promise<void>;
  hasExistingBlocks: boolean;
}

const PRESETS = [
  {
    id: 'standard' as RoutinePresetId,
    title: 'Rotina Comercial Equilibrada',
    icon: Briefcase,
    description:
      'Ideal para quem trabalha em horário comercial. Inclui 8h de sono diário, 8h de trabalho (Seg-Sex), academia 3x por semana e fins de semana dedicados à família e lazer.',
    highlights: ['Sono 23:00 - 07:00 (56h)', 'Trabalho 09:00 - 18:00 (40h)', 'Exercícios Seg, Qua, Sex', 'Família no fim de semana'],
  },
  {
    id: 'morning' as RoutinePresetId,
    title: 'Foco Matinal & Hábitos Ativos',
    icon: Sun,
    description:
      'Perfeito para acordar cedo e realizar atividades prioritárias antes do trabalho: treino matinal, café reforçado e bloco de leitura noturna.',
    highlights: ['Sono 22:00 - 06:00', 'Treino matinal às 06:30', 'Leitura & estudo às 19:00', 'Descompressão noturna'],
  },
  {
    id: 'home_office' as RoutinePresetId,
    title: 'Home Office Equilibrado',
    icon: Home,
    description:
      'Estruturado para evitar o sedentarismo e desconectar no final do dia. Inclui caminhada matinal, pausas para almoço e blocos claros de término.',
    highlights: ['Alongamento às 07:45', 'Almoço desconectado 1h30', 'Estudo Terças e Quintas', 'Noites com a família'],
  },
];

export const RoutinePresetsModal: React.FC<RoutinePresetsModalProps> = ({
  isOpen,
  onClose,
  onApply,
  hasExistingBlocks,
}) => {
  const [selectedPreset, setSelectedPreset] = useState<RoutinePresetId>('standard');
  const [isApplying, setIsApplying] = useState(false);
  const [error, setError] = useState<string | null>(null);

  if (!isOpen) return null;

  const handleConfirm = async () => {
    try {
      setIsApplying(true);
      setError(null);
      await onApply(selectedPreset);
      onClose();
    } catch (err: any) {
      setError(err.message || 'Falha ao aplicar modelo de rotina');
    } finally {
      setIsApplying(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4 backdrop-blur-sm">
      <div className="w-full max-w-xl rounded-2xl bg-white shadow-xl dark:bg-slate-900 border border-slate-200 dark:border-slate-800 flex flex-col max-h-[90vh] overflow-hidden">
        {/* Header */}
        <div className="flex items-center justify-between border-b border-slate-100 p-4 dark:border-slate-800">
          <div className="flex items-center gap-2">
            <Sparkles className="h-5 w-5 text-indigo-500" />
            <h2 className="text-base font-semibold text-slate-800 dark:text-slate-100">
              Modelos Prontos de Rotina Semanal
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800 hover:text-slate-600 dark:hover:text-slate-200"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        {/* Content */}
        <div className="flex-1 overflow-y-auto p-4 space-y-3">
          <p className="text-xs text-slate-500 dark:text-slate-400">
            Comece com uma estrutura validada e personalize os horários conforme suas necessidades:
          </p>

          {hasExistingBlocks && (
            <div className="flex items-start gap-2 rounded-lg bg-amber-50 p-3 text-xs text-amber-800 dark:bg-amber-950/40 dark:text-amber-300 border border-amber-200 dark:border-amber-800/60">
              <AlertTriangle className="h-4 w-4 shrink-0 text-amber-600 dark:text-amber-400 mt-0.5" />
              <span>
                <strong>Atenção:</strong> Ao aplicar um modelo pronto, os seus blocos de rotina atuais serão substituídos pelo modelo escolhido.
              </span>
            </div>
          )}

          {error && (
            <div className="rounded-lg bg-rose-50 p-3 text-xs text-rose-600 dark:bg-rose-950/40 dark:text-rose-400">
              {error}
            </div>
          )}

          <div className="space-y-2.5">
            {PRESETS.map((p) => {
              const Icon = p.icon;
              const isSelected = selectedPreset === p.id;
              return (
                <div
                  key={p.id}
                  onClick={() => setSelectedPreset(p.id)}
                  className={`cursor-pointer rounded-xl border p-3.5 transition-all ${
                    isSelected
                      ? 'border-indigo-500 bg-indigo-50/50 dark:bg-indigo-950/30 ring-2 ring-indigo-500/30'
                      : 'border-slate-200 hover:border-slate-300 dark:border-slate-800 dark:hover:border-slate-700 bg-white dark:bg-slate-900'
                  }`}
                >
                  <div className="flex items-start justify-between gap-2">
                    <div className="flex items-center gap-2.5">
                      <div
                        className={`rounded-lg p-2 ${
                          isSelected
                            ? 'bg-indigo-600 text-white'
                            : 'bg-slate-100 text-slate-600 dark:bg-slate-800 dark:text-slate-300'
                        }`}
                      >
                        <Icon className="h-4 w-4" />
                      </div>
                      <div>
                        <h3 className="text-sm font-semibold text-slate-800 dark:text-slate-100">
                          {p.title}
                        </h3>
                        <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                          {p.description}
                        </p>
                      </div>
                    </div>
                    {isSelected && (
                      <div className="h-5 w-5 rounded-full bg-indigo-600 text-white flex items-center justify-center shrink-0">
                        <Check className="h-3 w-3" />
                      </div>
                    )}
                  </div>

                  <div className="mt-3 flex flex-wrap gap-1.5 pt-2 border-t border-slate-100 dark:border-slate-800/80">
                    {p.highlights.map((h) => (
                      <span
                        key={h}
                        className="rounded-md bg-slate-100 px-2 py-0.5 text-[10px] font-medium text-slate-600 dark:bg-slate-800 dark:text-slate-300"
                      >
                        {h}
                      </span>
                    ))}
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        {/* Footer */}
        <div className="flex items-center justify-end gap-2 border-t border-slate-100 p-4 dark:border-slate-800">
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg border border-slate-200 px-4 py-2 text-xs font-medium text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:text-slate-300 dark:hover:bg-slate-800 transition-colors"
          >
            Cancelar
          </button>
          <button
            type="button"
            disabled={isApplying}
            onClick={handleConfirm}
            className="flex items-center gap-1.5 rounded-lg bg-indigo-600 px-4 py-2 text-xs font-medium text-white hover:bg-indigo-700 shadow-sm transition-colors disabled:opacity-50"
          >
            <Sparkles className="h-3.5 w-3.5" />
            <span>{isApplying ? 'Aplicando...' : 'Carregar Este Modelo'}</span>
          </button>
        </div>
      </div>
    </div>
  );
};
