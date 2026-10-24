import fs from 'node:fs';
import path from 'node:path';
import os from 'node:os';
import Database from 'better-sqlite3';
import postgres from 'postgres';
import {
  TABLE_TOPOLOGICAL_ORDER,
  transformRow,
  calculateTableChecksum,
} from './transformers.js';

export interface EtlOptions {
  sourcePath: string;
  targetUrl: string;
  dryRun?: boolean;
  truncateTarget?: boolean;
}

export interface TableReport {
  table: string;
  sourceRows: number;
  targetRows: number;
  sourceChecksum: string;
  targetChecksum: string;
  durationMs: number;
  status: 'SUCCESS' | 'FAILED';
}

export interface EtlReport {
  timestamp: string;
  dryRun: boolean;
  sourcePath: string;
  targetUrl: string;
  totalTables: number;
  totalRows: number;
  totalDurationMs: number;
  tables: TableReport[];
}

// ----------------------------------------------------------------------
// DDL AUTOMÁTICO DAS 34 TABELAS PARA GARANTIR ESTRUTURA NO POSTGRESQL
// ----------------------------------------------------------------------

const CREATE_TABLES_DDL = `
CREATE EXTENSION IF NOT EXISTS "uuid-ossp";

CREATE TABLE IF NOT EXISTS families (
  id UUID PRIMARY KEY,
  name TEXT NOT NULL,
  created_at TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS users (
  id UUID PRIMARY KEY,
  family_id UUID REFERENCES families(id),
  name TEXT NOT NULL,
  role TEXT NOT NULL DEFAULT 'member',
  avatar_url TEXT,
  created_at TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS dependents (
  id UUID PRIMARY KEY,
  family_id UUID NOT NULL REFERENCES families(id) ON DELETE CASCADE,
  name TEXT NOT NULL,
  type TEXT NOT NULL,
  avatar_url TEXT,
  created_at TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS tags (
  id UUID PRIMARY KEY,
  user_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  name TEXT NOT NULL,
  color TEXT NOT NULL,
  emoji TEXT,
  is_system BOOLEAN NOT NULL DEFAULT FALSE,
  created_at TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS events (
  id UUID PRIMARY KEY,
  user_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  family_id UUID REFERENCES families(id),
  created_by_user_id UUID REFERENCES users(id),
  subject_id UUID,
  tag_id UUID REFERENCES tags(id) ON DELETE SET NULL,
  title TEXT NOT NULL,
  description TEXT,
  location TEXT,
  start_time TEXT NOT NULL,
  end_time TEXT NOT NULL,
  is_all_day BOOLEAN NOT NULL DEFAULT FALSE,
  recurrence_rule TEXT,
  is_recurring BOOLEAN NOT NULL DEFAULT FALSE,
  recurring_event_id UUID,
  activity_category_id TEXT,
  duration_minutes INTEGER,
  photo_url TEXT,
  emoji TEXT,
  created_at TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS event_reactions (
  id UUID PRIMARY KEY,
  event_id UUID NOT NULL REFERENCES events(id) ON DELETE CASCADE,
  user_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  emoji TEXT NOT NULL,
  created_at TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS medications (
  id UUID PRIMARY KEY,
  user_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  subject_id UUID,
  name TEXT NOT NULL,
  dosage TEXT NOT NULL,
  scheduled_time TEXT NOT NULL DEFAULT '',
  doses_per_day INTEGER NOT NULL DEFAULT 1,
  is_as_needed BOOLEAN NOT NULL DEFAULT FALSE,
  created_at TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS medication_logs (
  id UUID PRIMARY KEY,
  user_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  family_id UUID REFERENCES families(id),
  created_by_user_id UUID REFERENCES users(id),
  subject_id UUID,
  medication_id UUID NOT NULL REFERENCES medications(id) ON DELETE CASCADE,
  taken_at TEXT NOT NULL,
  notes TEXT
);

CREATE TABLE IF NOT EXISTS symptoms (
  id UUID PRIMARY KEY,
  user_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  subject_id UUID,
  name TEXT NOT NULL,
  created_at TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS symptom_logs (
  id UUID PRIMARY KEY,
  user_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  family_id UUID REFERENCES families(id),
  created_by_user_id UUID REFERENCES users(id),
  subject_id UUID,
  symptom_id UUID NOT NULL REFERENCES symptoms(id) ON DELETE CASCADE,
  intensity INTEGER NOT NULL,
  logged_at TEXT NOT NULL,
  medication_log_id UUID REFERENCES medication_logs(id) ON DELETE SET NULL,
  notes TEXT
);

CREATE TABLE IF NOT EXISTS mood_logs (
  id UUID PRIMARY KEY,
  user_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  family_id UUID REFERENCES families(id),
  created_by_user_id UUID REFERENCES users(id),
  subject_id UUID,
  score INTEGER NOT NULL,
  label TEXT,
  tags JSONB NOT NULL DEFAULT '[]'::jsonb,
  notes TEXT,
  logged_at TEXT NOT NULL,
  sent_to_psychologist BOOLEAN NOT NULL DEFAULT FALSE,
  humantrack_synced_at TEXT,
  psychologist_note TEXT
);

CREATE TABLE IF NOT EXISTS sleep_logs (
  id UUID PRIMARY KEY,
  user_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  family_id UUID REFERENCES families(id),
  created_by_user_id UUID REFERENCES users(id),
  subject_id UUID,
  start_time TEXT NOT NULL,
  end_time TEXT NOT NULL,
  quality INTEGER NOT NULL,
  notes TEXT
);

CREATE TABLE IF NOT EXISTS appointments (
  id UUID PRIMARY KEY,
  user_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  family_id UUID REFERENCES families(id),
  created_by_user_id UUID REFERENCES users(id),
  subject_id UUID,
  tag_id UUID REFERENCES tags(id) ON DELETE SET NULL,
  specialty TEXT NOT NULL,
  professional_name TEXT NOT NULL,
  appointment_at TEXT NOT NULL,
  end_time TEXT,
  status TEXT NOT NULL DEFAULT 'scheduled',
  pre_notes TEXT,
  post_notes TEXT,
  return_date TEXT,
  recurrence_rule TEXT,
  is_recurring BOOLEAN NOT NULL DEFAULT FALSE,
  recurring_appointment_id UUID,
  created_at TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS appointment_attachments (
  id UUID PRIMARY KEY,
  appointment_id UUID NOT NULL REFERENCES appointments(id) ON DELETE CASCADE,
  user_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  file_name TEXT NOT NULL,
  file_path TEXT NOT NULL,
  file_type TEXT NOT NULL,
  file_size INTEGER NOT NULL,
  category TEXT NOT NULL DEFAULT 'prescription',
  expires_at TEXT,
  created_at TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS meals (
  id UUID PRIMARY KEY,
  user_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  family_id UUID REFERENCES families(id),
  created_by_user_id UUID REFERENCES users(id),
  subject_id UUID,
  category TEXT NOT NULL,
  description TEXT NOT NULL,
  tags JSONB NOT NULL DEFAULT '[]'::jsonb,
  photo_path TEXT,
  eaten_at TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS recipes (
  id UUID PRIMARY KEY,
  user_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  name TEXT NOT NULL,
  description TEXT,
  instructions TEXT,
  servings DOUBLE PRECISION NOT NULL DEFAULT 1,
  created_at TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS recipe_ingredients (
  id UUID PRIMARY KEY,
  recipe_id UUID NOT NULL REFERENCES recipes(id) ON DELETE CASCADE,
  name TEXT NOT NULL,
  amount DOUBLE PRECISION NOT NULL,
  unit TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS meal_items (
  id UUID PRIMARY KEY,
  meal_id UUID NOT NULL REFERENCES meals(id) ON DELETE CASCADE,
  recipe_id UUID REFERENCES recipes(id) ON DELETE SET NULL,
  user_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  name TEXT NOT NULL,
  amount DOUBLE PRECISION NOT NULL,
  unit TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS activities (
  id UUID PRIMARY KEY,
  user_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  family_id UUID REFERENCES families(id),
  created_by_user_id UUID REFERENCES users(id),
  subject_id UUID,
  title TEXT NOT NULL,
  category TEXT NOT NULL,
  impact TEXT NOT NULL,
  logged_at TEXT NOT NULL,
  duration_minutes INTEGER,
  notes TEXT,
  created_at TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS substance_logs (
  id UUID PRIMARY KEY,
  user_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  family_id UUID REFERENCES families(id),
  created_by_user_id UUID REFERENCES users(id),
  subject_id UUID,
  name TEXT NOT NULL,
  amount INTEGER NOT NULL,
  unit TEXT NOT NULL,
  consumption_method TEXT,
  effects JSONB NOT NULL DEFAULT '[]'::jsonb,
  logged_at TEXT NOT NULL,
  notes TEXT,
  created_at TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS biometric_logs (
  id UUID PRIMARY KEY,
  user_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  family_id UUID REFERENCES families(id),
  created_by_user_id UUID REFERENCES users(id),
  subject_id UUID,
  weight DOUBLE PRECISION,
  height DOUBLE PRECISION,
  logged_at TEXT NOT NULL,
  notes TEXT,
  created_at TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS lists (
  id UUID PRIMARY KEY,
  user_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  subject_id UUID,
  event_id UUID REFERENCES events(id) ON DELETE SET NULL,
  title TEXT NOT NULL,
  visibility TEXT NOT NULL DEFAULT 'personal',
  notes TEXT NOT NULL DEFAULT '',
  is_featured BOOLEAN NOT NULL DEFAULT FALSE,
  is_archived BOOLEAN NOT NULL DEFAULT FALSE,
  created_at TEXT NOT NULL,
  updated_at TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS list_items (
  id UUID PRIMARY KEY,
  list_id UUID NOT NULL REFERENCES lists(id) ON DELETE CASCADE,
  user_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  body TEXT NOT NULL,
  checked BOOLEAN NOT NULL DEFAULT FALSE,
  sort_order INTEGER NOT NULL DEFAULT 0,
  created_at TEXT NOT NULL,
  updated_at TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS integrations (
  id UUID PRIMARY KEY,
  user_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  provider TEXT NOT NULL,
  enabled BOOLEAN NOT NULL DEFAULT FALSE,
  config JSONB NOT NULL DEFAULT '{}'::jsonb,
  created_at TEXT NOT NULL,
  updated_at TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS finance_categories (
  id UUID PRIMARY KEY,
  user_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  family_id UUID REFERENCES families(id),
  name TEXT NOT NULL,
  color TEXT NOT NULL DEFAULT 'indigo',
  icon TEXT NOT NULL DEFAULT 'Tag',
  type TEXT NOT NULL DEFAULT 'expense',
  is_default BOOLEAN NOT NULL DEFAULT FALSE,
  created_at TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS finance_transactions (
  id UUID PRIMARY KEY,
  user_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  family_id UUID REFERENCES families(id),
  created_by_user_id UUID REFERENCES users(id),
  subject_id UUID,
  category_id UUID REFERENCES finance_categories(id),
  type TEXT NOT NULL DEFAULT 'expense',
  amount INTEGER NOT NULL,
  description TEXT NOT NULL,
  payment_method TEXT NOT NULL,
  author_name TEXT,
  recurring_bill_id UUID,
  debt_id UUID,
  transaction_date TEXT NOT NULL,
  created_at TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS finance_recurring_bills (
  id UUID PRIMARY KEY,
  user_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  family_id UUID REFERENCES families(id),
  category_id UUID REFERENCES finance_categories(id),
  title TEXT NOT NULL,
  expected_amount INTEGER NOT NULL,
  due_day INTEGER NOT NULL,
  is_active BOOLEAN NOT NULL DEFAULT TRUE,
  created_at TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS finance_debts (
  id UUID PRIMARY KEY,
  user_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  family_id UUID REFERENCES families(id),
  category_id UUID REFERENCES finance_categories(id),
  title TEXT NOT NULL,
  creditor TEXT NOT NULL,
  type TEXT NOT NULL DEFAULT 'installments',
  installment_amount INTEGER NOT NULL,
  total_installments INTEGER NOT NULL,
  paid_installments INTEGER NOT NULL DEFAULT 0,
  total_amount INTEGER,
  paid_amount INTEGER NOT NULL DEFAULT 0,
  start_month_year TEXT NOT NULL,
  due_day INTEGER NOT NULL DEFAULT 10,
  is_active BOOLEAN NOT NULL DEFAULT TRUE,
  created_at TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS finance_budgets (
  id UUID PRIMARY KEY,
  user_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  family_id UUID REFERENCES families(id),
  month_year TEXT NOT NULL,
  total_income_target INTEGER NOT NULL,
  category_caps TEXT NOT NULL,
  created_at TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS routine_blocks (
  id UUID PRIMARY KEY,
  user_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  subject_id UUID,
  title TEXT NOT NULL,
  area TEXT NOT NULL,
  days_of_week TEXT NOT NULL,
  start_time TEXT NOT NULL,
  end_time TEXT NOT NULL,
  color TEXT,
  notes TEXT,
  created_at TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS habits (
  id UUID PRIMARY KEY,
  user_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  subject_id UUID,
  name TEXT NOT NULL,
  description TEXT,
  frequency TEXT NOT NULL DEFAULT 'daily',
  target_days_per_week INTEGER,
  custom_days TEXT,
  target_count INTEGER NOT NULL DEFAULT 1,
  unit TEXT,
  ritual TEXT NOT NULL DEFAULT 'anytime',
  icon TEXT,
  color TEXT,
  is_archived BOOLEAN NOT NULL DEFAULT FALSE,
  created_at TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS habit_logs (
  id UUID PRIMARY KEY,
  habit_id UUID NOT NULL REFERENCES habits(id) ON DELETE CASCADE,
  user_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  subject_id UUID,
  completed_date TEXT NOT NULL,
  count INTEGER NOT NULL DEFAULT 1,
  notes TEXT,
  created_at TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS cycle_logs (
  id UUID PRIMARY KEY,
  user_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  subject_id UUID,
  date TEXT NOT NULL,
  flow TEXT NOT NULL,
  cramps TEXT DEFAULT 'none',
  mood TEXT,
  symptoms TEXT,
  notes TEXT,
  created_at TEXT NOT NULL,
  updated_at TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS meal_plans (
  id UUID PRIMARY KEY,
  user_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  family_id UUID REFERENCES families(id),
  date TEXT NOT NULL,
  slot TEXT NOT NULL,
  title TEXT NOT NULL,
  recipe_id UUID REFERENCES recipes(id) ON DELETE SET NULL,
  meal_id UUID REFERENCES meals(id) ON DELETE SET NULL,
  notes TEXT,
  created_at TEXT NOT NULL
);
`;

