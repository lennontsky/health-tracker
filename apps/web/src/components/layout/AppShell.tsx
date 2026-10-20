import { Outlet } from 'react-router-dom';
import { Sidebar } from './Sidebar';
import { BottomNav } from './BottomNav';
import { SubjectSelector } from '../SubjectSelector';
import { EnvironmentBadge } from './EnvironmentBadge';
import { ConnectionStatusBadge, ConnectionStatusAlert } from '../../features/system/components/ConnectionStatusBadge';

/**
 * Shell principal da aplicação: Sidebar (desktop) + BottomNav (mobile) +
 * Área de conteúdo renderizada pelas rotas filhas via <Outlet />.
 */
export function AppShell() {
  return (
    <div className="flex min-h-screen bg-slate-50 text-slate-900 transition-colors dark:bg-slate-950 dark:text-slate-100">
      <EnvironmentBadge />
      <Sidebar />

      <div className="flex flex-1 flex-col">
        <main className="flex-1 overflow-y-auto px-4 pb-20 pt-6 md:px-8 md:pb-8">
          <div className="mx-auto w-full max-w-5xl">
            <div className="mb-6 space-y-3">
              <div className="flex items-center justify-between gap-3">
                <ConnectionStatusBadge />
                <SubjectSelector />
              </div>
              <ConnectionStatusAlert />
            </div>
            <Outlet />
          </div>
        </main>
      </div>

      <BottomNav />
    </div>
  );
}
