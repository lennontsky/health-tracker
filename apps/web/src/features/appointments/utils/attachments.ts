import { formatDate } from '../../../lib/date';

export function getAttachmentExpirationInfo(expiresAtStr: string | null) {
  if (!expiresAtStr) return null;

  const expiry = new Date(expiresAtStr);
  const now = new Date();
  const diffTime = expiry.getTime() - now.getTime();
  const diffDays = Math.ceil(diffTime / (1000 * 60 * 60 * 24));

  if (diffDays < 0) {
    return {
      label: `Expirado em ${formatDate(expiresAtStr)}`,
      className:
        'bg-rose-50 text-rose-700 border-rose-200 dark:bg-rose-950/30 dark:text-rose-300 dark:border-rose-800/60',
    };
  }

  if (diffDays <= 7) {
    return {
      label: `Vence em ${diffDays === 0 ? 'hoje' : `${diffDays}d`} (${formatDate(expiresAtStr)})`,
      className:
        'bg-amber-50 text-amber-700 border-amber-200 dark:bg-amber-950/30 dark:text-amber-300 dark:border-amber-800/60',
    };
  }

  return {
    label: `Válido até ${formatDate(expiresAtStr)}`,
    className:
      'bg-emerald-50 text-emerald-700 border-emerald-200 dark:bg-emerald-950/30 dark:text-emerald-300 dark:border-emerald-800/60',
  };
}

export function calculate30DaysAhead(baseDateStr?: string): string {
  const baseDate = baseDateStr ? new Date(baseDateStr) : new Date();
  const validBase = isNaN(baseDate.getTime()) ? new Date() : baseDate;
  const future = new Date(validBase);
  future.setDate(future.getDate() + 30);
  return future.toISOString().split('T')[0];
}

export function formatAttachmentBytes(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}
