import { execSync, spawn } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';

const args = process.argv.slice(2);
const isDryRun = args.includes('--dry-run');
const customDirArg = args.find((a) => !a.startsWith('--'));

const DEFAULT_WIN_PROD_DIR = 'C:\\Users\\clara\\dev\\pessoal\\prod\\health-tracker';
const DEFAULT_POSIX_PROD_DIR = '/c/Users/clara/dev/pessoal/prod/health-tracker';

function resolveProdDir() {
  const raw =
    customDirArg ||
    process.env.HT_PROD_DIR ||
    (process.platform === 'win32' ? DEFAULT_WIN_PROD_DIR : DEFAULT_POSIX_PROD_DIR);

  if (process.platform === 'win32' && raw.startsWith('/c/')) {
    return path.win32.normalize('C:\\' + raw.slice(3).replace(/\//g, '\\'));
  }
  return path.resolve(raw);
}

function isDockerRunning() {
  try {
    execSync('docker info', { stdio: 'ignore' });
    return true;
  } catch {
    return false;
  }
}

function sleep(ms) {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

async function ensureDockerRunning() {
  if (isDockerRunning()) {
    console.log('🐳 Docker Desktop já está em execução.');
    return;
  }

  console.log('⚠️  Docker Desktop está fechado. Iniciando o Docker Desktop automaticamente...');

  if (isDryRun) {
    console.log('   [dry-run] Iniciaria C:\\Program Files\\Docker\\Docker\\Docker Desktop.exe e aguardaria o motor ficar pronto.');
    return;
  }

  const dockerDesktopPath = 'C:\\Program Files\\Docker\\Docker\\Docker Desktop.exe';
  if (process.platform === 'win32' && fs.existsSync(dockerDesktopPath)) {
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
}

function runCommand(command, cwd) {
  if (isDryRun) {
    console.log(`   [dry-run] (${cwd}) $ ${command}`);
    return;
  }
  execSync(command, { cwd, stdio: 'inherit' });
}

function backupSqlite(prodDir) {
  const dbFile = path.join(prodDir, 'data', 'sqlite', 'health-tracker.db');
  const backupDir = path.join(prodDir, 'data', 'backups');

  if (!fs.existsSync(dbFile)) {
    console.log(`ℹ️  Banco SQLite ainda não encontrado em '${dbFile}' (será criado na inicialização).`);
    return;
  }

  const now = new Date();
  const pad = (n) => String(n).padStart(2, '0');
  const timestamp = `${now.getFullYear()}${pad(now.getMonth() + 1)}${pad(now.getDate())}-${pad(now.getHours())}${pad(now.getMinutes())}${pad(now.getSeconds())}`;
  const backupFile = path.join(backupDir, `health-tracker-${timestamp}.db`);

  console.log(`💾 Criando backup preventivo do SQLite em ${backupFile}...`);
  if (isDryRun) return;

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

  const dirty = execSync('git status --porcelain', { cwd: prodDir, encoding: 'utf8' }).trim();
  if (dirty) {
    console.error(`❌ Erro: Existem alterações locais não commitadas em '${prodDir}':\n${dirty}`);
    console.error('💡 Faça commit/stash ou limpe o diretório de produção antes de atualizar.');
    process.exit(1);
  }

  console.log("🔄 Atualizando branch 'main' a partir de origin/main...");
  runCommand('git fetch origin main', prodDir);
  runCommand('git checkout main', prodDir);
  runCommand('git pull --ff-only origin main', prodDir);

  backupSqlite(prodDir);

  console.log('🛑 Derrubando containers atuais (docker compose down)...');
  runCommand('docker compose down', prodDir);

  console.log('🏗️  Subindo containers atualizados (docker compose up -d --build)...');
  runCommand('docker compose up -d --build', prodDir);

  const bannerScript = path.join(prodDir, 'scripts', 'prod-banner.mjs');
  if (fs.existsSync(bannerScript)) {
    runCommand('node scripts/prod-banner.mjs', prodDir);
  }

  console.log('✅ Deploy de produção local concluído com sucesso!');
}

main().catch((err) => {
  console.error('❌ Falha durante o deploy de produção:', err?.message || err);
  process.exit(1);
});
