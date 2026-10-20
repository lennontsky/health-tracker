import React, { useEffect, useState } from 'react';
import type { RoutineArea, RoutineBlock, RoutineBlockInput } from '@health-tracker/shared';
import { ROUTINE_AREA_METADATA, ROUTINE_AREAS } from '@health-tracker/shared';
import { X, Trash2, Clock } from 'lucide-react';

interface RoutineBlockFormModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSave: (data: RoutineBlockInput) => Promise<void>;
  onDelete?: () => Promise<void>;
  initialData?: RoutineBlock | null;
  defaultDay?: number;
  defaultHour?: number;
}

const QUICK_SUGGESTIONS = [
  { title: 'Sono Reparador', area: 'sleep' as RoutineArea, start: '23:00', end: '07:00' },
  { title: 'Trabalho / Foco', area: 'work' as RoutineArea, start: '09:00', end: '18:00' },
  { title: 'Academia / Treino', area: 'fitness' as RoutineArea, start: '07:00', end: '08:00' },
  { title: 'Almoço & Pausa', area: 'meals' as RoutineArea, start: '12:00', end: '13:00' },
  { title: 'Estudo / Leitura', area: 'study' as RoutineArea, start: '19:00', end: '20:30' },
  { title: 'Tempo com Família', area: 'family' as RoutineArea, start: '19:00', end: '21:00' },
  { title: 'Lazer & Descompressão', area: 'leisure' as RoutineArea, start: '20:30', end: '22:30' },
];

const DAYS = [
  { value: 1, label: 'Seg', full: 'Segunda-feira' },
  { value: 2, label: 'Ter', full: 'Terça-feira' },
  { value: 3, label: 'Qua', full: 'Quarta-feira' },
  { value: 4, label: 'Qui', full: 'Quinta-feira' },
  { value: 5, label: 'Sex', full: 'Sexta-feira' },
  { value: 6, label: 'Sáb', full: 'Sábado' },
  { value: 0, label: 'Dom', full: 'Domingo' },
];

