import { useState } from 'react';
import type {
  AppointmentDetail,
  AttachmentCategory,
} from '@health-tracker/shared';
import { ATTACHMENT_CATEGORY_LABELS } from '@health-tracker/shared';
import {
  Download,
  ExternalLink,
  FileText,
  ImageIcon,
  Paperclip,
  Trash2,
  Upload,
  X,
} from 'lucide-react';
import {
  useDeleteAppointmentAttachment,
  useUploadAppointmentAttachment,
} from '../hooks/useAppointments';
import {
  calculate30DaysAhead,
  formatAttachmentBytes,
  getAttachmentExpirationInfo,
} from '../utils/attachments';
import { formatDate } from '../../../lib/date';
import { Button, Card, EmptyState } from '../../../components/ui';

type DraftAttachment = {
  id: string;
  file: File;
  category: AttachmentCategory;
  has30DaysExpiry: boolean;
  expiresAt: string;
};

type AppointmentDocumentsTabProps = {
  appointment: AppointmentDetail;
};

export function AppointmentDocumentsTab({
  appointment,
}: AppointmentDocumentsTabProps) {
  const [drafts, setDrafts] = useState<DraftAttachment[]>([]);
  const [attachmentError, setAttachmentError] = useState<string | null>(null);

  const uploadAttachment = useUploadAppointmentAttachment();
  const deleteAttachment = useDeleteAppointmentAttachment();

  const attachments = appointment.attachments ?? [];

  function handleFileSelect(event: React.ChangeEvent<HTMLInputElement>) {
    const files = event.target.files;
    if (!files || files.length === 0) return;

    setAttachmentError(null);
    const maxSizeBytes = 25 * 1024 * 1024;
    const next: DraftAttachment[] = [];

    for (let i = 0; i < files.length; i++) {
      const file = files[i];
      if (file.size > maxSizeBytes) {
        setAttachmentError(
          `O arquivo "${file.name}" excede o limite máximo de 25MB.`,
        );
        continue;
      }
      next.push({
        id: crypto.randomUUID(),
        file,
        category: 'prescription',
        has30DaysExpiry: false,
        expiresAt: '',
      });
    }

    setDrafts((prev) => [...prev, ...next]);
    event.target.value = '';
  }

  function updateDraft(id: string, updates: Partial<DraftAttachment>) {
    setDrafts((prev) =>
      prev.map((item) => (item.id === id ? { ...item, ...updates } : item)),
    );
  }

  function toggle30DaysExpiry(id: string, checked: boolean) {
    updateDraft(id, {
      has30DaysExpiry: checked,
      expiresAt: checked ? calculate30DaysAhead(appointment.appointmentAt) : '',
    });
  }

  async function handleUploadAll() {
    if (drafts.length === 0) return;
    for (const draft of drafts) {
      const formData = new FormData();
      formData.append('file', draft.file);
      formData.append('category', draft.category);
      if (draft.expiresAt) {
        formData.append('expiresAt', new Date(draft.expiresAt).toISOString());
      }
      await uploadAttachment.mutateAsync({
        appointmentId: appointment.id,
        formData,
      });
    }
    setDrafts([]);
  }

  return (
    <Card className="space-y-5 p-5 sm:p-6">
      <div>
        <h2 className="text-base font-semibold text-slate-800 dark:text-slate-100">
          Documentos e Receitas
        </h2>
        <p className="text-xs text-slate-500 dark:text-slate-400">
          Anexe pedidos de exames para levar à consulta ou guarde receitas, atestados e laudos recebidos.
        </p>
      </div>

      {attachments.length === 0 ? (
        <EmptyState
          icon={<Paperclip className="h-5 w-5" />}
          title="Nenhum documento anexado"
          description="Envie PDFs ou imagens (receitas, exames, laudos) para manter tudo organizado nesta consulta."
        />
      ) : (
        <ul className="space-y-2.5">
          {attachments.map((attachment) => {
            const isImage = attachment.fileType.startsWith('image/');
            const expiryInfo = getAttachmentExpirationInfo(attachment.expiresAt);

            return (
              <li
                key={attachment.id}
                className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-slate-200/80 bg-white p-3 text-xs dark:border-slate-800 dark:bg-slate-900"
              >
                <div className="flex min-w-0 items-center gap-2.5">
                  {isImage ? (
                    <ImageIcon className="h-4 w-4 shrink-0 text-indigo-500 dark:text-indigo-400" />
                  ) : (
                    <FileText className="h-4 w-4 shrink-0 text-indigo-500 dark:text-indigo-400" />
                  )}
                  <div className="min-w-0">
                    <p className="truncate font-medium text-slate-800 dark:text-slate-100">
                      {attachment.fileName}
                    </p>
                    <div className="mt-1 flex flex-wrap items-center gap-1.5">
                      <span className="rounded bg-slate-100 px-1.5 py-0.5 text-[10px] font-medium text-slate-600 dark:bg-slate-800 dark:text-slate-300">
                        {ATTACHMENT_CATEGORY_LABELS[attachment.category]}
                      </span>
                      <span className="text-[10px] text-slate-400 dark:text-slate-500">
                        {formatAttachmentBytes(attachment.fileSize)}
                      </span>
                      {expiryInfo ? (
                        <span
                          className={`rounded border px-1.5 py-0.5 text-[10px] font-medium ${expiryInfo.className}`}
                        >
                          {expiryInfo.label}
                        </span>
                      ) : attachment.expiresAt ? (
                        <span className="text-[10px] text-slate-400 dark:text-slate-500">
                          Válido até {formatDate(attachment.expiresAt)}
                        </span>
                      ) : null}
                    </div>
                  </div>
                </div>

                <div className="flex shrink-0 items-center gap-1">
                  <a
                    href={attachment.filePath}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="rounded-lg p-1.5 text-slate-400 hover:bg-indigo-50 hover:text-indigo-600 dark:hover:bg-indigo-950/40 dark:hover:text-indigo-400"
                    title="Visualizar documento"
                  >
                    <ExternalLink className="h-4 w-4" />
                  </a>
                  <a
                    href={attachment.filePath}
                    download={attachment.fileName}
                    className="rounded-lg p-1.5 text-slate-400 hover:bg-indigo-50 hover:text-indigo-600 dark:hover:bg-indigo-950/40 dark:hover:text-indigo-400"
                    title="Baixar documento"
                  >
                    <Download className="h-4 w-4" />
                  </a>
                  <button
                    type="button"
                    onClick={() =>
                      deleteAttachment.mutate({
                        appointmentId: appointment.id,
                        attachmentId: attachment.id,
                      })
                    }
                    className="rounded-lg p-1.5 text-slate-400 hover:bg-rose-50 hover:text-rose-600 dark:hover:bg-rose-950/40 dark:hover:text-rose-400"
                    title="Excluir anexo"
                  >
                    <Trash2 className="h-4 w-4" />
                  </button>
                </div>
              </li>
            );
          })}
        </ul>
      )}

      {drafts.length > 0 && (
        <div className="space-y-3 rounded-xl border border-indigo-200/80 bg-indigo-50/40 p-4 dark:border-indigo-900/40 dark:bg-indigo-950/20">
          <div className="flex items-center justify-between gap-2">
            <p className="text-xs font-semibold uppercase tracking-wider text-indigo-700 dark:text-indigo-300">
              Novos arquivos para envio ({drafts.length})
            </p>
            <Button
              type="button"
              onClick={handleUploadAll}
              disabled={uploadAttachment.isPending}
              className="text-xs"
            >
              <Upload className="h-3.5 w-3.5" />
              {uploadAttachment.isPending ? 'Enviando...' : 'Enviar arquivos'}
            </Button>
          </div>

          <div className="space-y-2.5">
            {drafts.map((draft) => (
              <div
                key={draft.id}
                className="space-y-2.5 rounded-lg border border-slate-200 bg-white p-3 text-xs dark:border-slate-800 dark:bg-slate-900"
              >
                <div className="flex items-start justify-between gap-2">
                  <div className="flex min-w-0 items-center gap-2">
                    <Paperclip className="h-4 w-4 shrink-0 text-indigo-500 dark:text-indigo-400" />
                    <span className="truncate font-medium text-slate-700 dark:text-slate-200">
                      {draft.file.name}
                    </span>
                    <span className="shrink-0 text-slate-400 dark:text-slate-500">
                      ({formatAttachmentBytes(draft.file.size)})
                    </span>
                  </div>
                  <button
                    type="button"
                    onClick={() =>
                      setDrafts((prev) => prev.filter((item) => item.id !== draft.id))
                    }
                    className="rounded p-1 text-slate-400 hover:bg-rose-50 hover:text-rose-500 dark:hover:bg-rose-950/40"
                    title="Remover arquivo"
                  >
                    <X className="h-3.5 w-3.5" />
                  </button>
                </div>

                <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
                  <div>
                    <label className="mb-1 block text-[11px] font-medium text-slate-500 dark:text-slate-400">
                      Tipo de documento
                    </label>
                    <select
                      value={draft.category}
                      onChange={(e) =>
                        updateDraft(draft.id, {
                          category: e.target.value as AttachmentCategory,
                        })
                      }
                      className="w-full rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs text-slate-700 outline-none focus:border-indigo-400 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100 dark:focus:border-indigo-500"
                    >
                      {Object.entries(ATTACHMENT_CATEGORY_LABELS).map(
                        ([catValue, catLabel]) => (
                          <option key={catValue} value={catValue}>
                            {catLabel}
                          </option>
                        ),
                      )}
                    </select>
                  </div>

                  <div>
                    <label className="mb-1 block text-[11px] font-medium text-slate-500 dark:text-slate-400">
                      Validade (opcional)
                    </label>
                    <input
                      type="date"
                      value={draft.expiresAt}
                      onChange={(e) =>
                        updateDraft(draft.id, {
                          expiresAt: e.target.value,
                          has30DaysExpiry: false,
                        })
                      }
                      className="w-full rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs text-slate-700 outline-none focus:border-indigo-400 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100 dark:focus:border-indigo-500"
                    />
                  </div>
                </div>

                <label className="flex cursor-pointer items-center gap-2 pt-0.5">
                  <input
                    type="checkbox"
                    checked={draft.has30DaysExpiry}
                    onChange={(e) => toggle30DaysExpiry(draft.id, e.target.checked)}
                    className="h-3.5 w-3.5 rounded border-slate-300 text-indigo-600 focus:ring-indigo-500 dark:border-slate-700 dark:bg-slate-800"
                  />
                  <span className="font-medium text-slate-600 dark:text-slate-300">
                    Esse documento tem validade de 30 dias
                  </span>
                </label>
              </div>
            ))}
          </div>
        </div>
      )}

      <label className="flex cursor-pointer flex-col items-center justify-center gap-1.5 rounded-xl border-2 border-dashed border-slate-200 p-5 text-center transition-colors hover:border-indigo-400 hover:bg-slate-50 dark:border-slate-700 dark:hover:border-indigo-500 dark:hover:bg-slate-800/50">
        <Upload className="h-5 w-5 text-slate-400 dark:text-slate-500" />
        <span className="text-xs font-medium text-slate-600 dark:text-slate-300">
          Clique para anexar receitas, pedidos de exame ou laudos
        </span>
        <span className="text-[11px] text-slate-400 dark:text-slate-500">
          PDF, JPG, PNG, WEBP (até 25MB cada)
        </span>
        <input
          type="file"
          multiple
          accept=".pdf,image/jpeg,image/png,image/webp"
          onChange={handleFileSelect}
          className="hidden"
        />
      </label>

      {(attachmentError || uploadAttachment.error) && (
        <p className="text-xs font-medium text-rose-600 dark:text-rose-400" role="alert">
          {attachmentError ?? uploadAttachment.error?.message}
        </p>
      )}
    </Card>
  );
}
