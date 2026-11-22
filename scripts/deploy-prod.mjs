import { execSync, spawn } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import {
  backupUploadsArchive,
  loadEnvFile,
  mirrorBackupFiles,
} from './prod-backup-restore.mjs';

const args = process.argv.slice(2);
const isDryRun = args.includes('--dry-run') || process.env.IS_DRY_RUN === 'true';
const customDirArg = args.find((a) => !a.startsWith('--'));

export function buildGitEnv(baseEnv = process.env) {
  const env = {
    ...baseEnv,
    GIT_TERMINAL_PROMPT: '0',
    GCM_INTERACTIVE: 'never',
  };

  const token = baseEnv.GITHUB_TOKEN?.trim() || baseEnv.GH_TOKEN?.trim();
  if (token) {
    const basicAuth = Buffer.from(`x-access-token:${token}`, 'utf8').toString('base64');
    env.GIT_CONFIG_COUNT = '2';
    env.GIT_CONFIG_KEY_0 = 'credential.helper';
    env.GIT_CONFIG_VALUE_0 = '';
    env.GIT_CONFIG_KEY_1 = 'http.https://github.com/.extraheader';
    env.GIT_CONFIG_VALUE_1 = `AUTHORIZATION: basic ${basicAuth}`;
  }

  return env;
}

export const NON_INTERACTIVE_GIT_ENV = buildGitEnv(process.env);

const DEFAULT_WIN_PROD_DIR = 'C:\\Users\\clara\\dev\\pessoal\\prod\\health-tracker';
const DEFAULT_POSIX_PROD_DIR = '/opt/health-tracker';

