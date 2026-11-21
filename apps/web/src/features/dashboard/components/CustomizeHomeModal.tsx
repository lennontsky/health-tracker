import { useState, useEffect } from 'react';
import {
  ArrowDown,
  ArrowUp,
  Clock,
  Dumbbell,
  Eye,
  EyeOff,
  ListChecks,
  Pill,
  RotateCcw,
  Sparkles,
  Stethoscope,
  Target,
  UtensilsCrossed,
  Zap,
} from 'lucide-react';
import {
  DEFAULT_HOME_WIDGETS,
  HOME_WIDGET_METADATA,
  HomeWidgetConfig,
  HomeWidgetId,
} from '@health-tracker/shared';
import { Modal } from '../../../components/ui/Modal';
import { Button } from '../../../components/ui/Button';

export interface CustomizeHomeModalProps {
  open: boolean;
  onClose: () => void;
  currentWidgets: HomeWidgetConfig[];
  onSave: (newWidgets: HomeWidgetConfig[]) => Promise<unknown> | void;
  isSaving?: boolean;
}

const WIDGET_ICONS: Record<HomeWidgetId, typeof Pill> = {
  dailyOverview: Sparkles,
  medications: Pill,
  habits: Target,
  mealPlan: UtensilsCrossed,
  timeline: Clock,
  physicalActivity: Dumbbell,
  shortcuts: Zap,
  appointments: Stethoscope,
  lists: ListChecks,
};

export const WIDGET_CATEGORIES: Record<
  HomeWidgetId,
  { label: string; badgeClass: string }
> = {
  dailyOverview: {
    label: 'Topo da Tela',
    badgeClass: 'bg-purple-100 text-purple-700 dark:bg-purple-950/60 dark:text-purple-300',
  },
  medications: {
    label: 'Centro da Home',
    badgeClass: 'bg-indigo-100 text-indigo-700 dark:bg-indigo-950/60 dark:text-indigo-300',
  },
  habits: {
    label: 'Centro da Home',
    badgeClass: 'bg-indigo-100 text-indigo-700 dark:bg-indigo-950/60 dark:text-indigo-300',
  },
  mealPlan: {
    label: 'Centro da Home',
    badgeClass: 'bg-indigo-100 text-indigo-700 dark:bg-indigo-950/60 dark:text-indigo-300',
  },
  timeline: {
    label: 'Centro da Home',
    badgeClass: 'bg-indigo-100 text-indigo-700 dark:bg-indigo-950/60 dark:text-indigo-300',
  },
  physicalActivity: {
    label: 'Centro da Home',
    badgeClass: 'bg-indigo-100 text-indigo-700 dark:bg-indigo-950/60 dark:text-indigo-300',
  },
  shortcuts: {
    label: 'Bloco Rápido / Lateral',
    badgeClass: 'bg-amber-100 text-amber-700 dark:bg-amber-950/60 dark:text-amber-300',
  },
  appointments: {
    label: 'Bloco Rápido / Lateral',
    badgeClass: 'bg-amber-100 text-amber-700 dark:bg-amber-950/60 dark:text-amber-300',
  },
  lists: {
    label: 'Bloco Rápido / Lateral',
    badgeClass: 'bg-amber-100 text-amber-700 dark:bg-amber-950/60 dark:text-amber-300',
  },
};

