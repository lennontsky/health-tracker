import { useState } from 'react';
import { Link } from 'react-router-dom';
import {
  CheckCircle2,
  Database,
  Download,
  ShieldCheck,
  Upload,
  Users,
} from 'lucide-react';
import type { RestoreMode } from '@health-tracker/shared';
import { PageHeader } from '../components/layout/PageHeader';
import { Button } from '../components/ui/Button';
import { Card } from '../components/ui/Card';
import { downloadBackupFile } from '../features/backup/api/backup';
import { RestoreBackupModal } from '../features/backup/components/RestoreBackupModal';
import { CinematicEffectsSettingsCard } from '../components/effects/CinematicEffectsSettingsCard';
import { OpenSourceCreditsCard } from '../components/settings/OpenSourceCreditsCard';

export function SettingsPage() {
  const [isExporting, setIsExporting] = useState(false);
  const [isRestoreModalOpen, setIsRestoreModalOpen] = useState(false);
  const [feedback, setFeedback] = useState<{
    type: 'success' | 'error';
    message: string;
  } | null>(null);

  async function handleExport() {
    setIsExporting(true);
    setFeedback(null);
    try {
      const { fileName, recordCount } = await downloadBackupFile();
      setFeedback({
        type: 'success',
        message: `Backup baixado com sucesso! Arquivo "${fileName}" contendo ${recordCount} registros.`,
      });
    } catch (err: any) {
      setFeedback({
        type: 'error',
        message: err?.message || 'Falha ao gerar o arquivo de backup.',
      });
    } finally {
      setIsExporting(false);
    }
  }

  function handleRestored({ mode, recordCount }: { mode: RestoreMode; recordCount: number }) {
    setFeedback({
      type: 'success',
      message: `Restauração concluída com sucesso! Modo ${
        mode === 'replace' ? 'Substituição' : 'Mesclagem'
      } aplicado a ${recordCount} registros. Os dados locais foram atualizados.`,
    });
  }

  return (
    <div className="space-y-6">
      <PageHeader
        title="Configurações"
        description="Gerencie backups, restauração e preferências locais do Health Tracker."
      />

      {feedback && (
        <div
          className={`flex items-start gap-3 rounded-xl border p-4 text-sm transition-all ${
            feedback.type === 'success'
              ? 'border-emerald-200 bg-emerald-50/80 text-emerald-900 dark:border-emerald-900/60 dark:bg-emerald-950/40 dark:text-emerald-300'
              : 'border-red-200 bg-red-50/80 text-red-900 dark:border-red-900/60 dark:bg-red-950/40 dark:text-red-300'
          }`}
        >
          <CheckCircle2 className="h-5 w-5 shrink-0 mt-0.5 text-emerald-600 dark:text-emerald-400" />
          <div className="flex-1">
            <p className="font-medium">{feedback.message}</p>
          </div>
          <button
            type="button"
            onClick={() => setFeedback(null)}
            className="text-xs opacity-60 hover:opacity-100"
          >
            Fechar
          </button>
        </div>
      )}

      {/* Seção Principal: Backup e Restauração */}
      <Card className="p-6">
        <div className="flex items-start gap-4">
          <div className="rounded-xl bg-indigo-50 p-3 text-indigo-600 dark:bg-indigo-950/60 dark:text-indigo-400">
            <Database className="h-6 w-6" />
          </div>
          <div className="flex-1">
            <h2 className="text-lg font-semibold text-slate-800 dark:text-slate-100">
              Backup &amp; Restauração de Dados
            </h2>
            <p className="mt-1 text-sm text-slate-500 dark:text-slate-400 leading-relaxed">
              Exporte todos os seus dados (usuários, medicamentos, sintomas, sono, finanças, listas e rotinas) em um arquivo JSON padronizado. Você pode guardar uma cópia no seu computador ou restaurar a qualquer momento.
            </p>

            <div className="mt-5 flex flex-wrap gap-3">
              <Button
                variant="primary"
                onClick={handleExport}
                disabled={isExporting}
                className="flex items-center gap-2"
              >
                <Download className="h-4 w-4" />
                {isExporting ? 'Gerando Backup...' : 'Exportar Backup (JSON)'}
              </Button>

              <Button
                variant="secondary"
                onClick={() => setIsRestoreModalOpen(true)}
                className="flex items-center gap-2"
              >
                <Upload className="h-4 w-4" />
                Restaurar Backup...
              </Button>
            </div>
          </div>
        </div>
      </Card>

      {/* Seção Informativa: Privacidade Local */}
      <Card className="p-5 border-dashed">
        <div className="flex items-start gap-3.5">
          <div className="rounded-lg bg-emerald-50 p-2.5 text-emerald-600 dark:bg-emerald-950/50 dark:text-emerald-400">
            <ShieldCheck className="h-5 w-5" />
          </div>
          <div>
            <h3 className="text-sm font-semibold text-slate-800 dark:text-slate-200">
              100% Local, Privado e Seguro
            </h3>
            <p className="mt-1 text-xs text-slate-500 dark:text-slate-400 leading-relaxed">
              Nenhuma informação de saúde ou finanças é transmitida para a nuvem ou servidores de terceiros. A exportação e a restauração de backup acontecem inteiramente dentro do seu ambiente local.
            </p>
          </div>
        </div>
      </Card>

      {/* Outras Configurações */}
      <div className="pt-2 space-y-3">
        <h3 className="text-xs font-semibold uppercase tracking-wider text-slate-400 dark:text-slate-500">
          Outras Configurações
        </h3>
        <Link
          to="/familia"
          className="group block rounded-xl border border-slate-200 bg-white p-4 transition-all hover:border-indigo-300 hover:shadow-sm dark:border-slate-800 dark:bg-slate-900 dark:hover:border-indigo-800"
        >
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-3">
              <div className="rounded-lg bg-slate-100 p-2 text-slate-600 group-hover:bg-indigo-50 group-hover:text-indigo-600 dark:bg-slate-800 dark:text-slate-300 dark:group-hover:bg-indigo-950 dark:group-hover:text-indigo-400 transition-colors">
                <Users className="h-5 w-5" />
              </div>
              <div>
                <h4 className="text-sm font-medium text-slate-800 dark:text-slate-200">
                  Configurações da Família
                </h4>
                <p className="text-xs text-slate-400 dark:text-slate-500">
                  Gerenciar membros adultos e dependentes (crianças e pets).
                </p>
              </div>
            </div>
            <span className="text-xs font-medium text-indigo-600 dark:text-indigo-400 opacity-0 group-hover:opacity-100 transition-opacity">
              Acessar &rarr;
            </span>
          </div>
        </Link>

        <CinematicEffectsSettingsCard />

        <OpenSourceCreditsCard />
      </div>

      <RestoreBackupModal
        open={isRestoreModalOpen}
        onClose={() => setIsRestoreModalOpen(false)}
        onRestored={handleRestored}
      />
    </div>
  );
}
