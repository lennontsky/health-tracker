import { useEffect, useState } from 'react';
import { NavLink, useLocation } from 'react-router-dom';
import { ChevronDown, HeartPulse, Moon, Sun } from 'lucide-react';
import {
  NAV_CATEGORIES,
  NAV_TOP_ITEMS,
  isCategoryActive,
} from './nav-items';
import { useTheme } from '../../contexts/ThemeContext';
import { useCinematicEffects } from '../../contexts/CinematicEffectsContext';

export const SIDEBAR_GROUPS_STORAGE_KEY = 'health-tracker:sidebar-groups';

const COLLAPSIBLE_CATEGORIES = NAV_CATEGORIES.filter((cat) => cat.items.length > 1);

function readPersistedGroups(): Record<string, boolean> {
  if (typeof window === 'undefined') return {};
  try {
    const raw = window.localStorage.getItem(SIDEBAR_GROUPS_STORAGE_KEY);
    if (!raw) return {};
    const parsed: unknown = JSON.parse(raw);
    if (Array.isArray(parsed)) {
      return parsed.reduce<Record<string, boolean>>((acc, id) => {
        if (typeof id === 'string') {
          acc[id] = true;
        }
        return acc;
      }, {});
    }
    if (parsed && typeof parsed === 'object') {
      const record = parsed as Record<string, unknown>;
      return Object.keys(record).reduce<Record<string, boolean>>((acc, key) => {
        if (typeof record[key] === 'boolean') {
          acc[key] = record[key] as boolean;
        }
        return acc;
      }, {});
    }
    return {};
  } catch {
    return {};
  }
}

function writePersistedGroups(groups: Record<string, boolean>): void {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.setItem(SIDEBAR_GROUPS_STORAGE_KEY, JSON.stringify(groups));
  } catch {
    // Ignora falha de quota/storage privado
  }
}

/**
 * Navegação lateral, visível apenas em telas >= md (desktop/tablet).
 * Em mobile, a BottomNav assume o lugar.
 */