export function CustomizeHomeModal({
  open,
  onClose,
  currentWidgets,
  onSave,
  isSaving = false,
}: CustomizeHomeModalProps) {
  const [items, setItems] = useState<HomeWidgetConfig[]>(() =>
    [...currentWidgets].sort((a, b) => a.order - b.order),
  );

  useEffect(() => {
    if (open) {
      setItems([...currentWidgets].sort((a, b) => a.order - b.order));
    }
  }, [open, currentWidgets]);

  function handleToggleVisible(id: HomeWidgetId) {
    setItems((prev) =>
      prev.map((item) =>
        item.id === id ? { ...item, visible: !item.visible } : item,
      ),
    );
  }

  function handleMoveUp(index: number) {
    if (index <= 0) return;
    setItems((prev) => {
      const copy = [...prev];
      const temp = copy[index - 1];
      copy[index - 1] = copy[index];
      copy[index] = temp;
      return copy.map((it, idx) => ({ ...it, order: idx }));
    });
  }

  function handleMoveDown(index: number) {
    if (index >= items.length - 1) return;
    setItems((prev) => {
      const copy = [...prev];
      const temp = copy[index + 1];
      copy[index + 1] = copy[index];
      copy[index] = temp;
      return copy.map((it, idx) => ({ ...it, order: idx }));
    });
  }

  function handleRestoreDefaults() {
    setItems(DEFAULT_HOME_WIDGETS.map((w, idx) => ({ ...w, order: idx })));
  }

  async function handleSave() {
    const updated = items.map((it, idx) => ({
      ...it,
      order: idx,
    }));
    await onSave(updated);
    onClose();
  }

  const visibleCount = items.filter((i) => i.visible).length;

  return (
    <Modal open={open} onClose={onClose} title="Personalizar Tela Inicial">
      <div className="space-y-4">
        <p className="text-xs text-slate-600 dark:text-slate-300">
          Reordene e oculte qualquer seção da tela inicial (incluindo o centro da Home com Medicamentos, Hábitos, Cardápio e Treinos).
        </p>

        <div className="flex flex-wrap items-center justify-between gap-2 rounded-lg bg-slate-50 px-3 py-2 text-xs text-slate-600 dark:bg-slate-800/60 dark:text-slate-300">
          <span>
            <strong>{visibleCount}</strong> de {items.length} blocos ativos
          </span>
          <button
            type="button"
            onClick={handleRestoreDefaults}
            className="flex items-center gap-1 font-medium text-indigo-600 hover:text-indigo-700 dark:text-indigo-400 dark:hover:text-indigo-300"
          >
            <RotateCcw className="h-3.5 w-3.5" />
            Restaurar padrão
          </button>
        </div>

        <div className="max-h-[60vh] space-y-2 overflow-y-auto pr-1">
          {items.map((item, index) => {
            const meta = HOME_WIDGET_METADATA[item.id] ?? {
              id: item.id,
              label: item.id,
              description: '',
            };
            const category = WIDGET_CATEGORIES[item.id];
            const Icon = WIDGET_ICONS[item.id] ?? Sparkles;
            const isFirst = index === 0;
            const isLast = index === items.length - 1;

            return (
              <div
                key={item.id}
                className={`flex items-center justify-between rounded-xl border p-3 transition ${
                  item.visible
                    ? 'border-slate-200 bg-white dark:border-slate-700 dark:bg-slate-900'
                    : 'border-dashed border-slate-200 bg-slate-50/60 opacity-60 dark:border-slate-800 dark:bg-slate-900/40'
                }`}
              >
                <div className="flex items-center gap-2.5 sm:gap-3 min-w-0 pr-2">
                  <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-slate-100 text-[11px] font-bold text-slate-600 dark:bg-slate-800 dark:text-slate-300">
                    {index + 1}
                  </span>

                  <div
                    className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-lg ${
                      item.visible
                        ? 'bg-indigo-50 text-indigo-600 dark:bg-indigo-950/40 dark:text-indigo-400'
                        : 'bg-slate-100 text-slate-400 dark:bg-slate-800 dark:text-slate-500'
                    }`}
                  >
                    <Icon className="h-5 w-5" />
                  </div>

                  <div className="min-w-0">
                    <div className="flex flex-wrap items-center gap-1.5">
                      <span className="text-sm font-semibold text-slate-900 dark:text-slate-100 truncate">
                        {meta.label}
                      </span>
                      {category && (
                        <span
                          className={`rounded px-1.5 py-0.2 text-[9px] font-medium tracking-tight ${category.badgeClass}`}
                        >
                          {category.label}
                        </span>
                      )}
                      {!item.visible && (
                        <span className="rounded bg-slate-100 px-1.5 py-0.5 text-[10px] font-medium text-slate-500 dark:bg-slate-800 dark:text-slate-400">
                          Oculto
                        </span>
                      )}
                    </div>
                    <p className="text-xs text-slate-500 dark:text-slate-400 line-clamp-1">
                      {meta.description}
                    </p>
                  </div>
                </div>

                <div className="flex items-center gap-1 shrink-0">
                  <button
                    type="button"
                    onClick={() => handleToggleVisible(item.id)}
                    title={item.visible ? 'Ocultar bloco' : 'Exibir bloco'}
                    aria-label={item.visible ? `Ocultar ${meta.label}` : `Exibir ${meta.label}`}
                    className={`rounded-lg p-2 transition ${
                      item.visible
                        ? 'text-indigo-600 hover:bg-indigo-50 dark:text-indigo-400 dark:hover:bg-indigo-950/40'
                        : 'text-slate-400 hover:bg-slate-100 hover:text-slate-600 dark:hover:bg-slate-800 dark:hover:text-slate-200'
                    }`}
                  >
                    {item.visible ? (
                      <Eye className="h-4 w-4" />
                    ) : (
                      <EyeOff className="h-4 w-4" />
                    )}
                  </button>

                  <div className="flex flex-col">
                    <button
                      type="button"
                      disabled={isFirst}
                      onClick={() => handleMoveUp(index)}
                      title="Mover para cima"
                      aria-label={`Mover ${meta.label} para cima`}
                      className="rounded p-1 text-slate-400 transition hover:bg-slate-100 hover:text-slate-700 disabled:opacity-25 dark:hover:bg-slate-800 dark:hover:text-slate-200"
                    >
                      <ArrowUp className="h-3.5 w-3.5" />
                    </button>
                    <button
                      type="button"
                      disabled={isLast}
                      onClick={() => handleMoveDown(index)}
                      title="Mover para baixo"
                      aria-label={`Mover ${meta.label} para baixo`}
                      className="rounded p-1 text-slate-400 transition hover:bg-slate-100 hover:text-slate-700 disabled:opacity-25 dark:hover:bg-slate-800 dark:hover:text-slate-200"
                    >
                      <ArrowDown className="h-3.5 w-3.5" />
                    </button>
                  </div>
                </div>
              </div>
            );
          })}
        </div>

        <div className="flex justify-end gap-2 pt-3 border-t border-slate-100 dark:border-slate-800">
          <Button variant="secondary" onClick={onClose} disabled={isSaving}>
            Cancelar
          </Button>
          <Button onClick={handleSave} disabled={isSaving}>
            {isSaving ? 'Salvando...' : 'Salvar Preferências'}
          </Button>
        </div>
      </div>
    </Modal>
  );
}
