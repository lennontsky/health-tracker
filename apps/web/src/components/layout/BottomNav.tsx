import { NavLink } from 'react-router-dom';
import { Moon, Sun } from 'lucide-react';
import { NAV_ITEMS } from './nav-items';
import { useTheme } from '../../contexts/ThemeContext';

/**
 * Barra de navegação inferior, visível apenas em telas pequenas (mobile-first).
 * Em telas >= md, a navegação lateral (Sidebar) assume o lugar.
 */
export function BottomNav() {
  const { theme, toggleTheme } = useTheme();

  return (
    <nav className="fixed inset-x-0 bottom-0 z-20 border-t border-slate-200 bg-white/95 backdrop-blur transition-colors dark:border-slate-800 dark:bg-slate-900/95 md:hidden">
      <ul className="flex items-stretch overflow-x-auto py-1 scrollbar-none">
        {NAV_ITEMS.map(({ to, label, icon: Icon }) => (
          <li key={to} className="min-w-[56px] flex-1 shrink-0">
            <NavLink
              to={to}
              end={to === '/'}
              className={({ isActive }) =>
                `flex flex-col items-center gap-1 px-1 py-1.5 text-[10px] font-medium transition-colors ${
                  isActive
                    ? 'text-indigo-600 dark:text-indigo-400'
                    : 'text-slate-400 hover:text-slate-600 dark:text-slate-400 dark:hover:text-slate-200'
                }`
              }
            >
              <Icon className="h-5 w-5 shrink-0" strokeWidth={2} />
              <span className="truncate">{label}</span>
            </NavLink>
          </li>
        ))}
        <li className="min-w-[56px] flex-1 shrink-0">
          <button
            type="button"
            onClick={toggleTheme}
            className="flex w-full flex-col items-center gap-1 px-1 py-1.5 text-[10px] font-medium transition-colors text-slate-500 hover:text-slate-700 dark:text-slate-400 dark:hover:text-slate-200"
            aria-label={theme === 'dark' ? 'Alternar para tema claro' : 'Alternar para tema escuro'}
          >
            {theme === 'dark' ? (
              <Moon className="h-5 w-5 shrink-0 text-indigo-400" strokeWidth={2} />
            ) : (
              <Sun className="h-5 w-5 shrink-0 text-amber-500" strokeWidth={2} />
            )}
            <span className="truncate">{theme === 'dark' ? 'Escuro' : 'Claro'}</span>
          </button>
        </li>
      </ul>
    </nav>
  );
}