export function Sidebar() {
  const { theme, toggleTheme } = useTheme();
  const { triggerEffect } = useCinematicEffects();

  const handleToggleTheme = (event: React.MouseEvent<HTMLButtonElement>) => {
    const nextTheme = theme === 'dark' ? 'light' : 'dark';
    toggleTheme();
    triggerEffect(nextTheme === 'dark' ? 'theme_to_dark' : 'theme_to_light', event);
  };
  const location = useLocation();

  const [expandedGroups, setExpandedGroups] = useState<Record<string, boolean>>(() => {
    const persisted = readPersistedGroups();
    const initial: Record<string, boolean> = {};

    for (const category of COLLAPSIBLE_CATEGORIES) {
      const isActive = isCategoryActive(location.pathname, category);
      initial[category.id] = isActive ? true : Boolean(persisted[category.id]);
    }

    return initial;
  });

  useEffect(() => {
    const activeCollapsible = COLLAPSIBLE_CATEGORIES.find((cat) =>
      isCategoryActive(location.pathname, cat),
    );
    if (!activeCollapsible) return;

    setExpandedGroups((prev) => {
      const next = { ...prev, [activeCollapsible.id]: true };
      writePersistedGroups(next);
      return prev[activeCollapsible.id] ? prev : next;
    });
  }, [location.pathname]);

  const toggleGroup = (categoryId: string) => {
    setExpandedGroups((prev) => {
      const next = { ...prev, [categoryId]: !prev[categoryId] };
      writePersistedGroups(next);
      return next;
    });
  };

  return (
    <aside className="hidden w-64 shrink-0 border-r border-slate-200 bg-white transition-colors dark:border-slate-800 dark:bg-slate-900 md:sticky md:top-0 md:flex md:h-screen md:flex-col">
      <div className="flex shrink-0 items-center gap-2 border-b border-slate-100 px-6 py-5 dark:border-slate-800">
        <HeartPulse className="h-6 w-6 text-indigo-600 dark:text-indigo-400" />
        <span className="text-lg font-bold text-slate-800 dark:text-slate-100">Health Tracker</span>
      </div>

      <nav className="flex-1 space-y-3 overflow-y-auto px-3 py-3" aria-label="Navegação principal">
        <ul className="space-y-1">
          {NAV_TOP_ITEMS.map(({ to, label, icon: Icon }) => (
            <li key={to}>
              <NavLink
                to={to}
                end={to === '/'}
                className={({ isActive }) =>
                  `flex items-center gap-3 rounded-lg px-3 py-2 text-sm font-medium transition-colors ${
                    isActive
                      ? 'bg-indigo-50 text-indigo-600 font-semibold dark:bg-indigo-950/60 dark:text-indigo-400'
                      : 'text-slate-600 hover:bg-slate-100 dark:text-slate-400 dark:hover:bg-slate-800 dark:hover:text-slate-200'
                  }`
                }
              >
                <Icon className="h-5 w-5 shrink-0" strokeWidth={2} />
                <span>{label}</span>
              </NavLink>
            </li>
          ))}
        </ul>

        <div className="border-t border-slate-100 dark:border-slate-800" />

        <ul className="space-y-1.5">
          {NAV_CATEGORIES.map((category) => {
            const isSingleItem = category.items.length === 1;
            const CategoryIcon = category.icon;
            const isGroupActive = isCategoryActive(location.pathname, category);

            if (isSingleItem) {
              const singleItem = category.items[0];
              const SingleIcon = singleItem.icon;

              return (
                <li key={category.id} data-category={category.id}>
                  <NavLink
                    to={singleItem.to}
                    title={category.label}
                    className={({ isActive }) =>
                      `flex items-center gap-3 rounded-lg px-3 py-2 text-sm font-medium transition-colors ${
                        isActive
                          ? category.accent.activeItem
                          : 'text-slate-600 hover:bg-slate-100 dark:text-slate-400 dark:hover:bg-slate-800 dark:hover:text-slate-200'
                      }`
                    }
                  >
                    {({ isActive }) => (
                      <>
                        <SingleIcon
                          className={`h-5 w-5 shrink-0 ${
                            isActive ? category.accent.activeIcon : category.accent.icon
                          }`}
                          strokeWidth={2}
                        />
                        <span>{singleItem.label}</span>
                      </>
                    )}
                  </NavLink>
                </li>
              );
            }

            const isExpanded = Boolean(expandedGroups[category.id]);

            return (
              <li key={category.id} data-category={category.id}>
                <button
                  type="button"
                  onClick={() => toggleGroup(category.id)}
                  aria-expanded={isExpanded}
                  aria-controls={`sidebar-group-${category.id}`}
                  data-group-id={category.id}
                  data-group-active={isGroupActive ? 'true' : 'false'}
                  className={`flex w-full items-center gap-3 rounded-lg px-3 py-2 text-sm font-medium transition-colors ${
                    isGroupActive
                      ? category.accent.activeHeader
                      : 'text-slate-700 hover:bg-slate-100 dark:text-slate-300 dark:hover:bg-slate-800/80'
                  }`}
                >
                  <CategoryIcon
                    className={`h-5 w-5 shrink-0 ${
                      isGroupActive ? category.accent.activeIcon : category.accent.icon
                    }`}
                    strokeWidth={2}
                  />
                  <span className="flex-1 truncate text-left">{category.label}</span>
                  <ChevronDown
                    className={`h-4 w-4 shrink-0 transition-transform duration-200 ${
                      isExpanded ? 'rotate-180' : ''
                    }`}
                  />
                </button>

                {isExpanded && (
                  <ul
                    id={`sidebar-group-${category.id}`}
                    className={`mt-1 ml-3.5 space-y-0.5 border-l-2 pl-2.5 ${category.accent.border}`}
                  >
                    {category.items.map(({ to, label, icon: ItemIcon }) => (
                      <li key={to}>
                        <NavLink
                          to={to}
                          className={({ isActive }) =>
                            `flex items-center gap-2.5 rounded-lg px-2.5 py-1.5 text-sm transition-colors ${
                              isActive
                                ? category.accent.activeItem
                                : 'text-slate-600 hover:bg-slate-100 dark:text-slate-400 dark:hover:bg-slate-800/70 dark:hover:text-slate-200'
                            }`
                          }
                        >
                          {({ isActive }) => (
                            <>
                              <ItemIcon
                                className={`h-4 w-4 shrink-0 ${
                                  isActive ? category.accent.activeIcon : 'text-slate-400 dark:text-slate-500'
                                }`}
                                strokeWidth={2}
                              />
                              <span className="truncate">{label}</span>
                            </>
                          )}
                        </NavLink>
                      </li>
                    ))}
                  </ul>
                )}
              </li>
            );
          })}
        </ul>
      </nav>

      <div className="shrink-0 border-t border-slate-100 px-3 pt-2.5 pb-1 dark:border-slate-800">
        <button
          type="button"
          onClick={handleToggleTheme}
          className="flex w-full items-center justify-between rounded-lg border border-slate-200 bg-slate-50 px-3 py-2 text-sm font-medium text-slate-700 transition-colors hover:bg-slate-100 dark:border-slate-800 dark:bg-slate-800/60 dark:text-slate-200 dark:hover:bg-slate-800"
          aria-label={theme === 'dark' ? 'Alternar para tema claro' : 'Alternar para tema escuro'}
        >
          <div className="flex items-center gap-2.5">
            {theme === 'dark' ? (
              <Moon
                className="h-4 w-4 text-indigo-400 transition-transform duration-300 -rotate-12"
                strokeWidth={2}
              />
            ) : (
              <Sun
                className="h-4 w-4 text-amber-500 transition-transform duration-300 rotate-0"
                strokeWidth={2}
              />
            )}
            <span className="text-xs font-semibold">
              {theme === 'dark' ? 'Modo Escuro' : 'Modo Claro'}
            </span>
          </div>
          <div
            className={`relative inline-flex h-5 w-10 shrink-0 cursor-pointer items-center rounded-full border-2 border-transparent transition-all duration-300 ease-in-out ${
              theme === 'dark'
                ? 'bg-indigo-950 ring-1 ring-indigo-500/40'
                : 'bg-gradient-to-r from-sky-300 to-amber-200 ring-1 ring-amber-300/60'
            }`}
          >
            {theme === 'dark' && (
              <>
                <span
                  aria-hidden="true"
                  className="absolute left-1.5 top-1 h-0.5 w-0.5 rounded-full bg-indigo-100 opacity-90"
                />
                <span
                  aria-hidden="true"
                  className="absolute left-3 bottom-1 h-1 w-1 rounded-full bg-amber-200/80"
                />
              </>
            )}
            <span
              className={`inline-block h-4 w-4 transform rounded-full transition-all duration-300 ease-in-out ${
                theme === 'dark'
                  ? 'translate-x-5 bg-indigo-100 shadow-[0_0_8px_rgba(165,180,252,0.9)]'
                  : 'translate-x-0 bg-amber-400 shadow-[0_0_8px_rgba(251,191,36,0.85)]'
              }`}
            />
          </div>
        </button>
      </div>

      <div className="shrink-0 px-6 py-3 text-xs text-slate-400 dark:text-slate-500">
        100% local &amp; privado
      </div>
    </aside>
  );
}
