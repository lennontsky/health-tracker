import { NavLink } from 'react-router-dom';
import { HeartPulse } from 'lucide-react';
import { NAV_ITEMS } from './nav-items';

/**
 * Navegação lateral, visível apenas em telas >= md (desktop/tablet).
 * Em mobile, a BottomNav assume o lugar.
 */
export function Sidebar() {
  return (
    <aside className="hidden w-60 shrink-0 border-r border-slate-200 bg-white md:flex md:flex-col">
      <div className="flex items-center gap-2 px-6 py-5">
        <HeartPulse className="h-6 w-6 text-indigo-600" />
        <span className="text-lg font-bold text-slate-800">Health Tracker</span>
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
                      ? 'bg-indigo-50 text-indigo-600'
                      : 'text-slate-600 hover:bg-slate-100'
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

      <div className="px-6 py-4 text-xs text-slate-400">
        100% local &amp; privado
      </div>
    </aside>
  );
}
