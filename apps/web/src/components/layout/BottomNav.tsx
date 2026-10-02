import { NavLink } from 'react-router-dom';
import { NAV_ITEMS } from './nav-items';

/**
 * Barra de navegação inferior, visível apenas em telas pequenas (mobile-first).
 * Em telas >= md, a navegação lateral (Sidebar) assume o lugar.
 */
export function BottomNav() {
  return (
    <nav className="fixed inset-x-0 bottom-0 z-20 border-t border-slate-200 bg-white/95 backdrop-blur md:hidden">
      <ul className="flex items-stretch overflow-x-auto py-1 scrollbar-none">
        {NAV_ITEMS.map(({ to, label, icon: Icon }) => (
          <li key={to} className="min-w-[56px] flex-1 shrink-0">
            <NavLink
              to={to}
              end={to === '/'}
              className={({ isActive }) =>
                `flex flex-col items-center gap-1 px-1 py-1.5 text-[10px] font-medium transition-colors ${
                  isActive ? 'text-indigo-600' : 'text-slate-400 hover:text-slate-600'
                }`
              }
            >
              <Icon className="h-5 w-5 shrink-0" strokeWidth={2} />
              <span className="truncate">{label}</span>
            </NavLink>
          </li>
        ))}
      </ul>
    </nav>
  );
}
