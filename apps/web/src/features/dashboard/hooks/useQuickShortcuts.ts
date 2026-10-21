import { useState, useEffect, useCallback, useMemo } from 'react';
import type { ComponentType } from 'react';
import {
  Smile,
  Activity as ActivityIcon,
  UtensilsCrossed,
  Sparkles,
  Moon,
  Cigarette,
  Pill,
  Stethoscope,
  CalendarPlus,
  Dumbbell,
} from 'lucide-react';

export type ShortcutId =
  | 'mood'
  | 'symptom'
  | 'meal'
  | 'activity'
  | 'physicalActivity'
  | 'sleep'
  | 'substance'
  | 'medication'
  | 'appointment'
  | 'event';

export type ShortcutTheme = {
  card: string;
  iconBg: string;
  textLabel: string;
  textDesc: string;
};

export type ShortcutConfig = {
  id: ShortcutId;
  label: string;
  description: string;
  icon: ComponentType<{ className?: string }>;
  theme: ShortcutTheme;
};

export const QUICK_SHORTCUTS_STORAGE_KEY = 'health-tracker:quick-shortcuts';
export const MAX_SHORTCUTS = 6;
export const MIN_SHORTCUTS = 1;

export const ALL_SHORTCUTS: ShortcutConfig[] = [
  {
    id: 'mood',
    label: '+ Humor',
    description: 'Escala clínica',
    icon: Smile,
    theme: {
      card: 'border-indigo-100 bg-indigo-50/50 hover:border-indigo-300 hover:bg-indigo-50 dark:border-indigo-900/40 dark:bg-indigo-950/20 dark:hover:border-indigo-800 dark:hover:bg-indigo-950/40',
      iconBg: 'bg-indigo-600 text-white dark:bg-indigo-600',
      textLabel: 'text-indigo-950 dark:text-indigo-200',
      textDesc: 'text-indigo-600 dark:text-indigo-400',
    },
  },
  {
    id: 'symptom',
    label: '+ Sintoma',
    description: 'Intensidade 1 a 5',
    icon: ActivityIcon,
    theme: {
      card: 'border-rose-100 bg-rose-50/50 hover:border-rose-300 hover:bg-rose-50 dark:border-rose-900/40 dark:bg-rose-950/20 dark:hover:border-rose-800 dark:hover:bg-rose-950/40',
      iconBg: 'bg-rose-600 text-white dark:bg-rose-600',
      textLabel: 'text-rose-950 dark:text-rose-200',
      textDesc: 'text-rose-600 dark:text-rose-400',
    },
  },
  {
    id: 'meal',
    label: '+ Refeição',
    description: 'Foto e descrição',
    icon: UtensilsCrossed,
    theme: {
      card: 'border-amber-100 bg-amber-50/50 hover:border-amber-300 hover:bg-amber-50 dark:border-amber-900/40 dark:bg-amber-950/20 dark:hover:border-amber-800 dark:hover:bg-amber-950/40',
      iconBg: 'bg-amber-600 text-white dark:bg-amber-600',
      textLabel: 'text-amber-950 dark:text-amber-200',
      textDesc: 'text-amber-600 dark:text-amber-400',
    },
  },
  {
    id: 'activity',
    label: '+ Atividade',
    description: 'Evento e impacto',
    icon: Sparkles,
    theme: {
      card: 'border-purple-100 bg-purple-50/50 hover:border-purple-300 hover:bg-purple-50 dark:border-purple-900/40 dark:bg-purple-950/20 dark:hover:border-purple-800 dark:hover:bg-purple-950/40',
      iconBg: 'bg-purple-600 text-white dark:bg-purple-600',
      textLabel: 'text-purple-950 dark:text-purple-200',
      textDesc: 'text-purple-600 dark:text-purple-400',
    },
  },
  {
    id: 'sleep',
    label: '+ Sono',
    description: 'Início e qualidade',
    icon: Moon,
    theme: {
      card: 'border-sky-100 bg-sky-50/50 hover:border-sky-300 hover:bg-sky-50 dark:border-sky-900/40 dark:bg-sky-950/20 dark:hover:border-sky-800 dark:hover:bg-sky-950/40',
      iconBg: 'bg-sky-600 text-white dark:bg-sky-600',
      textLabel: 'text-sky-950 dark:text-sky-200',
      textDesc: 'text-sky-600 dark:text-sky-400',
    },
  },
  {
    id: 'substance',
    label: '+ Substância',
    description: 'Café, álcool, etc.',
    icon: Cigarette,
    theme: {
      card: 'border-violet-100 bg-violet-50/50 hover:border-violet-300 hover:bg-violet-50 dark:border-violet-900/40 dark:bg-violet-950/20 dark:hover:border-violet-800 dark:hover:bg-violet-950/40',
      iconBg: 'bg-violet-600 text-white dark:bg-violet-600',
      textLabel: 'text-violet-950 dark:text-violet-200',
      textDesc: 'text-violet-600 dark:text-violet-400',
    },
  },
  {
    id: 'medication',
    label: '+ Medicamento',
    description: 'Novo registro/dose',
    icon: Pill,
    theme: {
      card: 'border-emerald-100 bg-emerald-50/50 hover:border-emerald-300 hover:bg-emerald-50 dark:border-emerald-900/40 dark:bg-emerald-950/20 dark:hover:border-emerald-800 dark:hover:bg-emerald-950/40',
      iconBg: 'bg-emerald-600 text-white dark:bg-emerald-600',
      textLabel: 'text-emerald-950 dark:text-emerald-200',
      textDesc: 'text-emerald-600 dark:text-emerald-400',
    },
  },
  {
    id: 'appointment',
    label: '+ Consulta',
    description: 'Agendar consulta',
    icon: Stethoscope,
    theme: {
      card: 'border-blue-100 bg-blue-50/50 hover:border-blue-300 hover:bg-blue-50 dark:border-blue-900/40 dark:bg-blue-950/20 dark:hover:border-blue-800 dark:hover:bg-blue-950/40',
      iconBg: 'bg-blue-600 text-white dark:bg-blue-600',
      textLabel: 'text-blue-950 dark:text-blue-200',
      textDesc: 'text-blue-600 dark:text-blue-400',
    },
  },
  {
    id: 'event',
    label: '+ Evento',
    description: 'Novo evento no calendário',
    icon: CalendarPlus,
    theme: {
      card: 'border-teal-100 bg-teal-50/50 hover:border-teal-300 hover:bg-teal-50 dark:border-teal-900/40 dark:bg-teal-950/20 dark:hover:border-teal-800 dark:hover:bg-teal-950/40',
      iconBg: 'bg-teal-600 text-white dark:bg-teal-600',
      textLabel: 'text-teal-950 dark:text-teal-200',
      textDesc: 'text-teal-600 dark:text-teal-400',
    },
  },
  {
    id: 'physicalActivity',
    label: '+ Atividade Física',
    description: 'Treino e fotos',
    icon: Dumbbell,
    theme: {
      card: 'border-orange-100 bg-orange-50/50 hover:border-orange-300 hover:bg-orange-50 dark:border-orange-900/40 dark:bg-orange-950/20 dark:hover:border-orange-800 dark:hover:bg-orange-950/40',
      iconBg: 'bg-orange-500 text-white dark:bg-orange-500',
      textLabel: 'text-orange-950 dark:text-orange-200',
      textDesc: 'text-orange-600 dark:text-orange-400',
    },
  },
];