export function resolveSourcePath(inputPath: string): string {
  if (path.isAbsolute(inputPath) && fs.existsSync(inputPath)) {
    return inputPath;
  }
  if (process.env.INIT_CWD) {
    const candidateInit = path.resolve(process.env.INIT_CWD, inputPath);
    if (fs.existsSync(candidateInit)) return candidateInit;
  }
  const candidate1 = path.resolve(process.cwd(), inputPath);
  if (fs.existsSync(candidate1)) return candidate1;

  // Se executado de dentro de apps/api
  const candidate2 = path.resolve(process.cwd(), inputPath.replace(/^apps[\\/]api[\\/]/, ''));
  if (fs.existsSync(candidate2)) return candidate2;

  // Se executado da raiz
  const candidate3 = path.resolve(process.cwd(), 'apps', 'api', inputPath);
  if (fs.existsSync(candidate3)) return candidate3;

  return candidate1;
}

export async function runEtl(options: EtlOptions): Promise<EtlReport> {
  const startTime = Date.now();
  const sourcePath = resolveSourcePath(options.sourcePath);
  const { targetUrl, dryRun = false, truncateTarget = false } = options;

  console.log('🚀 Iniciando processo de ETL: SQLite ➜ PostgreSQL');
  console.log(`📁 Origem: ${sourcePath}`);
  console.log(`🎯 Destino: ${targetUrl.replace(/:[^:@]+@/, ':****@')}`);
  console.log(`🧪 Modo Simulação (Dry-Run): ${dryRun ? 'SIM' : 'NÃO'}`);

  if (!fs.existsSync(sourcePath)) {
    throw new Error(`Arquivo SQLite de origem não encontrado em: ${sourcePath}`);
  }

  // 1. Criar snapshot consistente do SQLite para consolidar o WAL
  const tempSnapshotPath = path.join(os.tmpdir(), `sqlite-snapshot-${Date.now()}.db`);
  console.log(`📸 Criando snapshot consistente do SQLite em ${tempSnapshotPath}...`);
  const liveDb = new Database(sourcePath, { readonly: true, fileMustExist: true });
  await liveDb.backup(tempSnapshotPath);
  liveDb.close();

  const sqlite = new Database(tempSnapshotPath, { readonly: true, fileMustExist: true });
  const sql = postgres(targetUrl, { max: 1, onnotice: () => {} });

  const tableReports: TableReport[] = [];
  let totalRows = 0;

  try {
    // 2. Garantir que as tabelas existem no PostgreSQL
    console.log('🏗️  Verificando/Criando estrutura das 34 tabelas no PostgreSQL...');
    await sql.unsafe(CREATE_TABLES_DDL);

    // 3. Execução do ETL dentro de transação única
    console.log('🔒 Abrindo transação atômica no PostgreSQL...');
    await sql.begin(async (tx) => {
      // Se solicitado, limpar destino respeitando cascata
      if (truncateTarget) {
        console.log('🧹 Limpando tabelas de destino no PostgreSQL (--truncate-target)...');
        for (const table of [...TABLE_TOPOLOGICAL_ORDER].reverse()) {
          await tx.unsafe(`TRUNCATE TABLE "${table}" CASCADE;`);
        }
      }

      // Migrar cada tabela na ordem topológica estrita
      for (const table of TABLE_TOPOLOGICAL_ORDER) {
        const tableStart = Date.now();

        // Verificar se a tabela existe na origem
        const tableExistsInSource = sqlite
          .prepare(`SELECT 1 FROM sqlite_master WHERE type = 'table' AND name = ?`)
          .get(table);

        if (!tableExistsInSource) {
          console.log(`⏩ Tabela '${table}' não existe na origem. Pulando...`);
          tableReports.push({
            table,
            sourceRows: 0,
            targetRows: 0,
            sourceChecksum: '',
            targetChecksum: '',
            durationMs: Date.now() - tableStart,
            status: 'SUCCESS',
          });
          continue;
        }

        // Ler dados da origem e transformar para o formato canônico
        const sourceRows = sqlite.prepare(`SELECT * FROM "${table}" ORDER BY id ASC`).all() as Array<Record<string, any>>;
        const transformedRows = sourceRows.map((row) => transformRow(table, row));
        const sourceChecksum = calculateTableChecksum(transformedRows);

        console.log(`⏳ Migrando '${table}' (${sourceRows.length} registros)...`);

        if (transformedRows.length > 0) {
          // Inserir em lotes de 200 registros
          const batchSize = 200;
          for (let i = 0; i < transformedRows.length; i += batchSize) {
            const batch = transformedRows.slice(i, i + batchSize);
            await tx`INSERT INTO ${tx(table)} ${tx(batch)}`;
          }
        }

        // Ler registros inseridos no Postgres para validação de integridade cruzada
        const targetRows = (await tx.unsafe(`SELECT * FROM "${table}" ORDER BY id ASC;`)) as Array<Record<string, any>>;
        const targetChecksum = calculateTableChecksum(targetRows);

        // Asserts rigorosos de integridade
        if (sourceRows.length !== targetRows.length) {
          throw new Error(
            `❌ Divergência na contagem de linhas para '${table}': Origem=${sourceRows.length}, Destino=${targetRows.length}`,
          );
        }

        if (sourceChecksum !== targetChecksum) {
          throw new Error(
            `❌ Divergência de checksum SHA-256 para '${table}':\n  Origem : ${sourceChecksum}\n  Destino: ${targetChecksum}`,
          );
        }

        totalRows += sourceRows.length;
        const durationMs = Date.now() - tableStart;
        console.log(`  ✔ '${table}' migrada e validada com sucesso! (${sourceRows.length} linhas, ${durationMs}ms)`);

        tableReports.push({
          table,
          sourceRows: sourceRows.length,
          targetRows: targetRows.length,
          sourceChecksum,
          targetChecksum,
          durationMs,
          status: 'SUCCESS',
        });
      }

      // Se for modo Dry-Run, disparar rollback intencional
      if (dryRun) {
        console.log('\n🧪 [DRY-RUN] Simulação finalizada com 100% de sucesso. Executando ROLLBACK intencional...');
        throw new Error('__DRY_RUN_ROLLBACK__');
      }
    });

    console.log('✅ COMMIT executado com sucesso no PostgreSQL!');
  } catch (err: any) {
    if (err.message === '__DRY_RUN_ROLLBACK__') {
      console.log('🛡️  Transação revertida com sucesso (nenhum dado modificado no PostgreSQL).');
    } else {
      console.error('\n🚨 Erro crítico no processo de ETL. O PostgreSQL executou ROLLBACK automático.');
      throw err;
    }
  } finally {
    sqlite.close();
    await sql.end();

    // Remover snapshot temporário
    if (fs.existsSync(tempSnapshotPath)) {
      try {
        fs.unlinkSync(tempSnapshotPath);
      } catch {
        // Ignora limpeza de temp
      }
    }
  }

  const totalDurationMs = Date.now() - startTime;
  const report: EtlReport = {
    timestamp: new Date().toISOString(),
    dryRun,
    sourcePath,
    targetUrl: targetUrl.replace(/:[^:@]+@/, ':****@'),
    totalTables: TABLE_TOPOLOGICAL_ORDER.length,
    totalRows,
    totalDurationMs,
    tables: tableReports,
  };

  // Salvar relatório em disco
  const reportDir = path.resolve('data');
  if (!fs.existsSync(reportDir)) {
    fs.mkdirSync(reportDir, { recursive: true });
  }
  const reportPath = path.join(reportDir, `etl-report-${Date.now()}.json`);
  fs.writeFileSync(reportPath, JSON.stringify(report, null, 2), 'utf8');
  console.log(`📄 Relatório de auditoria salvo em: ${reportPath}`);

  return report;
}

