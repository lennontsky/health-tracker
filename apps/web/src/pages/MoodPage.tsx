import { PageHeader } from '../components/layout/PageHeader';
import { MoodForm } from '../features/mood/components/MoodForm';
import { MoodHistoryList } from '../features/mood/components/MoodHistoryList';

export function MoodPage() {
  return (
    <div>
      <PageHeader
        title="Humor"
        description="Registre seu humor na escala clínica de -5 a +5"
      />

      <div className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_minmax(0,1fr)]">
        <MoodForm />

        <div>
          <h2 className="mb-3 text-sm font-semibold uppercase tracking-wide text-slate-500 dark:text-slate-400">
            Histórico recente
          </h2>
          <MoodHistoryList />
        </div>
      </div>
    </div>
  );
}
