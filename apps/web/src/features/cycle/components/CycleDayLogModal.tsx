import React, { useState, useEffect } from 'react';
import {
  CycleLog,
  CycleLogInput,
  FLOW_INTENSITIES,
  FLOW_METADATA,
  CRAMPS_SEVERITIES,
  CRAMPS_METADATA,
  CYCLE_COMMON_SYMPTOMS,
  FlowIntensity,
  CrampsSeverity,
} from '@health-tracker/shared';
import { X, Trash2, Calendar, Droplet } from 'lucide-react';
import { useSaveCycleLog, useDeleteCycleLog } from '../hooks/useCycle';

interface CycleDayLogModalProps {
  isOpen: boolean;
  onClose: () => void;
  selectedDate: string;
  existingLog?: CycleLog | null;
}

export const CycleDayLogModal: React.FC<CycleDayLogModalProps> = ({
  isOpen,
  onClose,
  selectedDate,
  existingLog,
}) => {
  const [date, setDate] = useState(selectedDate);
  const [flow, setFlow] = useState<FlowIntensity>('medium');
  const [cramps, setCramps] = useState<CrampsSeverity>('none');
  const [mood, setMood] = useState('');
  const [symptoms, setSymptoms] = useState<string[]>([]);
  const [notes, setNotes] = useState('');

  const saveMutation = useSaveCycleLog();
  const deleteMutation = useDeleteCycleLog();

  useEffect(() => {
    if (existingLog) {
      setDate(existingLog.date);
      setFlow(existingLog.flow);
      setCramps(existingLog.cramps ?? 'none');
      setMood(existingLog.mood ?? '');
      setSymptoms(existingLog.symptoms ?? []);
      setNotes(existingLog.notes ?? '');
    } else {
      setDate(selectedDate);
      setFlow('medium');
      setCramps('none');
      setMood('');
      setSymptoms([]);
      setNotes('');
    }
  }, [existingLog, selectedDate, isOpen]);

  if (!isOpen) return null;

  const toggleSymptom = (id: string) => {
    setSymptoms((prev) =>
      prev.includes(id) ? prev.filter((s) => s !== id) : [...prev, id],
    );
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    const payload: CycleLogInput = {
      date,
      flow,
      cramps,
      mood: mood.trim() || null,
      symptoms,
      notes: notes.trim() || null,
    };

    await saveMutation.mutateAsync(payload);
    onClose();
  };

  const handleDelete = async () => {
    if (!existingLog) return;
    if (window.confirm('Deseja excluir o registro deste dia?')) {
      await deleteMutation.mutateAsync(existingLog.id);
      onClose();
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/50 backdrop-blur-sm animate-fadeIn">
      <div className="w-full max-w-lg bg-white dark:bg-slate-900 rounded-2xl shadow-xl border border-slate-200 dark:border-slate-800 overflow-hidden flex flex-col max-h-[90vh]">
        {/* Header */}
        <div className="flex items-center justify-between px-6 py-4 border-b border-slate-200 dark:border-slate-800 bg-rose-50/50 dark:bg-rose-950/20">
          <div className="flex items-center gap-2">
            <span className="p-2 rounded-xl bg-rose-100 dark:bg-rose-900/40 text-rose-600 dark:text-rose-400">
              <Droplet className="w-5 h-5 fill-current" />
            </span>
            <div>
              <h2 className="text-lg font-semibold text-slate-900 dark:text-white">
                {existingLog ? 'Editar Registro do Ciclo' : 'Registrar Dia do Ciclo'}
              </h2>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                Acompanhe intensidade do fluxo e sintomas
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-2 text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 rounded-lg hover:bg-slate-100 dark:hover:bg-slate-800 transition"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Form Body */}
        <form onSubmit={handleSave} className="flex-1 overflow-y-auto p-6 space-y-6">
          {/* Data */}
          <div>
            <label className="block text-xs font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400 mb-2">
              Data do Registro
            </label>
            <div className="relative">
              <input
                type="date"
                required
                value={date}
                onChange={(e) => setDate(e.target.value)}
                className="w-full pl-10 pr-4 py-2.5 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl text-slate-900 dark:text-white text-sm focus:ring-2 focus:ring-rose-500 focus:outline-none"
              />
              <Calendar className="w-4 h-4 text-slate-400 absolute left-3.5 top-3" />
            </div>
          </div>

          {/* Intensidade do Fluxo */}
          <div>
            <label className="block text-xs font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400 mb-2">
              Intensidade do Fluxo
            </label>
            <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
              {FLOW_INTENSITIES.map((level) => {
                const meta = FLOW_METADATA[level];
                const isSelected = flow === level;
                return (
                  <button
                    key={level}
                    type="button"
                    onClick={() => setFlow(level)}
                    className={`p-3 rounded-xl border text-left transition flex flex-col justify-between ${
                      isSelected
                        ? 'border-rose-500 bg-rose-50/70 dark:bg-rose-950/40 ring-2 ring-rose-500/20'
                        : 'border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-800/60 hover:bg-slate-50 dark:hover:bg-slate-800'
                    }`}
                  >
                    <div className="flex items-center justify-between mb-1">
                      <span className="text-sm font-medium text-slate-900 dark:text-white">
                        {meta.label}
                      </span>
                      <span
                        className="w-3 h-3 rounded-full"
                        style={{ backgroundColor: meta.color }}
                      />
                    </div>
                    <span className="text-[11px] text-slate-500 dark:text-slate-400 line-clamp-1">
                      {meta.description}
                    </span>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Intensidade da Cólica */}
          <div>
            <label className="block text-xs font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400 mb-2">
              Nível de Cólica
            </label>
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
              {CRAMPS_SEVERITIES.map((c) => {
                const meta = CRAMPS_METADATA[c];
                const isSelected = cramps === c;
                return (
                  <button
                    key={c}
                    type="button"
                    onClick={() => setCramps(c)}
                    className={`py-2 px-3 rounded-xl border text-center transition flex items-center justify-center gap-1.5 text-sm ${
                      isSelected
                        ? 'border-rose-500 bg-rose-50/70 dark:bg-rose-950/40 font-semibold text-rose-700 dark:text-rose-300 ring-2 ring-rose-500/20'
                        : 'border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-800/60 text-slate-700 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-800'
                    }`}
                  >
                    <span>{meta.icon}</span>
                    <span>{meta.label}</span>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Sintomas Comuns */}
          <div>
            <label className="block text-xs font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400 mb-2">
              Sintomas & Reações do Dia
            </label>
            <div className="flex flex-wrap gap-1.5">
              {CYCLE_COMMON_SYMPTOMS.map((s) => {
                const isSelected = symptoms.includes(s.id);
                return (
                  <button
                    key={s.id}
                    type="button"
                    onClick={() => toggleSymptom(s.id)}
                    className={`text-xs px-3 py-1.5 rounded-full border transition ${
                      isSelected
                        ? 'border-rose-500 bg-rose-500 text-white font-medium shadow-sm'
                        : 'border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-700'
                    }`}
                  >
                    {s.label}
                  </button>
                );
              })}
            </div>
          </div>

          {/* Humor & Observações */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400 mb-1.5">
                Humor Predominante (opcional)
              </label>
              <input
                type="text"
                placeholder="Ex: Disposta, Sensível, Cansada..."
                value={mood}
                onChange={(e) => setMood(e.target.value)}
                maxLength={50}
                className="w-full px-3.5 py-2 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl text-slate-900 dark:text-white text-sm focus:ring-2 focus:ring-rose-500 focus:outline-none"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400 mb-1.5">
                Notas & Observações
              </label>
              <input
                type="text"
                placeholder="Remédios tomados, eventos ou notas..."
                value={notes}
                onChange={(e) => setNotes(e.target.value)}
                maxLength={1000}
                className="w-full px-3.5 py-2 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl text-slate-900 dark:text-white text-sm focus:ring-2 focus:ring-rose-500 focus:outline-none"
              />
            </div>
          </div>

          {/* Footer Actions */}
          <div className="flex items-center justify-between pt-4 border-t border-slate-200 dark:border-slate-800">
            {existingLog ? (
              <button
                type="button"
                onClick={handleDelete}
                disabled={deleteMutation.isPending}
                className="flex items-center gap-1.5 px-3 py-2 text-sm text-red-600 dark:text-red-400 hover:bg-red-50 dark:hover:bg-red-950/30 rounded-xl transition"
              >
                <Trash2 className="w-4 h-4" />
                <span>Excluir</span>
              </button>
            ) : (
              <div />
            )}

            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={onClose}
                className="px-4 py-2 text-sm text-slate-600 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800 rounded-xl transition"
              >
                Cancelar
              </button>
              <button
                type="submit"
                disabled={saveMutation.isPending}
                className="px-5 py-2 text-sm font-medium text-white bg-rose-600 hover:bg-rose-700 rounded-xl shadow-sm transition disabled:opacity-50"
              >
                {saveMutation.isPending ? 'Salvando...' : 'Salvar Registro'}
              </button>
            </div>
          </div>
        </form>
      </div>
    </div>
  );
};