// ----------------------------------------------------------------------
// CLI EXECUTION
// ----------------------------------------------------------------------

async function main() {
  const args = process.argv.slice(2);

  const getArg = (flag: string) => {
    const idx = args.indexOf(flag);
    return idx !== -1 && args[idx + 1] ? args[idx + 1] : undefined;
  };

  const defaultSource = path.resolve('apps/api/data/health-tracker.db');
  const sourcePath = getArg('--source') || process.env.SQLITE_PATH || defaultSource;
  const targetUrl =
    getArg('--target') ||
    process.env.DATABASE_URL ||
    'postgres://health:health123@localhost:5432/health_tracker';

  const dryRun = args.includes('--dry-run');
  const truncateTarget = args.includes('--truncate-target');

  try {
    const report = await runEtl({
      sourcePath,
      targetUrl,
      dryRun,
      truncateTarget,
    });
    console.log(`\n🎉 Processo concluído: ${report.totalRows} registros validados em ${report.totalDurationMs}ms.`);
    process.exit(0);
  } catch (error: any) {
    console.error('❌ Falha fatal no ETL:', error.message || error);
    process.exit(1);
  }
}

const isDirectRun = Boolean(process.argv[1]) && (process.argv[1].includes('sqlite-to-postgres') || process.argv[1].includes('etl'));
if (isDirectRun) {
  main();
}
