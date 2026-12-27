import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { buildGitEnv, NON_INTERACTIVE_GIT_ENV } from './deploy-prod.mjs';
import {
  backupUploadsArchive,
  findLatestFile,
  formatTimestamp,
  loadEnvFile,
  mirrorBackupFiles,
  resolveProdDir,
  restoreUploadsArchive,
  rotateOldFiles,
} from './prod-backup-restore.mjs';

describe('scripts/prod-backup-restore & deploy-prod resilience', () => {
  let tmpDir: string;

  beforeEach(() => {
    tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), 'ht-backup-test-'));
  });

  afterEach(() => {
    if (tmpDir && fs.existsSync(tmpDir)) {
      fs.rmSync(tmpDir, { recursive: true, force: true });
    }
  });

  it('deve exportar NON_INTERACTIVE_GIT_ENV e injetar autenticacao HTTP via GITHUB_TOKEN no buildGitEnv', () => {
    expect(NON_INTERACTIVE_GIT_ENV.GIT_TERMINAL_PROMPT).toBe('0');
    expect(NON_INTERACTIVE_GIT_ENV.GCM_INTERACTIVE).toBe('never');

    const withToken = buildGitEnv({ GITHUB_TOKEN: 'ghs_test_secret_123' } as NodeJS.ProcessEnv);
    expect(withToken.GIT_CONFIG_COUNT).toBe('2');
    expect(withToken.GIT_CONFIG_KEY_0).toBe('credential.helper');
    expect(withToken.GIT_CONFIG_VALUE_0).toBe('');
    expect(withToken.GIT_CONFIG_KEY_1).toBe('http.https://github.com/.extraheader');
    expect(withToken.GIT_CONFIG_VALUE_1).toContain('AUTHORIZATION: basic ');
  });

  it('resolveProdDir deve priorizar argumento explicito, depois HT_PROD_DIR', () => {
    const customPath = path.join(tmpDir, 'custom-prod');
    const envPath = path.join(tmpDir, 'env-prod');

    expect(resolveProdDir(customPath, envPath)).toBe(path.resolve(customPath));
    expect(resolveProdDir(undefined, envPath)).toBe(path.resolve(envPath));
  });

  it('formatTimestamp deve gerar string YYYYMMDD-HHMMSS', () => {
    const fixedDate = new Date(2026, 9, 25, 3, 15, 9); // 2026-10-25 03:15:09
    expect(formatTimestamp(fixedDate)).toBe('20261025-031509');
  });

  it('loadEnvFile deve ler variaveis ignorando comentarios e aspas', () => {
    const envContent = [
      '# Comentario',
      'POSTGRES_USER=custom_user',
      'HT_BACKUP_MIRROR_DIR="E:\\Backups\\HT"',
      "SINGLE_QUOTED='valor'",
      '',
    ].join('\n');
    fs.writeFileSync(path.join(tmpDir, '.env'), envContent, 'utf8');

    const parsed = loadEnvFile(tmpDir);
    expect(parsed.POSTGRES_USER).toBe('custom_user');
    expect(parsed.HT_BACKUP_MIRROR_DIR).toBe('E:\\Backups\\HT');
    expect(parsed.SINGLE_QUOTED).toBe('valor');
  });

  it('rotateOldFiles deve manter apenas os N arquivos mais recentes', () => {
    for (let i = 1; i <= 5; i++) {
      const filePath = path.join(tmpDir, `health-tracker-2026102${i}-000000.dump`);
      fs.writeFileSync(filePath, `dump-${i}`, 'utf8');
      const mtime = new Date(2026, 9, 20 + i, 0, 0, 0);
      fs.utimesSync(filePath, mtime, mtime);
    }

    rotateOldFiles(tmpDir, (name) => name.endsWith('.dump'), 3);

    const remaining = fs.readdirSync(tmpDir).sort();
    expect(remaining).toEqual([
      'health-tracker-20261023-000000.dump',
      'health-tracker-20261024-000000.dump',
      'health-tracker-20261025-000000.dump',
    ]);
  });

  it('findLatestFile deve retornar o arquivo mais recente que satisfaz o predicado', () => {
    const fileOld = path.join(tmpDir, 'health-tracker-20261021-000000.dump');
    const fileNew = path.join(tmpDir, 'health-tracker-20261025-000000.dump');
    fs.writeFileSync(fileOld, 'old', 'utf8');
    fs.writeFileSync(fileNew, 'new', 'utf8');

    const tOld = new Date(2026, 9, 21);
    const tNew = new Date(2026, 9, 25);
    fs.utimesSync(fileOld, tOld, tOld);
    fs.utimesSync(fileNew, tNew, tNew);

    const latest = findLatestFile(tmpDir, (f) => f.endsWith('.dump'));
    expect(latest).toBe(fileNew);
  });

  it('backupUploadsArchive e restoreUploadsArchive devem empacotar e restaurar arquivos de midia', () => {
    const prodSource = path.join(tmpDir, 'prod-source');
    const uploadsDir = path.join(prodSource, 'data', 'sqlite', 'uploads');
    fs.mkdirSync(path.join(uploadsDir, 'avatars'), { recursive: true });
    fs.mkdirSync(path.join(uploadsDir, 'meals'), { recursive: true });
    fs.writeFileSync(path.join(uploadsDir, 'avatars', 'member-a.webp'), 'avatar-bytes', 'utf8');
    fs.writeFileSync(path.join(uploadsDir, 'meals', 'almoco.webp'), 'meal-bytes', 'utf8');

    const archivePath = backupUploadsArchive(prodSource, '20261025-033000', { isDryRun: false });
    expect(archivePath).toBeTruthy();
    expect(fs.existsSync(archivePath!)).toBe(true);

    // Simula restauracao em um novo servidor vazio
    const prodTarget = path.join(tmpDir, 'prod-target');
    fs.mkdirSync(prodTarget, { recursive: true });

    const restored = restoreUploadsArchive(prodTarget, archivePath!, { isDryRun: false });
    expect(restored).toBe(true);

    const restoredAvatar = path.join(prodTarget, 'data', 'sqlite', 'uploads', 'avatars', 'member-a.webp');
    const restoredMeal = path.join(prodTarget, 'data', 'sqlite', 'uploads', 'meals', 'almoco.webp');
    expect(fs.existsSync(restoredAvatar)).toBe(true);
    expect(fs.readFileSync(restoredAvatar, 'utf8')).toBe('avatar-bytes');
    expect(fs.existsSync(restoredMeal)).toBe(true);
    expect(fs.readFileSync(restoredMeal, 'utf8')).toBe('meal-bytes');
  });

  it('mirrorBackupFiles deve copiar artefatos de backup para o diretorio externo configurado', () => {
    const backupDir = path.join(tmpDir, 'backups');
    const mirrorDir = path.join(tmpDir, 'external-mirror');
    fs.mkdirSync(backupDir, { recursive: true });

    const dumpFile = path.join(backupDir, 'health-tracker-20261025-033000.dump');
    const uploadsFile = path.join(backupDir, 'health-tracker-20261025-033000.uploads.tar.gz');
    fs.writeFileSync(dumpFile, 'pg-dump-content', 'utf8');
    fs.writeFileSync(uploadsFile, 'uploads-tar-content', 'utf8');

    const mirrored = mirrorBackupFiles([dumpFile, uploadsFile], mirrorDir, { isDryRun: false });
    expect(mirrored).toHaveLength(2);
    expect(fs.existsSync(path.join(mirrorDir, 'health-tracker-20261025-033000.dump'))).toBe(true);
    expect(fs.existsSync(path.join(mirrorDir, 'health-tracker-20261025-033000.uploads.tar.gz'))).toBe(true);
  });
});
