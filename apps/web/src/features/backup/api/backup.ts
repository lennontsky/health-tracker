import type { BackupData, RestoreBackupInput } from '@health-tracker/shared';
import { api } from '../../../lib/api-client';

export async function exportBackup(): Promise<BackupData> {
  return api.get<BackupData>('/api/backup');
}

export async function downloadBackupFile(): Promise<{ fileName: string; recordCount: number }> {
  const data = await exportBackup();
  const dateStr = new Date().toISOString().split('T')[0];
  const fileName = `health-tracker-backup-${dateStr}.json`;

  const jsonString = JSON.stringify(data, null, 2);
  const blob = new Blob([jsonString], { type: 'application/json' });
  const url = URL.createObjectURL(blob);

  const anchor = document.createElement('a');
  anchor.href = url;
  anchor.download = fileName;
  document.body.appendChild(anchor);
  anchor.click();
  document.body.removeChild(anchor);
  URL.revokeObjectURL(url);

  // Calcular contagem aproximada de registros
  const recordCount = Object.values(data.data).reduce(
    (acc, cur) => acc + (Array.isArray(cur) ? cur.length : 0),
    0,
  );

  return { fileName, recordCount };
}

export async function restoreBackup(payload: RestoreBackupInput): Promise<{
  success: boolean;
  mode: string;
  restoredCounts: Record<string, number>;
  restoredAt: string;
}> {
  return api.post('/api/backup/restore', payload);
}
