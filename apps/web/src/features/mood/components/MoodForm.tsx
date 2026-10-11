import { useState } from 'react';
import { getMoodScaleEntry } from '@health-tracker/shared';
import { useCreateMoodLog } from '../hooks/useMood';
import { MoodScaleSelector } from './MoodScaleSelector';
import { TagInput } from '../../../components/ui/TagInput';
import { Button } from '../../../components/ui/Button';
import { Card } from '../../../components/ui/Card';
import { useHumanTrackConfig } from '../../integrations/hooks/useHumanTrack';
import { HumanTrackConfigModal } from '../../integrations/components/HumanTrackConfigModal';
import { Send, Settings } from 'lucide-react';

type MoodFormProps = {
  onSuccess?: () => void;
  unstyled?: boolean;
};

export function MoodForm({ onSuccess, unstyled = false }: MoodFormProps = {}) {
  const [score, setScore] = useState<number | null>(null);
  const [tags, setTags] = useState<string[]>([]);
  const [notes, setNotes] = useState('');
  const [sendToPsychologist, setSendToPsychologist] = useState(false);
  const [psychologistNote, setPsychologistNote] = useState('');
  const [configModalOpen, setConfigModalOpen] = useState(false);

  const createMoodLog = useCreateMoodLog();
  const { data: humanTrackConfig } = useHumanTrackConfig();

  function resetForm() {
    setScore(null);
    setTags([]);
    setNotes('');
    setSendToPsychologist(false);
    setPsychologistNote('');
  }

  function handleSubmit(event: React.FormEvent) {
    event.preventDefault();
    if (score === null) return;

    const scaleEntry = getMoodScaleEntry(score);

    createMoodLog.mutate(
      {
        score,
        label: scaleEntry?.label,
        tags,
        notes: notes.trim() || undefined,
        sendToPsychologist: sendToPsychologist || undefined,
        psychologistNote:
          sendToPsychologist && psychologistNote.trim()
            ? psychologistNote.trim()
            : undefined,
      },
      {
        onSuccess: () => {
          resetForm();
          onSuccess?.();
        },
      },
    );
  }

  const content = (
    <form onSubmit={handleSubmit} className="space-y-4">
      <div>
        <label className="mb-2 block text-sm font-medium text-slate-700 dark:text-slate-300">
          Como você está se sentindo?
        </label>
        <MoodScaleSelector value={score} onChange={setScore} />
      </div>

      <div>
        <label className="mb-2 block text-sm font-medium text-slate-700 dark:text-slate-300">
          Tags (sentimentos/gatilhos)
        </label>
        <TagInput
          value={tags}
          onChange={setTags}
          placeholder="ex: trabalho, insônia, família..."
        />
      </div>

      <div>
        <label
          htmlFor="notes"
          className="mb-2 block text-sm font-medium text-slate-700 dark:text-slate-300"
        >
          Diário (opcional)
        </label>
        <textarea
          id="notes"
          value={notes}
          onChange={(event) => setNotes(event.target.value)}
          rows={3}
          placeholder="Escreva livremente sobre como você está..."
          className="w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm text-slate-700 outline-none focus:border-indigo-400 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100 dark:placeholder:text-slate-500 dark:focus:border-indigo-500"
        />
      </div>

      {/* Integração HumanTrack (Psicóloga) */}
      {humanTrackConfig?.enabled ? (
        <div className="rounded-xl border border-purple-200 bg-purple-50/50 p-3.5 transition-all dark:border-purple-900/50 dark:bg-purple-950/20">
          <label className="flex items-start gap-3 cursor-pointer select-none">
            <input
              type="checkbox"
              checked={sendToPsychologist}
              onChange={(e) => setSendToPsychologist(e.target.checked)}
              className="mt-1 h-4 w-4 rounded border-purple-300 text-purple-600 focus:ring-purple-500 dark:border-purple-700"
            />
            <div className="flex-1 text-sm min-w-0">
              <div className="flex items-center justify-between">
                <span className="font-semibold text-purple-900 dark:text-purple-200 flex items-center gap-1.5">
                  <Send className="h-3.5 w-3.5" />
                  Enviar para psicóloga (HumanTrack)
                </span>
                <button
                  type="button"
                  onClick={() => setConfigModalOpen(true)}
                  className="text-xs text-purple-600 hover:text-purple-800 dark:text-purple-400 dark:hover:text-purple-200 flex items-center gap-1"
                  title="Configurar integração HumanTrack"
                >
                  <Settings className="h-3 w-3" />
                  Configurar
                </button>
              </div>
              <p className="text-xs text-purple-700/80 dark:text-purple-300/70 mt-0.5">
                Encaminha este registro e justificativa diretamente ao acompanhamento clínico.
              </p>
            </div>
          </label>

          {sendToPsychologist && (
            <div className="mt-3 pl-7">
              <label
                htmlFor="psychologist-note"
                className="mb-1 block text-xs font-medium text-purple-900 dark:text-purple-200"
              >
                Recado para a psicóloga (opcional)
              </label>
              <textarea
                id="psychologist-note"
                value={psychologistNote}
                onChange={(e) => setPsychologistNote(e.target.value)}
                rows={2}
                placeholder="Ex: Tive uma crise hoje de manhã, pode desconsiderar se achar estranho..."
                className="w-full rounded-lg border border-purple-200 bg-white px-3 py-1.5 text-xs text-slate-800 placeholder:text-slate-400 outline-none focus:border-purple-400 dark:border-purple-800 dark:bg-slate-900 dark:text-slate-100"
              />
            </div>
          )}
        </div>
      ) : (
        <div className="flex items-center justify-between px-1 text-xs text-slate-500 dark:text-slate-400">
          <span>Integração com formulário da psicóloga</span>
          <button
            type="button"
            onClick={() => setConfigModalOpen(true)}
            className="text-purple-600 hover:underline dark:text-purple-400 flex items-center gap-1 font-medium"
          >
            <Settings className="h-3 w-3" />
            Configurar HumanTrack
          </button>
        </div>
      )}

      {createMoodLog.isError && (
        <p className="text-sm text-red-600">
          Erro ao salvar: {createMoodLog.error.message}
        </p>
      )}

      <Button
        type="submit"
        disabled={score === null || createMoodLog.isPending}
      >
        {createMoodLog.isPending ? 'Salvando...' : 'Registrar Humor'}
      </Button>

      <HumanTrackConfigModal
        open={configModalOpen}
        onClose={() => setConfigModalOpen(false)}
      />
    </form>
  );

  if (unstyled) {
    return content;
  }

  return <Card>{content}</Card>;
}
