import { Outlet } from 'react-router-dom';
import { Sidebar } from './Sidebar';
import { BottomNav } from './BottomNav';
import { SubjectSelector } from '../SubjectSelector';

/**
 * Shell principal da aplicaǜo: Sidebar (desktop) + BottomNav (mobile) +
 * ǭrea de conteǧdo renderizada pelas rotas filhas via <Outlet />.
 */
export function AppShell() {
  return (
    <div className="flex min-h-screen bg-slate-50 text-slate-900 transition-colors dark:bg-slate-950 dark:text-slate-100">
      <Sidebar />

      <div className="flex flex-1 flex-col">
        <main className="flex-1 overflow-y-auto px-4 pb-20 pt-6 md:px-8 md:pb-8">
          <div className="mx-auto w-full max-w-5xl">
            <div className="mb-6 flex justify-end">
              <SubjectSelector />
            </div>
            <Outlet />
          </div>
        </main>
      </div>

      <BottomNav />
    </div>
  );
}
