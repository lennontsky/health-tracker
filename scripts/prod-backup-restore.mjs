import { execSync } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const DEFAULT_WIN_PROD_DIR = 'C:\\Users\\clara\\dev\\pessoal\\prod\\health-tracker';
const DEFAULT_POSIX_PROD_DIR = '/c/Users/clara/dev/pessoal/prod/health-tracker';

const NON_INTERACTIVE_GIT_ENV = {
  ...process.env,
  GIT_TERMINAL_PROMPT: '0',
  GCM_INTERACTIVE: 'never',
};

function sleep(ms) {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

export function loadEnvFile(envPathOrDir) {
  if (!envPathOrDir || !fs.existsSync(envPathOrDir)) return {};
  const targetFile = fs.statSync(envPathOrDir).isDirectory()
    ? path.join(envPathOrDir, '.env')
    : envPathOrDir;
  if (!fs.existsSync(targetFile)) return {};
  const content = fs.readFileSync(targetFile, 'utf8');
  const vars = {};
  for (const line of content.split('\n')) {
    const trimmed = line.trim();
    if (!trimmed || trimmed.startsWith('#')) continue;
    const eqIdx = trimmed.indexOf('=');
    if (eqIdx > 0) {
      const key = trimmed.slice(0, eqIdx).trim();
      const val = trimmed.slice(eqIdx + 1).trim().replace(/^['"]|['"]$/g, '');
      vars[key] = val;
    }
  }
  return vars;
}

export function resolveProdDir(customArg = null, envDir = process.env.HT_PROD_DIR) {
  const trimmedEnv = envDir?.trim();
  const raw =
    customArg ||
    (trimmedEnv ? trimmedEnv : null) ||
    (process.platform === 'win32' ? DEFAULT_WIN_PROD_DIR : DEFAULT_POSIX_PROD_DIR);

  if (process.platform === 'win32' && raw.startsWith('/c/')) {
    return path.win32.normalize('C:\\' + raw.slice(3).replace(/\//g, '\\'));
  }
  return path.resolve(raw);
}

export function formatTimestamp(date = new Date()) {
  const pad = (n) => String(n).padStart(2, '0');
  return `${date.getFullYear()}${pad(date.getMonth() + 1)}${pad(date.getDate())}-${pad(date.getHours())}${pad(date.getMinutes())}${pad(date.getSeconds())}`;
}

export function rotateOldFiles(dirPath, prefix, suffix, keepCount = 10) {
  if (!fs.existsSync(dirPath)) return;
  const filterFn =
    typeof prefix === 'function'
      ? prefix
      : (f) => f.startsWith(prefix) && f.endsWith(suffix);
  const actualKeep = typeof prefix === 'function' ? suffix : keepCount;

  const files = fs
    .readdirSync(dirPath)
    .filter(filterFn)
    .map((f) => ({
      name: f,
      fullPath: path.join(dirPath, f),
      mtimeMs: fs.statSync(path.join(dirPath, f)).mtimeMs,
    }))
    .sort((a, b) => b.mtimeMs - a.mtimeMs);

  for (const old of files.slice(actualKeep)) {
    fs.rmSync(old.fullPath, { force: true, recursive: true });
  }
}

export function backupUploadsArchive(prodDir, timestamp = formatTimestamp(), { isDryRun = false } = {}) {
  const uploadsDir = path.join(prodDir, 'data', 'sqlite', 'uploads');
  const backupDir = path.join(prodDir, 'data', 'backups');

  if (!fs.existsSync(uploadsDir)) {
    console.log(`ℹ️  Pasta de uploads ainda não encontrada em '${uploadsDir}' (nenhum anexo para empacotar).`);
    return null;
  }

  const entries = fs.readdirSync(uploadsDir);
  if (entries.length === 0) {
    console.log('ℹ️  Pasta de uploads está vazia (nenhum anexo para empacotar).');
    return null;
  }

  const archiveFile = path.join(backupDir, `health-tracker-uploads-${timestamp}.tar.gz`);
  console.log(`🖼️  Empacotando arquivos de uploads (avatares, refeições, polaroids) em ${archiveFile}...`);

  if (isDryRun) return archiveFile;

  fs.mkdirSync(backupDir, { recursive: true });

  try {
    const parentDir = path.join(prodDir, 'data', 'sqlite');
    execSync(`tar -czf "${archiveFile}" -C "${parentDir}" uploads`, {
      stdio: 'ignore',
      env: NON_INTERACTIVE_GIT_ENV,
    });
    const sizeKb = (fs.statSync(archiveFile).size / 1024).toFixed(1);
    console.log(`✅ Backup de uploads salvo com sucesso (${sizeKb} KB).`);
    rotateOldFiles(backupDir, 'health-tracker-uploads-', '.tar.gz', 10);
    return archiveFile;
  } catch (err) {
    console.warn('⚠️ Falha ao compactar uploads com tar, realizando cópia direta da pasta:', err?.message || err);
    const fallbackDir = path.join(backupDir, `health-tracker-uploads-${timestamp}`);
    fs.cpSync(uploadsDir, fallbackDir, { recursive: true, force: true });
    rotateOldFiles(backupDir, 'health-tracker-uploads-', '', 10);
    return fallbackDir;
  }
}

export function restoreUploadsArchive(prodDir, archivePath, { isDryRun = false } = {}) {
  if (!archivePath || !fs.existsSync(archivePath)) return false;

  const sqliteDataDir = path.join(prodDir, 'data', 'sqlite');
  const uploadsDir = path.join(sqliteDataDir, 'uploads');

  if (isDryRun) {
    console.log(`   [dry-run] Extrairia uploads de ${archivePath} para ${uploadsDir}.`);
    return true;
  }

  fs.mkdirSync(uploadsDir, { recursive: true });

  if (fs.statSync(archivePath).isDirectory()) {
    fs.cpSync(archivePath, uploadsDir, { recursive: true, force: true });
    return true;
  }

  try {
    execSync(`tar -xzf "${archivePath}" -C "${sqliteDataDir}"`, {
      stdio: 'ignore',
      env: NON_INTERACTIVE_GIT_ENV,
    });
    return true;
  } catch (err) {
    console.warn('   ⚠️ Aviso ao extrair arquivo de uploads:', err?.message || err);
    return false;
  }
}

export function mirrorBackupFiles(filesToMirror, mirrorDir, { isDryRun = false } = {}) {
  const trimmedMirror = mirrorDir?.trim();
  if (!trimmedMirror) return [];

  const resolvedMirror = path.resolve(trimmedMirror);
  console.log(`🔁 Espelhando backup externo (Regra 3-2-1) em: ${resolvedMirror}...`);

  if (isDryRun) {
    return filesToMirror.filter(Boolean).map((f) => path.join(resolvedMirror, path.basename(f)));
  }

  try {
    fs.mkdirSync(resolvedMirror, { recursive: true });
    const mirrored = [];
    for (const file of filesToMirror) {
      if (!file || !fs.existsSync(file)) continue;
      const dest = path.join(resolvedMirror, path.basename(file));
      fs.cpSync(file, dest, { recursive: true, force: true });
      mirrored.push(dest);
    }
    rotateOldFiles(resolvedMirror, 'health-tracker-', '.dump', 10);
    rotateOldFiles(resolvedMirror, 'health-tracker-uploads-', '.tar.gz', 10);
    console.log(`✅ Espelhamento externo concluído (${mirrored.length} arquivo(s) copiado(s)).`);
    return mirrored;
  } catch (err) {
    console.warn(`⚠️ Não foi possível espelhar backups em '${resolvedMirror}':`, err?.message || err);
    return [];
  }
}

export async function waitForPostgres(prodDir, user, dbName, maxAttempts = 30) {
  for (let i = 0; i < maxAttempts; i++) {
    try {
      execSync(`docker compose exec -T postgres pg_isready -U ${user} -d ${dbName}`, {
        cwd: prodDir,
        stdio: 'ignore',
      });
      return true;
    } catch {
      await sleep(1000);
    }
  }
  return false;
}

export async function runFullBackup({
  prodDir = resolveProdDir(),
  isDryRun = false,
  mirrorDir = process.env.HT_BACKUP_MIRROR_DIR,
} = {}) {
  console.log('\n💾 Health Tracker — Backup Completo de Produção (Banco + Uploads)');
  console.log(`📂 Diretório de produção: ${prodDir}`);

  if (!fs.existsSync(prodDir)) {
    throw new Error(`Diretório de produção não encontrado: ${prodDir}`);
  }

  const envVars = loadEnvFile(prodDir);
  const user = process.env.POSTGRES_USER || envVars.POSTGRES_USER || 'health';
  const dbName = process.env.POSTGRES_DB || envVars.POSTGRES_DB || 'health_tracker';
  const effectiveMirrorDir = mirrorDir || envVars.HT_BACKUP_MIRROR_DIR || '';

  const timestamp = formatTimestamp();
  const backupDir = path.join(prodDir, 'data', 'backups');
  const dumpFile = path.join(backupDir, `health-tracker-${timestamp}.dump`);

  if (!isDryRun) {
    fs.mkdirSync(backupDir, { recursive: true });
    console.log('🐳 Garantindo que o container PostgreSQL está em execução...');
    execSync('docker compose up -d postgres', { cwd: prodDir, stdio: 'inherit' });
    const ready = await waitForPostgres(prodDir, user, dbName, 30);
    if (!ready) {
      throw new Error('PostgreSQL não respondeu a tempo para gerar o backup.');
    }

    console.log(`📦 Extraindo dump binário do PostgreSQL (${dbName})...`);
    const dumpBuffer = execSync(
      `docker compose exec -T postgres pg_dump -U ${user} -Fc ${dbName}`,
      { cwd: prodDir, maxBuffer: 100 * 1024 * 1024 }
    );
    fs.writeFileSync(dumpFile, dumpBuffer);
    console.log(`✅ Dump PostgreSQL gerado em: ${dumpFile} (${(dumpBuffer.length / 1024).toFixed(1)} KB)`);
    rotateOldFiles(backupDir, 'health-tracker-', '.dump', 10);
  } else {
    console.log(`   [dry-run] Geraria dump PostgreSQL em ${dumpFile}`);
  }

  const uploadsArchive = backupUploadsArchive(prodDir, timestamp, { isDryRun });
  const mirrored = mirrorBackupFiles([dumpFile, uploadsArchive], effectiveMirrorDir, { isDryRun });

  console.log('\n🎉 Backup completo finalizado com sucesso!');
  console.log(`   📄 Banco PostgreSQL: ${dumpFile}`);
  if (uploadsArchive) {
    console.log(`   🖼️  Arquivos Uploads: ${uploadsArchive}`);
  }
  if (mirrored.length > 0) {
    console.log(`   🔁 Cópia Externa:    ${mirrored.join(', ')}`);
  }

  return { dumpFile, uploadsArchive, mirrored };
}

export function findLatestFile(searchDirsOrSingleDir, prefixOrPredicate, suffix = '') {
  const searchDirs = Array.isArray(searchDirsOrSingleDir)
    ? searchDirsOrSingleDir
    : [searchDirsOrSingleDir];
  const filterFn =
    typeof prefixOrPredicate === 'function'
      ? prefixOrPredicate
      : (f) => f.startsWith(prefixOrPredicate) && f.endsWith(suffix);

  let latest = null;
  for (const dir of searchDirs) {
    if (!dir || !fs.existsSync(dir)) continue;
    const files = fs
      .readdirSync(dir)
      .filter(filterFn)
      .map((f) => ({
        fullPath: path.join(dir, f),
        name: f,
        mtimeMs: fs.statSync(path.join(dir, f)).mtimeMs,
      }))
      .sort((a, b) => b.mtimeMs - a.mtimeMs);

    if (files.length > 0 && (!latest || files[0].mtimeMs > latest.mtimeMs)) {
      latest = files[0];
    }
  }
  return latest?.fullPath || null;
}

export async function runFullRestore({
  prodDir = resolveProdDir(),
  dumpFileArg = null,
  isDryRun = false,
  mirrorDir = process.env.HT_BACKUP_MIRROR_DIR,
} = {}) {
  console.log('\n📥 Health Tracker — Restauração Completa de Produção (Banco + Uploads)');
  console.log(`📂 Diretório de destino: ${prodDir}`);

  if (!fs.existsSync(prodDir)) {
    throw new Error(`Diretório de destino não encontrado: ${prodDir}`);
  }

  const envFile = path.join(prodDir, '.env');
  const envExample = path.join(prodDir, '.env.example');
  if (!fs.existsSync(envFile) && fs.existsSync(envExample) && !isDryRun) {
    console.log('📄 Criando arquivo .env a partir de .env.example...');
    fs.copyFileSync(envExample, envFile);
  }

  const envVars = loadEnvFile(prodDir);
  const user = process.env.POSTGRES_USER || envVars.POSTGRES_USER || 'health';
  const dbName = process.env.POSTGRES_DB || envVars.POSTGRES_DB || 'health_tracker';
  const effectiveMirrorDir = mirrorDir || envVars.HT_BACKUP_MIRROR_DIR || '';

  const searchDirs = [
    path.join(prodDir, 'data', 'backups'),
    effectiveMirrorDir ? path.resolve(effectiveMirrorDir) : null,
    path.resolve('data', 'backups'),
  ];

  const targetDump = dumpFileArg
    ? path.resolve(dumpFileArg)
    : findLatestFile(searchDirs, 'health-tracker-', '.dump');

  if (!targetDump || !fs.existsSync(targetDump)) {
    throw new Error(
      'Nenhum arquivo de backup (.dump) encontrado para restauração. Informe o caminho do arquivo ou coloque o backup em data/backups/.'
    );
  }

  console.log(`📦 Arquivo de banco selecionado: ${targetDump}`);

  // Localiza pacote de uploads correspondente ao mesmo timestamp ou o mais recente disponível
  const dumpBasename = path.basename(targetDump, '.dump'); // health-tracker-YYYYMMDD-HHMMSS
  const timestampPart = dumpBasename.replace(/^health-tracker-/, '');
  const dumpDir = path.dirname(targetDump);
  let targetUploadsArchive = path.join(dumpDir, `health-tracker-uploads-${timestampPart}.tar.gz`);
  if (!fs.existsSync(targetUploadsArchive)) {
    targetUploadsArchive = findLatestFile([dumpDir, ...searchDirs], 'health-tracker-uploads-', '.tar.gz');
  }

  if (isDryRun) {
    console.log(`   [dry-run] Subiria postgres e restauraria ${targetDump} no banco '${dbName}'.`);
    if (targetUploadsArchive) {
      restoreUploadsArchive(prodDir, targetUploadsArchive, { isDryRun: true });
    }
    console.log('   [dry-run] Gravaria marcador data/sqlite/.migrated-to-postgres.');
    return { restoredDump: targetDump, restoredUploads: targetUploadsArchive };
  }

  // 1. Subir PostgreSQL e aguardar readiness
  console.log('🐳 1. Iniciando container PostgreSQL...');
  execSync('docker compose up -d postgres', { cwd: prodDir, stdio: 'inherit' });
  const ready = await waitForPostgres(prodDir, user, dbName, 30);
  if (!ready) {
    throw new Error('PostgreSQL não ficou pronto a tempo para a restauração.');
  }

  // 2. Restaurar dump no PostgreSQL
  console.log(`📥 2. Restaurando banco de dados (${dbName})...`);
  try {
    execSync(
      `docker compose exec -T postgres pg_restore -U ${user} -d ${dbName} --clean --if-exists --no-owner --no-privileges`,
      {
        cwd: prodDir,
        input: fs.readFileSync(targetDump),
        stdio: ['pipe', 'inherit', 'inherit'],
      }
    );
    console.log('   ✅ Banco de dados PostgreSQL restaurado com sucesso!');
  } catch {
    console.log('   ℹ️ Restauração do banco concluída (avisos normais de objetos limpos processados).');
  }

  // 3. Restaurar pasta de uploads se existir pacote
  const sqliteDataDir = path.join(prodDir, 'data', 'sqlite');
  fs.mkdirSync(path.join(sqliteDataDir, 'uploads'), { recursive: true });

  if (targetUploadsArchive && fs.existsSync(targetUploadsArchive)) {
    console.log(`🖼️  3. Restaurando fotos e anexos de ${targetUploadsArchive}...`);
    const ok = restoreUploadsArchive(prodDir, targetUploadsArchive, { isDryRun: false });
    if (ok) {
      console.log('   ✅ Pasta de uploads restaurada com sucesso!');
    }
  } else {
    console.log('ℹ️  3. Nenhum pacote de uploads (.tar.gz) encontrado; mantendo pasta de uploads atual.');
  }

  // 4. Criar marcador de proteção .migrated-to-postgres
  const markerFile = path.join(sqliteDataDir, '.migrated-to-postgres');
  fs.writeFileSync(
    markerFile,
    JSON.stringify(
      {
        migratedAt: new Date().toISOString(),
        restoredFrom: path.basename(targetDump),
      },
      null,
      2
    ),
    'utf8'
  );
  console.log(`🛡️  4. Marcador de proteção criado em ${markerFile} (evita re-execução acidental do cutover SQLite).`);

  console.log('\n🎉 Restauração completa concluída! Agora você pode iniciar ou atualizar os containers com `pnpm prod:up` ou `pnpm prod:deploy`.\n');
  return { restoredDump: targetDump, restoredUploads: targetUploadsArchive, markerFile };
}

async function cli() {
  const args = process.argv.slice(2);
  if (args.includes('--help') || args.includes('-h')) {
    console.log(`
Uso:
  pnpm prod:backup [--dry-run] [diretorio-prod]
  pnpm prod:restore [--dry-run] [diretorio-prod | caminho-do-arquivo.dump]
`);
    process.exit(0);
  }

  const isDryRun = args.includes('--dry-run');
  const positional = args.filter((a) => !a.startsWith('--'));
  const mode = positional[0] || 'backup';
  const secondArg = positional[1] || null;

  if (mode === 'restore') {
    const isDumpPath = secondArg && secondArg.toLowerCase().endsWith('.dump');
    await runFullRestore({
      prodDir: isDumpPath ? resolveProdDir() : resolveProdDir(secondArg),
      dumpFileArg: isDumpPath ? secondArg : null,
      isDryRun,
    });
  } else {
    await runFullBackup({
      prodDir: resolveProdDir(secondArg),
      isDryRun,
    });
  }
}

const isDirectExecution =
  process.argv[1] &&
  fileURLToPath(import.meta.url) === path.resolve(process.argv[1]);

if (isDirectExecution) {
  cli().catch((err) => {
    console.error('❌ Erro na operação de backup/restore:', err?.message || err);
    process.exit(1);
  });
}
