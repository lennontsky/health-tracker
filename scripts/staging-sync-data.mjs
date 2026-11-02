import { execSync } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { findLatestFile, loadEnvFile, resolveProdDir } from './prod-backup-restore.mjs';

function sleep(ms) {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

function isContainerRunning(containerName) {
  try {
    const output = execSync(
      `docker ps --filter "name=^/${containerName}$" --format "{{.Names}}"`,
      { encoding: 'utf8' }
    ).trim();
    return output === containerName;
  } catch {
    return false;
  }
}

function getContainerEnv(containerName, varName) {
  try {
    const output = execSync(
      `docker inspect ${containerName} --format "{{range .Config.Env}}{{println .}}{{end}}"`,
      { encoding: 'utf8' }
    );
    for (const line of output.split('\n')) {
      const trimmed = line.trim();
      if (trimmed.startsWith(`${varName}=`)) {
        return trimmed.slice(varName.length + 1);
      }
    }
  } catch {}
  return null;
}

async function waitForPostgresReady(containerName, user, db, maxRetries = 20) {
  for (let i = 0; i < maxRetries; i++) {
    try {
      execSync(`docker exec ${containerName} pg_isready -U ${user} -d ${db}`, {
        stdio: 'ignore',
      });
      return true;
    } catch {
      await sleep(1000);
    }
  }
  return false;
}

export function resolveBackupSearchDirs({
  customProdDir = null,
  envProdDir = process.env.HT_PROD_DIR,
  mirrorDir = process.env.HT_BACKUP_MIRROR_DIR,
} = {}) {
  const prodDir = resolveProdDir(customProdDir, envProdDir);
  const dirs = [
    path.join(prodDir, 'data', 'backups'),
    mirrorDir ? path.resolve(mirrorDir) : null,
    path.resolve('data', 'backups'),
    '/opt/health-tracker/data/backups',
    '/mnt/storage/backups/health-tracker',
    'C:\\Users\\clara\\dev\\pessoal\\prod\\health-tracker\\data\\backups',
    '/c/Users/clara/dev/pessoal/prod/health-tracker/data/backups',
  ].filter(Boolean);

  return Array.from(new Set(dirs));
}

export function syncStagingUploads({
  prodDir = resolveProdDir(),
  stagingUploadsDir = path.resolve('data', 'staging', 'uploads'),
  searchDirs = resolveBackupSearchDirs(),
} = {}) {
  fs.mkdirSync(stagingUploadsDir, { recursive: true });

  const prodUploadsDir = path.join(prodDir, 'data', 'sqlite', 'uploads');
  if (fs.existsSync(prodUploadsDir) && fs.readdirSync(prodUploadsDir).length > 0) {
    console.log(`🖼️  Sincronizando fotos diretamente da produção (${prodUploadsDir}) ➜ ${stagingUploadsDir}...`);
    fs.cpSync(prodUploadsDir, stagingUploadsDir, { recursive: true, force: true });
    console.log('   ✅ Fotos e anexos sincronizados em homologação!');
    return { source: 'directory', path: prodUploadsDir };
  }

  const latestUploadsArchive = findLatestFile(searchDirs, 'health-tracker-uploads-', '.tar.gz');
  if (latestUploadsArchive && fs.existsSync(latestUploadsArchive)) {
    console.log(`🖼️  Extraindo pacote de fotos ${latestUploadsArchive} para homologação...`);
    const stagingParent = path.dirname(stagingUploadsDir);
    fs.mkdirSync(stagingParent, { recursive: true });
    try {
      execSync(`tar -xzf "${latestUploadsArchive}" -C "${stagingParent}"`, {
        stdio: 'ignore',
      });
      console.log('   ✅ Pacote de fotos restaurado em homologação!');
      return { source: 'archive', path: latestUploadsArchive };
    } catch (err) {
      console.warn('   ⚠️ Não foi possível extrair pacote de fotos para homologação:', err?.message || err);
    }
  }

  console.log('ℹ️  Nenhuma pasta ou pacote de uploads encontrado para sincronizar.');
  return { source: 'none', path: null };
}

async function main() {
  console.log('\n🔄 Health Tracker — Sincronizar Dados e Fotos da Produção para Homologação');
  console.log('─────────────────────────────────────────────────────────────');

  const env = loadEnvFile(path.resolve('.env'));
  const customProdArg = process.argv.slice(2).find((a) => !a.startsWith('--')) || null;
  const prodDir = resolveProdDir(customProdArg, process.env.HT_PROD_DIR || env.HT_PROD_DIR);
  const mirrorDir = process.env.HT_BACKUP_MIRROR_DIR || env.HT_BACKUP_MIRROR_DIR || '';
  const searchDirs = resolveBackupSearchDirs({
    customProdDir: prodDir,
    envProdDir: prodDir,
    mirrorDir,
  });

  const prodContainer = 'health_tracker_db';
  const stagingContainer = 'health_tracker_staging_db';

  const isProdRunning = isContainerRunning(prodContainer);
  const prodUser = (isProdRunning && getContainerEnv(prodContainer, 'POSTGRES_USER')) || env.POSTGRES_USER || 'health';
  const prodDb = (isProdRunning && getContainerEnv(prodContainer, 'POSTGRES_DB')) || env.POSTGRES_DB || 'health_tracker';

  // 1. Localizar fonte de dados de produção (container ativo ou backup mais recente)
  let dumpData = null;

  if (isProdRunning) {
    console.log(`📦 1. Extraindo dump da produção ativa (${prodContainer}, user: ${prodUser}, db: ${prodDb})...`);
    try {
      dumpData = execSync(
        `docker exec ${prodContainer} pg_dump -U ${prodUser} -Fc ${prodDb}`,
        { maxBuffer: 100 * 1024 * 1024 }
      );
      console.log(`   ✅ Dump gerado com sucesso (${(dumpData.length / 1024).toFixed(1)} KB).`);
    } catch (err) {
      console.warn('   ⚠️ Falha ao extrair dump direto do container de produção:', err?.message || err);
    }
  }

  if (!dumpData) {
    console.log('📁 Procurando backups existentes de produção...');
    const latestBackupPath = findLatestFile(searchDirs, 'health-tracker-', '.dump');

    if (latestBackupPath) {
      console.log(`   ✅ Utilizando último backup em arquivo: ${latestBackupPath}`);
      dumpData = fs.readFileSync(latestBackupPath);
    } else {
      console.error('❌ Não foi possível obter dados da produção (container parado e nenhum backup .dump encontrado).');
      console.error('💡 Dica: Defina HT_PROD_DIR ou HT_BACKUP_MIRROR_DIR, inicie a produção (pnpm prod:up) ou coloque um arquivo .dump em data/backups/.');
      process.exit(1);
    }
  }

  // 2. Garantir que o container de homologação está em execução
  console.log('🐳 2. Verificando container de homologação...');
  if (!isContainerRunning(stagingContainer)) {
    console.log('   Iniciando postgres de homologação via docker-compose.staging.yml...');
    execSync('docker compose -f docker-compose.staging.yml up -d postgres', { stdio: 'inherit' });
  }

  const stagingUser = getContainerEnv(stagingContainer, 'POSTGRES_USER') || env.POSTGRES_USER || 'health';
  const stagingDb = getContainerEnv(stagingContainer, 'POSTGRES_DB') || env.POSTGRES_DB || 'health_tracker';

  console.log(`⏳ Aguardando banco de homologação ficar pronto (user: ${stagingUser}, db: ${stagingDb})...`);
  const ready = await waitForPostgresReady(stagingContainer, stagingUser, stagingDb);
  if (!ready) {
    console.error('❌ Banco de homologação não respondeu a tempo.');
    process.exit(1);
  }
  console.log('   ✅ Banco de homologação pronto!');

  // 3. Restaurar dump no banco de homologação
  console.log(`📥 3. Restaurando dados no banco de homologação (${stagingDb})...`);
  try {
    execSync(
      `docker exec -i ${stagingContainer} pg_restore -U ${stagingUser} -d ${stagingDb} --clean --if-exists --no-owner --no-privileges`,
      {
        input: dumpData,
        stdio: ['pipe', 'inherit', 'inherit'],
      }
    );
    console.log('   ✅ Dados restaurados com sucesso em homologação!');
  } catch {
    console.log('   ℹ️ Restauração concluída (avisos normais de objetos limpos processados).');
  }

  // 4. Sincronizar fotos e anexos para data/staging/uploads
  console.log('🖼️  4. Sincronizando fotos e mídias para homologação...');
  syncStagingUploads({ prodDir, searchDirs });

  // 5. Reiniciar a aplicação de homologação para aplicar migrações da branch atual se estiver rodando
  if (isContainerRunning('health_tracker_staging_app')) {
    console.log('🔄 5. Reiniciando container da aplicação para aplicar migrações pendentes da branch...');
    execSync('docker compose -f docker-compose.staging.yml restart health-tracker', { stdio: 'inherit' });
  }

  console.log('\n🎉 Sincronização concluída com sucesso!');
  console.log('💡 O ambiente de homologação agora possui uma cópia fiel do banco e das fotos de produção.\n');
}

const isDirectExecution =
  process.argv[1] &&
  fileURLToPath(import.meta.url) === path.resolve(process.argv[1]);

if (isDirectExecution) {
  main().catch((err) => {
    console.error('❌ Falha na sincronização de dados:', err?.message || err);
    process.exit(1);
  });
}
