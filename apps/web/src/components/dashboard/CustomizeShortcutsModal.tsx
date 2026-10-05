import { useState, useEffect } from 'react';
import {
  ArrowUp,
  ArrowDown,
  RotateCcw,
  X,
  Check,
  AlertCircle,
} from 'lucide-react';
import { Modal } from '../ui/Modal';
import { Button } from '../ui/Button';
import {
  ALL_SHORTCUTS,
  DEFAULT_SHORTCUT_IDS,
  MAX_SHORTCUTS,
  MIN_SHORTCUTS,
  SHORTCUT_MAP,
  type ShortcutId,
} from '../../features/dashboard/hooks/useQuickShortcuts';

export type CustomizeShortcutsModalProps = {
  open: boolean;
  onClose: () => void;
  currentShortcuts: ShortcutId[];
  onSave: (newShortcuts: ShortcutId[]) => void;
};

export function CustomizeShortcutsModal({
  open,
  onClose,
  currentShortcuts,
  onSave,
}: CustomizeShortcutsModalProps) {
  const [selectedIds, setSelectedIds] = useState<ShortcutId[]>(currentShortcuts);

  useEffect(() => {
    if (open) {
      setSelectedIds(currentShortcuts);
    }
  }, [open, currentShortcuts]);

  function handleToggle(id: ShortcutId) {
    if (selectedIds.includes(id)) {
      if (selectedIds.length <= MIN_SHORTCUTS) {
        return;
      }
      setSelectedIds((prev) => prev.filter((item) => item !== id));
    } else {
      if (selectedIds.length >= MAX_SHORTCUTS) {
        return;
      }
      setSelectedIds((prev) => [...prev, id]);
    }
  }

  function handleMoveUp(index: number) {
    if (index <= 0) return;
    setSelectedIds((prev) => {
      const next = [...prev];
      const temp = next[index - 1];
      next[index - 1] = next[index];
      next[index] = temp;
      return next;
    });
  }

  function handleMoveDown(index: number) {
    if (index >= selectedIds.length - 1) return;
    setSelectedIds((prev) => {
      const next = [...prev];
      const temp = next[index + 1];
      next[index + 1] = next[index];
      next[index] = temp;
      return next;
    });
  }

  function handleRemove(id: ShortcutId) {
    if (selectedIds.length <= MIN_SHORTCUTS) return;
    setSelectedIds((prev) => prev.filter((item) => item !== id));
  }

  function handleRestoreDefault() {
    setSelectedIds([...DEFAULT_SHORTCUT_IDS]);
  }

  function handleSave() {
    onSave(selectedIds);
    onClose();
  }

  const isAtLimit = selectedIds.length >= MAX_SHORTCUTS;

  return (
    <Modal open={open} onClose={onClose} title="Personalizar Atalhos Rápidos">
      <div className="space-y-4">
        {/* Orientação */}
        <p className="text-xs text-slate-600 dark:text-slate-300">
          Escolha até 6 atalhos rápidos para exibir na tela inicial e organize a ordem que preferir.
        </p>

        {/* Indicador de Seleção & Alerta de Limite */}
        <div className="flex items-center justify-between rounded-lg bg-slate-50 px-3 py-2 text-xs dark:bg-slate-800">
          <span className="font-medium text-slate-700 dark:text-slate-200">
            Atalhos selecionados:
          </span>
          <span
            className={`font-semibold rounded-full px-2 py-0.5 text-xs ${
              isAtLimit
                ? 'bg-amber-100 text-amber-800 dark:bg-amber-950 dark:text-amber-300'
                : 'bg-indigo-100 text-indigo-800 dark:bg-indigo-950 dark:text-indigo-300'
            }`}
          >
            {selectedIds.length} de {MAX_SHORTCUTS}
          </span>
        </div>

        {isAtLimit && (
          <div className="flex items-center gap-2 rounded-lg border border-amber-200 bg-amber-50 p-2.5 text-xs text-amber-800 dark:border-amber-900/50 dark:bg-amber-950/30 dark:text-amber-300">
            <AlertCircle className="h-4 w-4 shrink-0 text-amber-600 dark:text-amber-400" />
            <p>
              Limite de até {MAX_SHORTCUTS} atalhos atingido. Desmarque algum item abaixo para selecionar outro.
            </p>
          </div>
        )}

        {/* 1. Ordem de exibição dos selecionados */}
        <div>
          <h3 className="mb-2 text-xs font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400">
            Ordem de Exibição
          </h3>
          <div className="space-y-1.5 max-h-48 overflow-y-auto pr-1">
            {selectedIds.map((id, index) => {
              const shortcut = SHORTCUT_MAP[id];
              if (!shortcut) return null;
              const Icon = shortcut.icon;
              const isFirst = index === 0;
              const isLast = index === selectedIds.length - 1;

              return (
                <div
                  key={id}
                  className="flex items-center justify-between rounded-lg border border-slate-200 bg-white p-2 shadow-xs transition hover:border-slate-300 dark:border-slate-800 dark:bg-slate-900"
                >
                  <div className="flex items-center gap-2 min-w-0">
                    <span className="flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-slate-100 text-[11px] font-bold text-slate-600 dark:bg-slate-800 dark:text-slate-300">
                      {index + 1}
                    </span>
                    <div
                      className={`flex h-7 w-7 shrink-0 items-center justify-center rounded-md ${shortcut.theme.iconBg}`}
                    >
                      <Icon className="h-3.5 w-3.5" />
                    </div>
                    <div className="truncate">
                      <p className="truncate text-xs font-semibold text-slate-800 dark:text-slate-100">
                        {shortcut.label}
                      </p>
                      <p className="truncate text-[10px] text-slate-500 dark:text-slate-400">
                        {shortcut.description}
                      </p>
                    </div>
                  </div>

                  <div className="flex items-center gap-1 shrink-0 ml-2">
                    <button
                      type="button"
                      onClick={() => handleMoveUp(index)}
                      disabled={isFirst}
                      title="Mover para cima"
                      aria-label={`Mover ${shortcut.label} para cima`}
                      className="rounded p-1 text-slate-400 transition hover:bg-slate-100 hover:text-slate-700 disabled:opacity-30 disabled:hover:bg-transparent disabled:hover:text-slate-400 dark:hover:bg-slate-800 dark:hover:text-slate-200"
                    >
                      <ArrowUp className="h-3.5 w-3.5" />
                    </button>
                    <button
                      type="button"
                      onClick={() => handleMoveDown(index)}
                      disabled={isLast}
                      title="Mover para baixo"
                      aria-label={`Mover ${shortcut.label} para baixo`}
                      className="rounded p-1 text-slate-400 transition hover:bg-slate-100 hover:text-slate-700 disabled:opacity-30 disabled:hover:bg-transparent disabled:hover:text-slate-400 dark:hover:bg-slate-800 dark:hover:text-slate-200"
                    >
                      <ArrowDown className="h-3.5 w-3.5" />
                    </button>
                    <button
                      type="button"
                      onClick={() => handleRemove(id)}
                      disabled={selectedIds.length <= MIN_SHORTCUTS}
                      title={
                        selectedIds.length <= MIN_SHORTCUTS
                          ? 'Mínimo de 1 atalho necessário'
                          : 'Remover atalho'
                      }
                      aria-label={`Remover ${shortcut.label}`}
                      className="rounded p-1 text-slate-400 transition hover:bg-rose-50 hover:text-rose-600 disabled:opacity-30 disabled:hover:bg-transparent disabled:hover:text-slate-400 dark:hover:bg-rose-950/40 dark:hover:text-rose-300"
                    >
                      <X className="h-3.5 w-3.5" />
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        {/* 2. Catálogo de atalhos suportados */}
        <div>
          <h3 className="mb-2 text-xs font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400">
            Catálogo de Atalhos Suportados
          </h3>
          <div className="grid grid-cols-1 gap-2 max-h-56 overflow-y-auto pr-1">
            {ALL_SHORTCUTS.map((shortcut) => {
              const isSelected = selectedIds.includes(shortcut.id);
              const isDisabled = !isSelected && isAtLimit;
              const Icon = shortcut.icon;

              return (
                <button
                  type="button"
                  key={shortcut.id}
                  onClick={() => handleToggle(shortcut.id)}
                  disabled={isDisabled}
                  className={`flex items-center justify-between rounded-lg border p-2.5 text-left transition ${
                    isSelected
                      ? 'border-indigo-300 bg-indigo-50/40 dark:border-indigo-800 dark:bg-indigo-950/20'
                      : isDisabled
                        ? 'opacity-40 cursor-not-allowed border-slate-200 bg-slate-50/50 dark:border-slate-800 dark:bg-slate-900/40'
                        : 'border-slate-200 bg-white hover:border-slate-300 hover:bg-slate-50 dark:border-slate-800 dark:bg-slate-900 dark:hover:border-slate-700'
                  }`}
                >
                  <div className="flex items-center gap-2.5 min-w-0">
                    <div
                      className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-lg ${shortcut.theme.iconBg}`}
                    >
                      <Icon className="h-4 w-4" />
                    </div>
                    <div className="truncate">
                      <p className="text-xs font-semibold text-slate-800 dark:text-slate-100">
                        {shortcut.label}
                      </p>
                      <p className="text-[11px] text-slate-500 dark:text-slate-400">
                        {shortcut.description}
                      </p>
                    </div>
                  </div>

                  <div className="shrink-0 ml-2">
                    <div
                      className={`flex h-5 w-5 items-center justify-center rounded border transition ${
                        isSelected
                          ? 'border-indigo-600 bg-indigo-600 text-white dark:border-indigo-500 dark:bg-indigo-500'
                          : 'border-slate-300 bg-white dark:border-slate-700 dark:bg-slate-800'
                      }`}
                    >
                      {isSelected && <Check className="h-3.5 w-3.5 stroke-[3]" />}
                    </div>
                  </div>
                </button>
              );
            })}
          </div>
        </div>

        {/* Rodapé / Ações */}
        <div className="flex flex-col gap-2 pt-2 sm:flex-row sm:items-center sm:justify-between border-t border-slate-100 dark:border-slate-800">
          <Button
            type="button"
            variant="ghost"
            onClick={handleRestoreDefault}
            className="flex items-center justify-center gap-1.5 text-xs text-slate-600 hover:text-slate-900 dark:text-slate-400 dark:hover:text-slate-100"
          >
            <RotateCcw className="h-3.5 w-3.5" />
            Restaurar Padrão
          </Button>

          <div className="flex items-center justify-end gap-2">
            <Button
              type="button"
              variant="secondary"
              onClick={onClose}
              className="text-xs px-3 py-1.5"
            >
              Cancelar
            </Button>
            <Button
              type="button"
              onClick={handleSave}
              disabled={selectedIds.length === 0}
              className="text-xs px-4 py-1.5"
            >
              Salvar Alterações
            </Button>
          </div>
        </div>
      </div>
    </Modal>
  );
}
