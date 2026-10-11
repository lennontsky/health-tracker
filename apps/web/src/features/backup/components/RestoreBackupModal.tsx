import { useState, type ChangeEvent } from 'react';
import { useQueryClient } from '@tanstack/react-query';
import { AlertTriangle, FileCheck, Layers, RefreshCw, Upload } from 'lucide-react';
import { backupDataSchema, type BackupData, type RestoreMode } from '@health-tracker/shared';
import { Button } from '../../../components/ui/Button';
import { Modal } from '../../../components/ui/Modal';
import { restoreBackup } from '../api/backup';

type RestoreBackupModalProps = {
  open: boolean;
  onClose: () => void;
  onRestored?: (summary: { mode: RestoreMode; recordCount: number }) => void;
};

export function RestoreBackupModal({ open, onClose, onRestored }: RestoreBackupModalProps) {
  const queryClient = useQueryClient();
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [parsedBackup, setParsedBackup] = useState<BackupData | null>(null);
  const [mode, setMode] = useState<RestoreMode>('replace');
  const [error, setError] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);

  function resetState() {
    setSelectedFile(null);
    setParsedBackup(null);
    setMode('replace');
    setError(null);
    setIsSubmitting(false);
  }

  function handleClose() {
    if (isSubmitting) return;
    resetState();
    onClose();
  }

  async function handleFileChange(e: ChangeEvent<HTMLInputElement>) {
    setError(null);
    const file = e.target.files?.[0];
    if (!file) {
      setSelectedFile(null);
      setParsedBackup(null);
      return;
    }

    setSelectedFile(file);
    try {
      const text = await file.text();
      const rawJson = JSON.parse(text);
      const validation = backupDataSchema.safeParse(rawJson);

      if (!validation.success) {
        setError('O arquivo selecionado não contém um schema de backup válido do Health Tracker.');
        setParsedBackup(null);
        return;
      }

      setParsedBackup(validation.data);
    } catch {
      setError('Falha ao processar o arquivo. Certifique-se de que é um arquivo JSON válido.');
      setParsedBackup(null);
    }
  }

  const totalRecords = parsedBackup
    ? Object.values(parsedBackup.data).reduce(
        (acc, list) => acc + (Array.isArray(list) ? list.length : 0),
        0,
      )
    : 0;

  async function handleConfirmRestore() {
    if (!parsedBackup) return;

    setIsSubmitting(true);
    setError(null);

    try {
      await restoreBackup({
        mode,
        backup: parsedBackup,
      });

      // Limpa e invalida todo o cache local para que a UI recarregue os novos dados
      queryClient.clear();
      await queryClient.invalidateQueries();

      if (onRestored) {
        onRestored({ mode, recordCount: totalRecords });
      }

      handleClose();
    } catch (err: any) {
      setError(err?.message || 'Ocorreu um erro ao restaurar os dados.');
    } finally {
      setIsSubmitting(false);
    }
  }

  return (
    <Modal open={open} onClose={handleClose} title="Restaurar Backup de Dados">
      <div className="space-y-4">
        {/* Upload do Arquivo */}
        <div>
          <label className="block text-xs font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400 mb-1.5">
            Arquivo de Backup (.json)
          </label>
          <div className="relative flex flex-col items-center justify-center rounded-xl border-2 border-dashed border-slate-300 bg-slate-50/50 p-4 text-center transition hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-800/40 dark:hover:bg-slate-800/70">
            <Upload className="mb-2 h-7 w-7 text-indigo-500 dark:text-indigo-400" />
            <span className="text-xs font-medium text-slate-700 dark:text-slate-200">
              {selectedFile ? selectedFile.name : 'Clique para selecionar o arquivo .json'}
            </span>
            <span className="mt-0.5 text-[11px] text-slate-400 dark:text-slate-500">
              Gerado previamente via Exportar Backup
            </span>
            <input
              type="file"
              accept=".json,application/json"
              className="absolute inset-0 cursor-pointer opacity-0"
              onChange={handleFileChange}
              disabled={isSubmitting}
            />
          </div>
        </div>

        {/* Resumo do Arquivo Validado */}
        {parsedBackup && (
          <div className="flex items-start gap-2.5 rounded-lg border border-emerald-200 bg-emerald-50/60 p-3 text-xs text-emerald-900 dark:border-emerald-900/60 dark:bg-emerald-950/30 dark:text-emerald-300">
            <FileCheck className="h-5 w-5 shrink-0 text-emerald-600 dark:text-emerald-400 mt-0.5" />
            <div>
              <p className="font-semibold">Backup identificado com sucesso</p>
              <p className="text-[11px] opacity-90">
                Versão: {parsedBackup.version} • Exportado em:{' '}
                {new Date(parsedBackup.exportedAt).toLocaleString('pt-BR')}
              </p>
              <p className="text-[11px] font-medium mt-0.5">
                Total de registros: {totalRecords}
              </p>
            </div>
          </div>
        )}

        {/* Mensagem de Erro */}
        {error && (
          <div className="flex items-start gap-2 rounded-lg border border-red-200 bg-red-50 p-3 text-xs text-red-700 dark:border-red-900/50 dark:bg-red-950/40 dark:text-red-400">
            <AlertTriangle className="h-4 w-4 shrink-0 mt-0.5 text-red-600 dark:text-red-400" />
            <span>{error}</span>
          </div>
        )}

        {/* Seleção do Modo de Restauração */}
        <div>
          <label className="block text-xs font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400 mb-2">
            Modo de Restauração
          </label>
          <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
            {/* Opção Replace */}
            <label
              className={`flex cursor-pointer flex-col justify-between rounded-xl border p-3 transition ${
                mode === 'replace'
                  ? 'border-red-500 bg-red-50/40 dark:border-red-500 dark:bg-red-950/30'
                  : 'border-slate-200 bg-white hover:bg-slate-50 dark:border-slate-800 dark:bg-slate-900 dark:hover:bg-slate-800/50'
              }`}
            >
              <div className="flex items-start justify-between">
                <span className="font-semibold text-xs text-slate-800 dark:text-slate-100 flex items-center gap-1.5">
                  <RefreshCw className="h-3.5 w-3.5 text-red-500" />
                  Substituir tudo
                </span>
                <input
                  type="radio"
                  name="restore-mode"
                  value="replace"
                  checked={mode === 'replace'}
                  onChange={() => setMode('replace')}
                  disabled={isSubmitting}
                  className="accent-red-600"
                />
              </div>
              <p className="mt-1 text-[11px] text-slate-500 dark:text-slate-400 leading-snug">
                Apaga os dados atuais e restaura exatamente o arquivo.
              </p>
            </label>

            {/* Opção Merge */}
            <label
              className={`flex cursor-pointer flex-col justify-between rounded-xl border p-3 transition ${
                mode === 'merge'
                  ? 'border-emerald-500 bg-emerald-50/40 dark:border-emerald-500 dark:bg-emerald-950/30'
                  : 'border-slate-200 bg-white hover:bg-slate-50 dark:border-slate-800 dark:bg-slate-900 dark:hover:bg-slate-800/50'
              }`}
            >
              <div className="flex items-start justify-between">
                <span className="font-semibold text-xs text-slate-800 dark:text-slate-100 flex items-center gap-1.5">
                  <Layers className="h-3.5 w-3.5 text-emerald-500" />
                  Mesclar dados
                </span>
                <input
                  type="radio"
                  name="restore-mode"
                  value="merge"
                  checked={mode === 'merge'}
                  onChange={() => setMode('merge')}
                  disabled={isSubmitting}
                  className="accent-emerald-600"
                />
              </div>
              <p className="mt-1 text-[11px] text-slate-500 dark:text-slate-400 leading-snug">
                Mantém dados locais e adiciona apenas novos registros.
              </p>
            </label>
          </div>
        </div>

        {/* Alerta contextual do modo selecionado */}
        {mode === 'replace' ? (
          <div className="rounded-lg border border-red-200 bg-red-50/70 p-2.5 text-[11px] text-red-800 dark:border-red-900/60 dark:bg-red-950/30 dark:text-red-300">
            ⚠️ <strong>Atenção Crítica:</strong> Todos os registros locais existentes serão excluídos e substituídos pelo conteúdo deste arquivo de backup.
          </div>
        ) : (
          <div className="rounded-lg border border-emerald-200 bg-emerald-50/70 p-2.5 text-[11px] text-emerald-800 dark:border-emerald-900/60 dark:bg-emerald-950/30 dark:text-emerald-300">
            ℹ️ <strong>Mesclagem Segura:</strong> Registros existentes com os mesmos identificadores permanecerão inalterados.
          </div>
        )}

        {/* Ações */}
        <div className="mt-6 flex justify-end gap-2 pt-2">
          <Button variant="secondary" onClick={handleClose} disabled={isSubmitting}>
            Cancelar
          </Button>
          <Button
            variant={mode === 'replace' ? 'danger' : 'primary'}
            onClick={handleConfirmRestore}
            disabled={!parsedBackup || isSubmitting}
          >
            {isSubmitting ? 'Restaurando...' : mode === 'replace' ? 'Substituir Dados' : 'Mesclar Dados'}
          </Button>
        </div>
      </div>
    </Modal>
  );
}