export function resolveProdDir(customArg = customDirArg, envDir = process.env.HT_PROD_DIR) {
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

export function isDockerRunning() {
  try {
    execSync('docker version', { stdio: 'ignore', timeout: 6000 });
    return true;
  } catch {
    return false;
  }
}

function sleep(ms) {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

export async function ensureDockerRunning() {
  if (isDockerRunning()) {
    console.log('🐳 Motor do Docker já está em execução.');
    return;
  }

  if (process.platform === 'win32') {
    console.log('⚠️  Docker Desktop está fechado. Iniciando o Docker Desktop automaticamente...');

    if (isDryRun) {
      console.log('   [dry-run] Iniciaria C:\\Program Files\\Docker\\Docker\\Docker Desktop.exe e aguardaria o motor ficar pronto.');
      return;
    }

    const dockerDesktopPath = 'C:\\Program Files\\Docker\\Docker\\Docker Desktop.exe';
    if (fs.existsSync(dockerDesktopPath)) {
      const child = spawn(dockerDesktopPath, [], {
        detached: true,
        stdio: 'ignore',
      });
      child.unref();
    } else {
      console.error('❌ Não foi possível localizar o executável do Docker Desktop automaticamente. Abra o Docker Desktop e tente novamente.');
      process.exit(1);
    }

    console.log('⏳ Aguardando o motor do Docker ficar pronto (até 90s)...');
    for (let attempt = 1; attempt <= 30; attempt++) {
      await sleep(3000);
      if (isDockerRunning()) {
        console.log('✅ Docker Desktop iniciado e pronto!');
        return;
      }
      process.stdout.write(`   ...aguardando Docker (${attempt * 3}s)\r`);
    }

    console.error('\n❌ Tempo esgotado aguardando o Docker Desktop iniciar.');
    process.exit(1);
  } else {
    console.error('❌ O daemon do Docker não está ativo.');
    console.error('💡 Dica no Linux: Inicie o serviço Docker com "sudo systemctl start docker" ou "systemctl --user start docker".');
    process.exit(1);
  }
}

export function runCommand(command, cwd) {
  if (isDryRun) {
    console.log(`   [dry-run] (${cwd}) $ ${command}`);
    return;
  }
  execSync(command, { cwd, stdio: 'inherit', env: buildGitEnv() });
}

export function getPreviousCommit(prodDir) {
  try {
    return execSync('git rev-parse HEAD', {
      cwd: prodDir,
      encoding: 'utf8',
      env: buildGitEnv(),
    }).trim();
  } catch (err) {
    console.warn('⚠️ Não foi possível determinar o commit anterior:', err?.message || err);
    return null;
  }
}

export function backupSqlite(prodDir) {
  const dbFile = path.join(prodDir, 'data', 'sqlite', 'health-tracker.db');
  const backupDir = path.join(prodDir, 'data', 'backups');

  if (!fs.existsSync(dbFile)) {
    return null;
  }

  const now = new Date();
  const pad = (n) => String(n).padStart(2, '0');
  const timestamp = `${now.getFullYear()}${pad(now.getMonth() + 1)}${pad(now.getDate())}-${pad(now.getHours())}${pad(now.getMinutes())}${pad(now.getSeconds())}`;
  const backupFile = path.join(backupDir, `health-tracker-${timestamp}.db`);

  console.log(`💾 Criando backup preventivo do SQLite em ${backupFile}...`);
  if (isDryRun) return backupFile;

  fs.mkdirSync(backupDir, { recursive: true });
  fs.copyFileSync(dbFile, backupFile);

  const backups = fs
    .readdirSync(backupDir)
    .filter((f) => f.startsWith('health-tracker-') && f.endsWith('.db'))
    .map((f) => ({
      name: f,
      fullPath: path.join(backupDir, f),
      mtimeMs: fs.statSync(path.join(backupDir, f)).mtimeMs,
    }))
    .sort((a, b) => b.mtimeMs - a.mtimeMs);

  for (const old of backups.slice(5)) {
    fs.rmSync(old.fullPath, { force: true });
  }

  return backupFile;
}

export function backupPostgres(prodDir) {
  const backupDir = path.join(prodDir, 'data', 'backups');
  const envVars = loadEnvFile(prodDir);
  const effectiveMirrorDir =
    process.env.HT_BACKUP_MIRROR_DIR || envVars.HT_BACKUP_MIRROR_DIR || '';
  const now = new Date();
  const pad = (n) => String(n).padStart(2, '0');
  const timestamp = `${now.getFullYear()}${pad(now.getMonth() + 1)}${pad(now.getDate())}-${pad(now.getHours())}${pad(now.getMinutes())}${pad(now.getSeconds())}`;
  const backupFile = path.join(backupDir, `health-tracker-${timestamp}.dump`);

  console.log(`💾 Criando backup preventivo do PostgreSQL em ${backupFile}...`);
  if (isDryRun) {
    const uploadsArchive = backupUploadsArchive(prodDir, timestamp, { isDryRun: true });
    if (effectiveMirrorDir) {
      mirrorBackupFiles([backupFile, uploadsArchive], effectiveMirrorDir, { isDryRun: true });
    }
    return backupFile;
  }

  fs.mkdirSync(backupDir, { recursive: true });

  try {
    const user = process.env.POSTGRES_USER || envVars.POSTGRES_USER || 'health';
    const dbName = process.env.POSTGRES_DB || envVars.POSTGRES_DB || 'health_tracker';
    const dumpBuffer = execSync(
      `docker compose exec -T postgres pg_dump -U ${user} -Fc ${dbName}`,
      { cwd: prodDir, maxBuffer: 100 * 1024 * 1024 }
    );
    fs.writeFileSync(backupFile, dumpBuffer);
    console.log(`✅ Backup PostgreSQL salvo com sucesso (${(dumpBuffer.length / 1024).toFixed(1)} KB).`);

    const backups = fs
      .readdirSync(backupDir)
      .filter((f) => f.startsWith('health-tracker-') && f.endsWith('.dump'))
      .map((f) => ({
        name: f,
        fullPath: path.join(backupDir, f),
        mtimeMs: fs.statSync(path.join(backupDir, f)).mtimeMs,
      }))
      .sort((a, b) => b.mtimeMs - a.mtimeMs);

    for (const old of backups.slice(10)) {
      fs.rmSync(old.fullPath, { force: true });
    }

    const uploadsArchive = backupUploadsArchive(prodDir, timestamp, { isDryRun: false });
    if (effectiveMirrorDir) {
      mirrorBackupFiles([backupFile, uploadsArchive], effectiveMirrorDir, { isDryRun: false });
    }

    return backupFile;
  } catch (err) {
    console.warn('⚠️ Não foi possível criar backup do PostgreSQL via pg_dump:', err?.message || err);
    return null;
  }
}

export async function performCutoverIfNeeded(prodDir) {
  const sqliteDbFile = path.join(prodDir, 'data', 'sqlite', 'health-tracker.db');
  const markerFile = path.join(prodDir, 'data', 'sqlite', '.migrated-to-postgres');

  if (!fs.existsSync(sqliteDbFile)) {
    return { needed: false, performed: false, markerCreated: false };
  }

  if (fs.existsSync(markerFile)) {
    return { needed: false, performed: false, markerCreated: false };
  }

  console.log('\n─────────────────────────────────────────────────────────────');
  console.log('🔄 CUTOVER DETECTADO: Banco SQLite encontrado sem migração prévia.');
  console.log('🚀 Iniciando processo de migração segura para PostgreSQL 17...');
  console.log('─────────────────────────────────────────────────────────────');

  if (isDryRun) {
    console.log('   [dry-run] Subiria postgres, aguardaria healthcheck, executaria ETL e criaria .migrated-to-postgres.');
    return { needed: true, performed: true, markerCreated: false };
  }

  // 1. Garante que o PostgreSQL esteja em execução
  console.log('   1. Inicializando container PostgreSQL...');
  runCommand('docker compose up -d postgres', prodDir);

  // 2. Aguarda o PostgreSQL ficar pronto
  console.log('   2. Aguardando PostgreSQL ficar pronto para conexões...');
  const user = process.env.POSTGRES_USER || 'health';
  const dbName = process.env.POSTGRES_DB || 'health_tracker';
  let isReady = false;
  for (let i = 0; i < 30; i++) {
    try {
      execSync(`docker compose exec -T postgres pg_isready -U ${user} -d ${dbName}`, {
        cwd: prodDir,
        stdio: 'ignore',
      });
      isReady = true;
      break;
    } catch {
      await sleep(1000);
    }
  }

  if (!isReady) {
    throw new Error('PostgreSQL não ficou pronto a tempo para o cutover.');
  }
  console.log('   ✅ PostgreSQL pronto!');

  // 3. Constrói a imagem da aplicação
  console.log('   3. Construindo imagem atualizada para executar o ETL...');
  runCommand('docker compose build health-tracker', prodDir);

  // 4. Executa o script de ETL dentro do container da aplicação
  console.log('   4. Executando motor de ETL SQLite ➜ PostgreSQL...');
  runCommand(
    'docker compose run --rm health-tracker node apps/api/dist/etl.js --source /app/apps/api/data/health-tracker.db --truncate-target',
    prodDir
  );

  // 5. Grava o marcador de migração
  fs.writeFileSync(
    markerFile,
    JSON.stringify(
      {
        migratedAt: new Date().toISOString(),
        source: 'data/sqlite/health-tracker.db',
      },
      null,
      2
    ),
    'utf8'
  );

  console.log('   ✅ Cutover concluído com 100% de sucesso!');
  console.log(`   📝 Marcador criado em ${markerFile}`);
  console.log('   📁 Banco SQLite original mantido intacto como arquivo histórico.');
  console.log('─────────────────────────────────────────────────────────────\n');

  return { needed: true, performed: true, markerCreated: true };
}

export async function waitForHealthCheck(maxSeconds = 45) {
  const prodPort = process.env.PROD_PORT || '4242';
  const portSuffix = prodPort === '80' ? '' : `:${prodPort}`;

  if (isDryRun) {
    console.log(`   [dry-run] Aguardaria health check em http://127.0.0.1${portSuffix}/api/health (status: ok)`);
    return true;
  }

  console.log('🩺 Verificando integridade da aplicação (health check)...');
  const startTime = Date.now();
  const maxMs = maxSeconds * 1000;
  const healthUrls = [
    `http://127.0.0.1${portSuffix}/api/health`,
    `http://localhost${portSuffix}/api/health`,
  ];

  let lastError = null;
  while (Date.now() - startTime < maxMs) {
    for (const url of healthUrls) {
      try {
        const controller = new AbortController();
        const timeoutId = setTimeout(() => controller.abort(), 2500);
        const res = await fetch(url, { signal: controller.signal });
        clearTimeout(timeoutId);

        if (res.ok) {
          const data = await res.json().catch(() => null);
          if (data && data.status === 'ok') {
            console.log(`✅ Health check aprovado com sucesso via ${url}!`);
            return true;
          }
        }
      } catch (err) {
        lastError = err?.message || String(err);
      }
    }
    await sleep(3000);
    const elapsed = Math.round((Date.now() - startTime) / 1000);
    process.stdout.write(`   ...aguardando inicialização dos serviços (${elapsed}s)\r`);
  }

  console.error(`\n❌ Falha no health check após ${maxSeconds}s. Último erro: ${lastError}`);
  return false;
}

export async function rollback({
  prodDir,
  previousCommit,
  backupSqliteFile,
  backupPostgresFile,
  cutoverMarkerCreated,
  failureReason,
}) {
  console.error('\n─────────────────────────────────────────────────────────────');
  console.error(`🚨 FALHA NO DEPLOY: ${failureReason}`);
  console.error('🔄 Iniciando procedimento de Rollback automático...');
  console.error('─────────────────────────────────────────────────────────────');

  if (isDryRun) {
    console.log('   [dry-run] Executaria rollback completo (down, restauração do banco, checkout do commit anterior e up -d).');
    return;
  }

  try {
    console.log('   1. Derrubando containers com falha (docker compose down)...');
    execSync('docker compose down', { cwd: prodDir, stdio: 'inherit' });
  } catch (err) {
    console.error('   ⚠️ Falha ao derrubar containers durante o rollback:', err?.message || err);
  }

  if (cutoverMarkerCreated) {
    const markerFile = path.join(prodDir, 'data', 'sqlite', '.migrated-to-postgres');
    if (fs.existsSync(markerFile)) {
      console.log('   2. Removendo marcador de cutover incompleto para permitir nova tentativa...');
      fs.rmSync(markerFile, { force: true });
    }
  }

  if (backupPostgresFile && fs.existsSync(backupPostgresFile)) {
    try {
      console.log(`   3. Restaurando PostgreSQL a partir do backup: ${backupPostgresFile}...`);
      execSync('docker compose up -d postgres', { cwd: prodDir, stdio: 'inherit' });
      await sleep(3000);
      const user = process.env.POSTGRES_USER || 'health';
      const dbName = process.env.POSTGRES_DB || 'health_tracker';
      execSync(
        `docker compose exec -T postgres pg_restore -U ${user} -d ${dbName} --clean --if-exists`,
        {
          cwd: prodDir,
          input: fs.readFileSync(backupPostgresFile),
          stdio: ['pipe', 'inherit', 'inherit'],
        }
      );
      console.log('   ✅ Banco PostgreSQL restaurado com sucesso.');
    } catch (err) {
      console.error('   ❌ Falha ao restaurar banco PostgreSQL durante o rollback:', err?.message || err);
    }
  }

  if (backupSqliteFile && fs.existsSync(backupSqliteFile)) {
    try {
      const dbFile = path.join(prodDir, 'data', 'sqlite', 'health-tracker.db');
      console.log(`   4. Restaurando banco SQLite a partir do backup: ${backupSqliteFile}...`);
      fs.copyFileSync(backupSqliteFile, dbFile);
      console.log('   ✅ Banco SQLite restaurado com sucesso.');
    } catch (err) {
      console.error('   ❌ Falha ao restaurar banco SQLite durante o rollback:', err?.message || err);
    }
  }

  if (previousCommit) {
    try {
      console.log(`   5. Retornando repositório para o commit anterior: ${previousCommit}...`);
      execSync(`git checkout ${previousCommit}`, {
        cwd: prodDir,
        stdio: 'inherit',
        env: buildGitEnv(),
      });
      console.log('   ✅ Repositório revertido para o commit anterior com sucesso.');
    } catch (err) {
      console.error('   ❌ Falha ao reverter Git para commit anterior:', err?.message || err);
    }
  }

  try {
    console.log('   6. Reiniciando containers da versão estável anterior (docker compose up -d)...');
    execSync('docker compose up -d', { cwd: prodDir, stdio: 'inherit' });
    console.log('   ✅ Containers estáveis anteriores reativados.');
  } catch (err) {
    console.error('   ❌ Falha ao reativar containers da versão anterior:', err?.message || err);
  }

  console.error('❌ O deploy falhou e o sistema foi revertido para a versão anterior estável.\n');
}

async function main() {
  const prodDir = resolveProdDir();

  console.log('\n🚀 Health Tracker — Deploy de Produção Local');
  console.log(`📂 Diretório alvo: ${prodDir}`);

  if (!fs.existsSync(prodDir)) {
    console.error(`❌ Erro: O diretório de produção '${prodDir}' não foi encontrado.`);
    console.error('💡 Dica: Defina a variável HT_PROD_DIR ou passe o caminho como argumento.');
    process.exit(1);
  }

  await ensureDockerRunning();

  const gitDir = path.join(prodDir, '.git');
  if (!fs.existsSync(gitDir)) {
    console.error(`❌ Erro: '${prodDir}' não é um repositório Git válido.`);
    process.exit(1);
  }

  const rawStatus = execSync('git status --porcelain', {
    cwd: prodDir,
    encoding: 'utf8',
    env: buildGitEnv(),
  });
  const dirty = rawStatus
    .split('\n')
    .map((line) => line.trim())
    .filter((line) => line && !line.startsWith('?? data/'))
    .join('\n');
  if (dirty) {
    console.error(`❌ Erro: Existem alterações locais não commitadas em '${prodDir}':\n${dirty}`);
    console.error('💡 Faça commit/stash ou limpe o diretório de produção antes de atualizar.');
    process.exit(1);
  }

  const previousCommit = getPreviousCommit(prodDir);
  let backupSqliteFile = null;
  let backupPostgresFile = null;
  let cutoverMarkerCreated = false;

  try {
    console.log("🔄 Atualizando branch 'main' a partir de origin/main...");
    runCommand('git fetch origin main', prodDir);
    runCommand('git checkout main', prodDir);
    runCommand('git pull --ff-only origin main', prodDir);

    const envFile = path.join(prodDir, '.env');
    const envExample = path.join(prodDir, '.env.example');
    if (!fs.existsSync(envFile) && fs.existsSync(envExample)) {
      console.log('📄 Arquivo .env não encontrado em produção. Criando a partir de .env.example...');
      fs.copyFileSync(envExample, envFile);
    }

    // Se existir arquivo SQLite, preserva backup antes de qualquer operação
    backupSqliteFile = backupSqlite(prodDir);

    // Se já estiver usando PostgreSQL, faz backup pré-deploy
    const markerFile = path.join(prodDir, 'data', 'sqlite', '.migrated-to-postgres');
    if (fs.existsSync(markerFile)) {
      backupPostgresFile = backupPostgres(prodDir);
    }

    // Executa cutover automático se for a primeira vez
    const cutoverResult = await performCutoverIfNeeded(prodDir);
    cutoverMarkerCreated = cutoverResult.markerCreated;

    console.log('🛑 Derrubando containers atuais (docker compose down)...');
    runCommand('docker compose down', prodDir);

    console.log('🏗️  Subindo containers atualizados (docker compose up -d --build)...');
    runCommand('docker compose up -d --build', prodDir);

    const isHealthy = await waitForHealthCheck(45);
    if (!isHealthy) {
      throw new Error('Serviço não respondeu com status OK no health check após o deploy.');
    }

    const bannerScript = path.join(prodDir, 'scripts', 'prod-banner.mjs');
    if (fs.existsSync(bannerScript)) {
      runCommand('node scripts/prod-banner.mjs', prodDir);
    }

    console.log('✅ Deploy de produção local concluído com sucesso!');
  } catch (err) {
    await rollback({
      prodDir,
      previousCommit,
      backupSqliteFile,
      backupPostgresFile,
      cutoverMarkerCreated,
      failureReason: err?.message || err,
    });
    process.exit(1);
  }
}

const isDirectExecution =
  process.argv[1] &&
  fileURLToPath(import.meta.url) === path.resolve(process.argv[1]);

if (isDirectExecution || process.argv[1]?.includes('deploy-prod')) {
  main().catch((err) => {
    console.error('❌ Falha fatal durante a inicialização do deploy:', err?.message || err);
    process.exit(1);
  });
}