export const SHORTCUT_MAP: Record<ShortcutId, ShortcutConfig> = ALL_SHORTCUTS.reduce(
  (acc, curr) => {
    acc[curr.id] = curr;
    return acc;
  },
  {} as Record<ShortcutId, ShortcutConfig>,
);

export const DEFAULT_SHORTCUT_IDS: ShortcutId[] = [
  'mood',
  'symptom',
  'meal',
  'activity',
  'sleep',
  'substance',
];

export function getStoredShortcutIds(): ShortcutId[] {
  if (typeof window === 'undefined') {
    return DEFAULT_SHORTCUT_IDS;
  }

  try {
    const raw = localStorage.getItem(QUICK_SHORTCUTS_STORAGE_KEY);
    if (!raw) {
      return DEFAULT_SHORTCUT_IDS;
    }
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) {
      return DEFAULT_SHORTCUT_IDS;
    }

    const validIds = parsed.filter(
      (item: unknown): item is ShortcutId =>
        typeof item === 'string' && Object.prototype.hasOwnProperty.call(SHORTCUT_MAP, item),
    );

    const uniqueIds = Array.from(new Set(validIds)).slice(0, MAX_SHORTCUTS);
    if (uniqueIds.length >= MIN_SHORTCUTS) {
      return uniqueIds;
    }
  } catch {
    // Falha de parse ou acesso ao localStorage: mantém fallback padrão
  }

  return DEFAULT_SHORTCUT_IDS;
}

export function useQuickShortcuts() {
  const [activeShortcutIds, setActiveShortcutIds] = useState<ShortcutId[]>(getStoredShortcutIds);

  useEffect(() => {
    function handleStorage(e: StorageEvent) {
      if (e.key === QUICK_SHORTCUTS_STORAGE_KEY) {
        setActiveShortcutIds(getStoredShortcutIds());
      }
    }

    window.addEventListener('storage', handleStorage);
    return () => window.removeEventListener('storage', handleStorage);
  }, []);

  const saveShortcuts = useCallback((ids: ShortcutId[]) => {
    const valid = ids.filter((id) =>
      Object.prototype.hasOwnProperty.call(SHORTCUT_MAP, id),
    );
    const unique = Array.from(new Set(valid)).slice(0, MAX_SHORTCUTS);
    const finalIds = unique.length >= MIN_SHORTCUTS ? unique : DEFAULT_SHORTCUT_IDS;

    try {
      localStorage.setItem(QUICK_SHORTCUTS_STORAGE_KEY, JSON.stringify(finalIds));
    } catch {
      // Ignora erro de cota de armazenamento
    }
    setActiveShortcutIds(finalIds);
  }, []);

  const resetToDefault = useCallback(() => {
    try {
      localStorage.removeItem(QUICK_SHORTCUTS_STORAGE_KEY);
    } catch {
      // Ignora erro
    }
    setActiveShortcutIds(DEFAULT_SHORTCUT_IDS);
  }, []);

  const activeShortcuts = useMemo(
    () => activeShortcutIds.map((id) => SHORTCUT_MAP[id]).filter(Boolean),
    [activeShortcutIds],
  );

  return {
    activeShortcutIds,
    activeShortcuts,
    saveShortcuts,
    resetToDefault,
  };
}