export const RoutineBlockFormModal: React.FC<RoutineBlockFormModalProps> = ({
  isOpen,
  onClose,
  onSave,
  onDelete,
  initialData,
  defaultDay,
  defaultHour,
}) => {
  const [title, setTitle] = useState('');
  const [area, setArea] = useState<RoutineArea>('work');
  const [daysOfWeek, setDaysOfWeek] = useState<number[]>([1, 2, 3, 4, 5]);
  const [startTime, setStartTime] = useState('09:00');
  const [endTime, setEndTime] = useState('18:00');
  const [notes, setNotes] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [isDeleting, setIsDeleting] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  useEffect(() => {
    if (initialData) {
      setTitle(initialData.title);
      setArea(initialData.area);
      setDaysOfWeek(initialData.daysOfWeek);
      setStartTime(initialData.startTime);
      setEndTime(initialData.endTime);
      setNotes(initialData.notes || '');
      setErrorMessage(null);
    } else {
      const initialDay = defaultDay !== undefined ? [defaultDay] : [1, 2, 3, 4, 5];
      const startH = defaultHour !== undefined ? defaultHour.toString().padStart(2, '0') : '09';
      const endH =
        defaultHour !== undefined ? ((defaultHour + 1) % 24).toString().padStart(2, '0') : '10';

      setTitle('');
      setArea('work');
      setDaysOfWeek(initialDay);
      setStartTime(`${startH}:00`);
      setEndTime(`${endH}:00`);
      setNotes('');
      setErrorMessage(null);
    }
  }, [initialData, defaultDay, defaultHour, isOpen]);

  if (!isOpen) return null;

  const toggleDay = (day: number) => {
    if (daysOfWeek.includes(day)) {
      if (daysOfWeek.length > 1) {
        setDaysOfWeek(daysOfWeek.filter((d) => d !== day));
      }
    } else {
      setDaysOfWeek([...daysOfWeek, day]);
    }
  };

  const applyQuickSuggestion = (item: (typeof QUICK_SUGGESTIONS)[number]) => {
    setTitle(item.title);
    setArea(item.area);
    setStartTime(item.start);
    setEndTime(item.end);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMessage(null);

    if (!title.trim()) {
      setErrorMessage('Informe um título para o bloco');
      return;
    }

    if (daysOfWeek.length === 0) {
      setErrorMessage('Selecione pelo menos um dia da semana');
      return;
    }

    if (startTime === endTime) {
      setErrorMessage('O horário de início e término não podem ser iguais');
      return;
    }

    try {
      setIsSubmitting(true);
      await onSave({
        title: title.trim(),
        area,
        daysOfWeek,
        startTime,
        endTime,
        notes: notes.trim() || null,
        color: ROUTINE_AREA_METADATA[area].color,
      });
      onClose();
    } catch (err: any) {
      setErrorMessage(err.message || 'Falha ao salvar bloco de rotina');
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleDelete = async () => {
    if (!onDelete) return;
    if (window.confirm('Deseja realmente excluir este bloco da sua rotina?')) {
      try {
        setIsDeleting(true);
        await onDelete();
        onClose();
      } catch (err: any) {
        setErrorMessage(err.message || 'Falha ao excluir bloco');
      } finally {
        setIsDeleting(false);
      }
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4 backdrop-blur-sm">
      <div className="w-full max-w-lg rounded-2xl bg-white shadow-xl dark:bg-slate-900 border border-slate-200 dark:border-slate-800 flex flex-col max-h-[90vh] overflow-hidden">
        {/* Header */}
        <div className="flex items-center justify-between border-b border-slate-100 p-4 dark:border-slate-800">
          <div className="flex items-center gap-2">
            <Clock className="h-5 w-5 text-indigo-500" />
            <h2 className="text-base font-semibold text-slate-800 dark:text-slate-100">
              {initialData ? 'Editar Bloco de Rotina' : 'Novo Bloco de Rotina'}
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

        {/* Form Body */}
        <form onSubmit={handleSubmit} className="flex-1 overflow-y-auto p-4 space-y-4">
          {errorMessage && (
            <div className="rounded-lg bg-rose-50 p-3 text-xs text-rose-600 dark:bg-rose-950/40 dark:text-rose-400">
              {errorMessage}
            </div>
          )}

          {/* Sugestões rápidas se novo bloco */}
          {!initialData && (
            <div>
              <label className="text-xs font-semibold text-slate-500 dark:text-slate-400 mb-1.5 block">
                Sugestões Rápidas:
              </label>
              <div className="flex flex-wrap gap-1.5">
                {QUICK_SUGGESTIONS.map((item) => (
                  <button
                    key={item.title}
                    type="button"
                    onClick={() => applyQuickSuggestion(item)}
                    className="rounded-full border border-slate-200 bg-slate-50 px-2.5 py-1 text-[11px] font-medium text-slate-700 hover:border-indigo-300 hover:bg-indigo-50 dark:border-slate-800 dark:bg-slate-800 dark:text-slate-300 dark:hover:bg-slate-700 transition-colors"
                  >
                    {ROUTINE_AREA_METADATA[item.area].icon} {item.title}
                  </button>
                ))}
              </div>
            </div>
          )}

          {/* Title */}
          <div>
            <label className="text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1 block">
              Nome do Bloco *
            </label>
            <input
              type="text"
              required
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="Ex: Foco no Trabalho, Caminhada, Leitura"
              className="w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm text-slate-800 placeholder-slate-400 focus:border-indigo-500 focus:outline-none focus:ring-1 focus:ring-indigo-500 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100"
            />
          </div>

          {/* Life Area Selector */}
          <div>
            <label className="text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1.5 block">
              Área da Vida *
            </label>
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
              {ROUTINE_AREAS.map((key) => {
                const meta = ROUTINE_AREA_METADATA[key];
                const isSelected = area === key;
                return (
                  <button
                    key={key}
                    type="button"
                    onClick={() => setArea(key)}
                    className={`flex items-center gap-1.5 rounded-lg border p-2 text-left text-xs transition-all ${
                      isSelected
                        ? 'border-indigo-500 bg-indigo-50 font-semibold text-indigo-900 dark:bg-indigo-950/60 dark:text-indigo-200 ring-2 ring-indigo-500/30'
                        : 'border-slate-200 bg-white text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-300 dark:hover:bg-slate-700/50'
                    }`}
                  >
                    <span className="text-sm">{meta.icon}</span>
                    <span className="truncate">{meta.label}</span>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Days of week */}
          <div>
            <div className="flex items-center justify-between mb-1.5">
              <label className="text-xs font-semibold text-slate-700 dark:text-slate-300">
                Dias da Semana *
              </label>
              <div className="flex gap-2 text-[11px] text-indigo-600 dark:text-indigo-400 font-medium">
                <button
                  type="button"
                  onClick={() => setDaysOfWeek([1, 2, 3, 4, 5])}
                  className="hover:underline"
                >
                  Seg-Sex
                </button>
                <span>•</span>
                <button
                  type="button"
                  onClick={() => setDaysOfWeek([6, 0])}
                  className="hover:underline"
                >
                  Fim de semana
                </button>
                <span>•</span>
                <button
                  type="button"
                  onClick={() => setDaysOfWeek([0, 1, 2, 3, 4, 5, 6])}
                  className="hover:underline"
                >
                  Todos
                </button>
              </div>
            </div>

            <div className="grid grid-cols-7 gap-1">
              {DAYS.map((d) => {
                const isSelected = daysOfWeek.includes(d.value);
                return (
                  <button
                    key={d.value}
                    type="button"
                    onClick={() => toggleDay(d.value)}
                    className={`h-9 rounded-lg border text-xs font-semibold transition-all ${
                      isSelected
                        ? 'border-indigo-600 bg-indigo-600 text-white shadow-sm'
                        : 'border-slate-200 bg-slate-50 text-slate-600 hover:bg-slate-100 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-300 dark:hover:bg-slate-700'
                    }`}
                  >
                    {d.label}
                  </button>
                );
              })}
            </div>
          </div>

          {/* Time range */}
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1 block">
                Início *
              </label>
              <input
                type="time"
                required
                value={startTime}
                onChange={(e) => setStartTime(e.target.value)}
                className="w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm text-slate-800 focus:border-indigo-500 focus:outline-none focus:ring-1 focus:ring-indigo-500 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100"
              />
            </div>
            <div>
              <label className="text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1 block">
                Término *
              </label>
              <input
                type="time"
                required
                value={endTime}
                onChange={(e) => setEndTime(e.target.value)}
                className="w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm text-slate-800 focus:border-indigo-500 focus:outline-none focus:ring-1 focus:ring-indigo-500 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100"
              />
            </div>
          </div>

          {/* Notes */}
          <div>
            <label className="text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1 block">
              Observações / Metas do Bloco (Opcional)
            </label>
            <textarea
              rows={2}
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              placeholder="Ex: Deixar o celular em outro cômodo; meta de ler 10 páginas..."
              className="w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm text-slate-800 placeholder-slate-400 focus:border-indigo-500 focus:outline-none focus:ring-1 focus:ring-indigo-500 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100 resize-none"
            />
          </div>

          {/* Footer actions */}
          <div className="flex items-center justify-between pt-2 border-t border-slate-100 dark:border-slate-800">
            {initialData && onDelete ? (
              <button
                type="button"
                disabled={isDeleting}
                onClick={handleDelete}
                className="flex items-center gap-1.5 rounded-lg px-3 py-2 text-xs font-medium text-rose-600 hover:bg-rose-50 dark:hover:bg-rose-950/40 transition-colors"
              >
                <Trash2 className="h-4 w-4" />
                <span>Excluir</span>
              </button>
            ) : (
              <div />
            )}

            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={onClose}
                className="rounded-lg border border-slate-200 px-4 py-2 text-xs font-medium text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:text-slate-300 dark:hover:bg-slate-800 transition-colors"
              >
                Cancelar
              </button>
              <button
                type="submit"
                disabled={isSubmitting}
                className="rounded-lg bg-indigo-600 px-4 py-2 text-xs font-medium text-white hover:bg-indigo-700 shadow-sm transition-colors disabled:opacity-50"
              >
                {isSubmitting ? 'Salvando...' : initialData ? 'Salvar Alterações' : 'Criar Bloco'}
              </button>
            </div>
          </div>
        </form>
      </div>
    </div>
  );
};
