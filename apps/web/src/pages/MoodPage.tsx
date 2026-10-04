import { useState } from 'react';
import { MoodForm } from '../features/mood/components/MoodForm';
import { MoodHistoryList } from '../features/mood/components/MoodHistoryList';
import { HumanTrackConfigModal } from '../features/integrations/components/HumanTrackConfigModal';
import { Button } from '../components/ui/Button';
import { Settings } from 'lucide-react';

export function MoodPage() {
  const [configModalOpen, setConfigModalOpen] = useState(false);

  return (
    <div>
      <div className="flex flex-wrap items-center justify-between gap-4 mb-6">
        <div>
          <h1 className="text-2xl font-bold text-slate-800 dark:text-slate-100">Humor</h1>
          <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">
            Registre seu humor na escala clínica de -5 a +5
          </p>
        </div>

        <Button
          type="button"
          variant="secondary"
          onClick={() => setConfigModalOpen(true)}
          className="flex items-center gap-1.5 text-xs text-purple-700 border-purple-200 hover:bg-purple-50 dark:text-purple-300 dark:border-purple-800 dark:hover:bg-purple-950/40"
        >
          <Settings className="h-3.5 w-3.5" />
          Integração HumanTrack
        </Button>
      </div>

      <div className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_minmax(0,1fr)]">
        <MoodForm />

        <div>
          <h2 className="mb-3 text-sm font-semibold uppercase tracking-wide text-slate-500 dark:text-slate-400">
            Histórico recente
          </h2>
          <MoodHistoryList />
        </div>
      </div>

      <HumanTrackConfigModal
        open={configModalOpen}
        onClose={() => setConfigModalOpen(false)}
      />
    </div>
  );
}
