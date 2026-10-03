import { PageHeader } from '../components/layout/PageHeader';
import { SleepForm } from '../features/sleep/components/SleepForm';
import { SleepHistoryList } from '../features/sleep/components/SleepHistoryList';

export function SleepPage() {
  return (
    <div>
      <PageHeader
        title="Sono"
        description="Registre episódios de sono com início, fim e qualidade"
      />

      <div className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_minmax(0,1fr)]">
        <SleepForm />

        <div>
          <h2 className="mb-3 text-sm font-semibold uppercase tracking-wide text-slate-500 dark:text-slate-400">
            Histórico recente
          </h2>
          <SleepHistoryList />
        </div>
      </div>
    </div>
  );
}
