import { useEffect, useState } from 'react';
import {
  DEFAULT_HUMANTRACK_FORM_TOKEN,
  DEFAULT_HUMANTRACK_NOTES_QUESTION_ID,
  DEFAULT_HUMANTRACK_SCORE_QUESTION_ID,
} from '@health-tracker/shared';
import { Modal } from '../../../components/ui/Modal';
import { Field } from '../../../components/ui/Field';
import { Button } from '../../../components/ui/Button';
import {
  useHumanTrackConfig,
  useSaveHumanTrackConfig,
  useTestHumanTrack,
} from '../hooks/useHumanTrack';
import { CheckCircle2, AlertCircle, RefreshCw, Send } from 'lucide-react';

type HumanTrackConfigModalProps = {
  open: boolean;
  onClose: () => void;
};

export function HumanTrackConfigModal({ open, onClose }: HumanTrackConfigModalProps) {
  const { data: config, isLoading } = useHumanTrackConfig();
  const saveConfig = useSaveHumanTrackConfig();
  const testConnection = useTestHumanTrack();

  const [enabled, setEnabled] = useState(false);
  const [formToken, setFormToken] = useState(DEFAULT_HUMANTRACK_FORM_TOKEN);
  const [scoreQuestionId, setScoreQuestionId] = useState(
    DEFAULT_HUMANTRACK_SCORE_QUESTION_ID,
  );
  const [notesQuestionId, setNotesQuestionId] = useState(
    DEFAULT_HUMANTRACK_NOTES_QUESTION_ID,
  );
  const [testResult, setTestResult] = useState<{
    success: boolean;
    message: string;
  } | null>(null);

  useEffect(() => {
    if (config) {
      setEnabled(config.enabled);
      setFormToken(config.formToken || DEFAULT_HUMANTRACK_FORM_TOKEN);
      setScoreQuestionId(
        config.scoreQuestionId ?? DEFAULT_HUMANTRACK_SCORE_QUESTION_ID,
      );
      setNotesQuestionId(
        config.notesQuestionId ?? DEFAULT_HUMANTRACK_NOTES_QUESTION_ID,
      );
    }
  }, [config, open]);

  function handleSave(e: React.FormEvent) {
    e.preventDefault();
    setTestResult(null);

    saveConfig.mutate(
      {
        enabled,
        formToken: formToken.trim(),
        scoreQuestionId: Number(scoreQuestionId),
        notesQuestionId: Number(notesQuestionId),
      },
      {
        onSuccess: () => {
          onClose();
        },
      },
    );
  }

  function handleTest() {
    setTestResult(null);
    testConnection.mutate(
      {
        formToken: formToken.trim(),
        scoreQuestionId: Number(scoreQuestionId),
        notesQuestionId: Number(notesQuestionId),
      },
      {
        onSuccess: (data) => {
          setTestResult(data);
        },
        onError: (err: any) => {
          setTestResult({
            success: false,
            message:
              err?.message ||
              'Não foi possível conectar com o servidor HumanTrack.',
          });
        },
      },
    );
  }

  function handleResetDefaults() {
    setFormToken(DEFAULT_HUMANTRACK_FORM_TOKEN);
    setScoreQuestionId(DEFAULT_HUMANTRACK_SCORE_QUESTION_ID);
    setNotesQuestionId(DEFAULT_HUMANTRACK_NOTES_QUESTION_ID);
    setTestResult(null);
  }

  return (
    <Modal open={open} onClose={onClose} title="Integração HumanTrack (Psicóloga)">
      <form onSubmit={handleSave} className="space-y-4">
        <p className="text-xs text-slate-600 dark:text-slate-400">
          Conecte os seus registros de humor ao formulário da sua psicóloga no
          HumanTrack. Ao registrar o humor, você poderá escolher se quer enviar ou
          manter apenas local.
        </p>

        {/* Toggle Ativação */}
        <div className="rounded-xl border border-purple-200 bg-purple-50/60 p-3.5 dark:border-purple-900/50 dark:bg-purple-950/20">
          <label className="flex items-center justify-between cursor-pointer select-none">
            <div>
              <span className="font-semibold text-sm text-purple-900 dark:text-purple-200">
                Ativar Integração HumanTrack
              </span>
              <p className="text-xs text-purple-700/80 dark:text-purple-300/70">
                Habilita a opção de envio sob demanda no formulário de humor
              </p>
            </div>
            <input
              type="checkbox"
              checked={enabled}
              onChange={(e) => setEnabled(e.target.checked)}
              className="h-5 w-5 rounded border-purple-300 text-purple-600 focus:ring-purple-500"
            />
          </label>
        </div>

        {/* Token do Formulário */}
        <Field
          id="ht-form-token"
          label="Token do Formulário (URL pública)"
          value={formToken}
          onChange={(e) => setFormToken(e.target.value)}
          placeholder="Ex: 42c7a9445f5a118da62c9d39d001af60114c2562031c31d9caf46a6856c4a6fc"
          required
        />

        {/* IDs das Perguntas */}
        <div className="grid grid-cols-2 gap-3">
          <Field
            id="ht-score-qid"
            label="ID da Pergunta (Escala)"
            type="number"
            value={scoreQuestionId}
            onChange={(e) => setScoreQuestionId(Number(e.target.value))}
            required
          />
          <Field
            id="ht-notes-qid"
            label="ID da Pergunta (Notas)"
            type="number"
            value={notesQuestionId}
            onChange={(e) => setNotesQuestionId(Number(e.target.value))}
            required
          />
        </div>

        {/* Botão de Restaurar Padrões */}
        <div className="flex justify-between items-center text-xs">
          <button
            type="button"
            onClick={handleResetDefaults}
            className="text-slate-500 hover:text-purple-600 dark:text-slate-400 dark:hover:text-purple-300 underline"
          >
            Restaurar valores padrão da psicóloga
          </button>
        </div>

        {/* Feedback de Teste */}
        {testResult && (
          <div
            className={`flex items-start gap-2 rounded-lg p-3 text-xs ${
              testResult.success
                ? 'bg-emerald-50 text-emerald-800 border border-emerald-200 dark:bg-emerald-950/30 dark:text-emerald-300 dark:border-emerald-800'
                : 'bg-rose-50 text-rose-800 border border-rose-200 dark:bg-rose-950/30 dark:text-rose-300 dark:border-rose-800'
            }`}
          >
            {testResult.success ? (
              <CheckCircle2 className="h-4 w-4 shrink-0 text-emerald-600 mt-0.5" />
            ) : (
              <AlertCircle className="h-4 w-4 shrink-0 text-rose-600 mt-0.5" />
            )}
            <div>
              <p className="font-semibold">
                {testResult.success ? 'Conexão confirmada!' : 'Falha na conexão'}
              </p>
              <p>{testResult.message}</p>
            </div>
          </div>
        )}

        {saveConfig.isError && (
          <p className="text-xs text-red-600">
            Erro ao salvar: {saveConfig.error.message}
          </p>
        )}

        {/* Ações do Modal */}
        <div className="flex flex-wrap items-center justify-between gap-2 pt-2 border-t border-slate-100 dark:border-slate-800">
          <Button
            type="button"
            variant="secondary"
            onClick={handleTest}
            disabled={testConnection.isPending || !formToken.trim()}
            className="flex items-center gap-1.5 text-xs"
          >
            {testConnection.isPending ? (
              <RefreshCw className="h-3.5 w-3.5 animate-spin" />
            ) : (
              <Send className="h-3.5 w-3.5" />
            )}
            {testConnection.isPending ? 'Testando...' : 'Testar Conexão'}
          </Button>

          <div className="flex items-center gap-2">
            <Button type="button" variant="secondary" onClick={onClose}>
              Cancelar
            </Button>
            <Button
              type="submit"
              disabled={saveConfig.isPending || isLoading}
            >
              {saveConfig.isPending ? 'Salvando...' : 'Salvar Alterações'}
            </Button>
          </div>
        </div>
      </form>
    </Modal>
  );
}
