import { NavLink } from 'react-router-dom';
import { HeartPulse, Moon, Sun } from 'lucide-react';
import { NAV_ITEMS } from './nav-items';
import { useTheme } from '../../contexts/ThemeContext';

/**
 * Navegação lateral, visível apenas em telas >= md (desktop/tablet).
 * Em mobile, a BottomNav assume o lugar.
 */
export function Sidebar() {
  const { theme, toggleTheme } = useTheme();

  return (
    <aside className="hidden w-60 shrink-0 border-r border-slate-200 bg-white transition-colors dark:border-slate-800 dark:bg-slate-900 md:flex md:flex-col">
      <div className="flex items-center gap-2 px-6 py-5">
        <HeartPulse className="h-6 w-6 text-indigo-600 dark:text-indigo-400" />
        <span className="text-lg font-bold text-slate-800 dark:text-slate-100">Health Tracker</span>
      </div>

      <nav className="flex-1 px-3">
        <ul className="space-y-1">
          {NAV_ITEMS.map(({ to, label, icon: Icon }) => (
            <li key={to}>
              <NavLink
                to={to}
                end={to === '/'}
                className={({ isActive }) =>
                  `flex items-center gap-3 rounded-lg px-3 py-2 text-sm font-medium transition-colors ${
                    isActive
                      ? 'bg-indigo-50 text-indigo-600 dark:bg-indigo-950/60 dark:text-indigo-400'
                      : 'text-slate-600 hover:bg-slate-100 dark:text-slate-400 dark:hover:bg-slate-800 dark:hover:text-slate-200'
                  }`
                }
              >
                <Icon className="h-5 w-5" strokeWidth={2} />
                {label}
              </NavLink>
            </li>
          ))}
        </ul>
      </nav>

      <div className="px-3 py-2">
        <button
          type="button"
          onClick={toggleTheme}
          className="flex w-full items-center justify-between rounded-lg border border-slate-200 bg-slate-50 px-3 py-2 text-sm font-medium text-slate-700 transition-colors hover:bg-slate-100 dark:border-slate-800 dark:bg-slate-800/60 dark:text-slate-200 dark:hover:bg-slate-800"
          aria-label={theme === 'dark' ? 'Alternar para tema claro' : 'Alternar para tema escuro'}
        >
          <div className="flex items-center gap-2.5">
            {theme === 'dark' ? (
              <Moon className="h-4 w-4 text-indigo-400" strokeWidth={2} />
            ) : (
              <Sun className="h-4 w-4 text-amber-500" strokeWidth={2} />
            )}
            <span className="text-xs font-semibold">
              {theme === 'dark' ? 'Modo Escuro' : 'Modo Claro'}
            </span>
          </div>
          <div
            className={`relative inline-flex h-5 w-9 shrink-0 cursor-pointer rounded-full border-2 border-transparent transition-colors duration-200 ease-in-out ${
              theme === 'dark' ? 'bg-indigo-600' : 'bg-slate-300'
            }`}
          >
            <span
              className={`inline-block h-4 w-4 transform rounded-full bg-white shadow transition duration-200 ease-in-out ${
                theme === 'dark' ? 'translate-x-4' : 'translate-x-0'
              }`}
            />
          </div>
        </button>
      </div>

      <div className="px-6 py-4 text-xs text-slate-400 dark:text-slate-500">
        100% local &amp; privado
      </div>
    </aside>
  );
}
