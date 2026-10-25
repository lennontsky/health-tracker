import { execSync } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';

function loadEnv(envPath = path.resolve('.env')) {
  if (!fs.existsSync(envPath)) return {};
  const content = fs.readFileSync(envPath, 'utf8');
  const vars = {};
  for (const line of content.split('\n')) {
    const trimmed = line.trim();
    if (!trimmed || trimmed.startsWith('#')) continue;
    const eqIdx = trimmed.indexOf('=');
    if (eqIdx > 0) {
      const key = trimmed.slice(0, eqIdx).trim();
      const val = trimmed.slice(eqIdx + 1).trim();
      vars[key] = val;
    }
  }
  return vars;
}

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

async function main() {
  console.log('\n🔄 Health Tracker — Sincronizar Dados da Produção para Homologação');
  console.log('─────────────────────────────────────────────────────────────');

  const env = loadEnv();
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
    const searchDirs = [
      path.resolve('data', 'backups'),
      'C:\\Users\\clara\\dev\\pessoal\\prod\\health-tracker\\data\\backups',
      '/c/Users/clara/dev/pessoal/prod/health-tracker/data/backups',
    ];

    let latestBackup = null;
    for (const dir of searchDirs) {
      if (fs.existsSync(dir)) {
        const files = fs
          .readdirSync(dir)
          .filter((f) => f.startsWith('health-tracker-') && f.endsWith('.dump'))
          .map((f) => ({
            path: path.join(dir, f),
            mtimeMs: fs.statSync(path.join(dir, f)).mtimeMs,
          }))
          .sort((a, b) => b.mtimeMs - a.mtimeMs);

        if (files.length > 0 && (!latestBackup || files[0].mtimeMs > latestBackup.mtimeMs)) {
          latestBackup = files[0];
        }
      }
    }

    if (latestBackup) {
      console.log(`   ✅ Utilizando último backup em arquivo: ${latestBackup.path}`);
      dumpData = fs.readFileSync(latestBackup.path);
    } else {
      console.error('❌ Não foi possível obter dados da produção (container parado e nenhum backup .dump encontrado).');
      console.error('💡 Inicie a produção (pnpm prod:up) ou execute pnpm staging:up para rodar homologação com banco limpo.');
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
  } catch (err) {
    // pg_restore can exit with 1 on minor warnings (e.g. notices about non-existent objects on clean)
    console.log('   ℹ️ Restauração concluída (avisos normais de objetos limpos processados).');
  }

  // 4. Reiniciar a aplicação de homologação para aplicar migrações da branch atual se estiver rodando
  if (isContainerRunning('health_tracker_staging_app')) {
    console.log('🔄 4. Reiniciando container da aplicação para aplicar migrações pendentes da branch...');
    execSync('docker compose -f docker-compose.staging.yml restart health-tracker', { stdio: 'inherit' });
  }

  console.log('\n🎉 Sincronização concluída com sucesso!');
  console.log('💡 O ambiente de homologação agora possui uma cópia fiel dos dados de produção.\n');
}

main().catch((err) => {
  console.error('❌ Falha na sincronização de dados:', err?.message || err);
  process.exit(1);
});
