import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const rootDir = path.resolve(__dirname, '..');

const apiDir = path.join(rootDir, 'apps', 'api');
const webDir = path.join(rootDir, 'apps', 'web');
const sharedDir = path.join(rootDir, 'packages', 'shared');

const violations = [];

function addViolation(file, line, rule, message) {
  const relPath = path.relative(rootDir, file).replace(/\\/g, '/');
  violations.push({ file: relPath, line, rule, message });
}

function getAllFiles(dir, extensions = ['.ts', '.tsx', '.js', '.jsx', '.mjs']) {
  const files = [];
  if (!fs.existsSync(dir)) return files;

  const entries = fs.readdirSync(dir, { withFileTypes: true });
  for (const entry of entries) {
    const fullPath = path.join(dir, entry.name);
    if (entry.isDirectory()) {
      if (['node_modules', 'dist', 'coverage', '.git', '.drizzle'].includes(entry.name)) {
        continue;
      }
      files.push(...getAllFiles(fullPath, extensions));
    } else if (extensions.some((ext) => entry.name.endsWith(ext))) {
      files.push(fullPath);
    }
  }
  return files;
}

// Extract import/export specifiers from file content
function extractImportSpecifiers(content) {
  const importLines = [];
  const lines = content.split('\n');

  // Match: import ... from 'specifier' or export ... from 'specifier'
  const staticImportExportRegex = /(?:import|export)\s+(?:[\s\S]*?from\s+)?['"]([^'"]+)['"]/g;
  // Match dynamic: import('specifier')
  const dynamicImportRegex = /import\s*\(\s*['"]([^'"]+)['"]\s*\)/g;

  lines.forEach((lineText, lineIndex) => {
    const trimmed = lineText.trim();
    if (trimmed.startsWith('//') || trimmed.startsWith('/*') || trimmed.startsWith('*')) {
      return;
    }

    let match;
    while ((match = staticImportExportRegex.exec(lineText)) !== null) {
      importLines.push({ specifier: match[1], line: lineIndex + 1 });
    }

    while ((match = dynamicImportRegex.exec(lineText)) !== null) {
      importLines.push({ specifier: match[1], line: lineIndex + 1 });
    }
  });

  return importLines;
}

// 1. Check Monorepo Boundaries
function checkBoundaries() {
  const webFiles = getAllFiles(path.join(webDir, 'src'));
  const apiFiles = getAllFiles(path.join(apiDir, 'src'));
  const sharedFiles = getAllFiles(path.join(sharedDir, 'src'));

  // Web boundary rules
  for (const file of webFiles) {
    const content = fs.readFileSync(file, 'utf-8');
    const imports = extractImportSpecifiers(content);

    for (const { specifier, line } of imports) {
      if (specifier === '@health-tracker/api' || specifier.startsWith('@health-tracker/api/')) {
        addViolation(
          file,
          line,
          'Monorepo Boundaries',
          'apps/web não deve importar pacotes internos de apps/api. Utilize @health-tracker/shared para contratos e tipos.',
        );
      } else if (specifier.startsWith('.')) {
        const resolved = path.resolve(path.dirname(file), specifier);
        if (resolved.startsWith(apiDir)) {
          addViolation(
            file,
            line,
            'Monorepo Boundaries',
            'apps/web não deve importar caminhos relativos de apps/api. Utilize @health-tracker/shared para contratos e tipos.',
          );
        }
      }
    }
  }

  // API boundary rules
  for (const file of apiFiles) {
    const content = fs.readFileSync(file, 'utf-8');
    const imports = extractImportSpecifiers(content);

    for (const { specifier, line } of imports) {
      if (specifier === '@health-tracker/web' || specifier.startsWith('@health-tracker/web/')) {
        addViolation(
          file,
          line,
          'Monorepo Boundaries',
          'apps/api não deve importar pacotes internos de apps/web.',
        );
      } else if (specifier.startsWith('.')) {
        const resolved = path.resolve(path.dirname(file), specifier);
        if (resolved.startsWith(webDir)) {
          addViolation(
            file,
            line,
            'Monorepo Boundaries',
            'apps/api não deve importar caminhos relativos de apps/web.',
          );
        }
      }
    }
  }

  // Shared boundary rules
  for (const file of sharedFiles) {
    const content = fs.readFileSync(file, 'utf-8');
    const imports = extractImportSpecifiers(content);

    for (const { specifier, line } of imports) {
      if (
        specifier.startsWith('@health-tracker/api') ||
        specifier.startsWith('@health-tracker/web')
      ) {
        addViolation(
          file,
          line,
          'Monorepo Boundaries',
          'packages/shared deve ser agnóstico e não importar código de apps/api ou apps/web.',
        );
      } else if (specifier.startsWith('.')) {
        const resolved = path.resolve(path.dirname(file), specifier);
        if (resolved.startsWith(apiDir) || resolved.startsWith(webDir)) {
          addViolation(
            file,
            line,
            'Monorepo Boundaries',
            'packages/shared deve ser agnóstico e não importar caminhos relativos de apps/api ou apps/web.',
          );
        }
      }
    }
  }
}

// 2. Check Local-First and Forbidden Telemetry / External Cloud APIs
function checkLocalFirstPremises() {
  const sourceDirs = [
    path.join(webDir, 'src'),
    path.join(apiDir, 'src'),
    path.join(sharedDir, 'src'),
  ];

  const forbiddenImportPatterns = [
    { pattern: /@sentry\//, name: 'Sentry (telemetria remota)' },
    { pattern: /mixpanel/, name: 'Mixpanel (analytics remoto)' },
    { pattern: /google-analytics|gtag/, name: 'Google Analytics (analytics remoto)' },
    { pattern: /datadog/, name: 'Datadog (telemetria remota)' },
    { pattern: /firebase/, name: 'Firebase (serviço cloud de terceiros)' },
    { pattern: /supabase/, name: 'Supabase (serviço cloud de terceiros)' },
  ];

  for (const dir of sourceDirs) {
    const files = getAllFiles(dir);
    for (const file of files) {
      const content = fs.readFileSync(file, 'utf-8');
      const lines = content.split('\n');

      lines.forEach((lineText, index) => {
        const trimmed = lineText.trim();
        if (trimmed.startsWith('//') || trimmed.startsWith('/*') || trimmed.startsWith('*')) {
          return;
        }

        for (const { pattern, name } of forbiddenImportPatterns) {
          if (pattern.test(lineText) && /import|require|from/.test(lineText)) {
            addViolation(
              file,
              index + 1,
              'Premissa 100% Local',
              `Uso proibido de ${name}. O projeto Health Tracker deve operar 100% local sem dependência de serviços em nuvem ou rastreamento externo.`,
            );
          }
        }
      });
    }
  }
}

// 3. Check Multi-tenancy in Database Schema
function checkSchemaMultiTenancy() {
  const schemaFile = path.join(apiDir, 'src', 'db', 'schema.ts');
  if (!fs.existsSync(schemaFile)) return;

  const content = fs.readFileSync(schemaFile, 'utf-8');
  const exemptTables = ['families', 'users', 'dependents'];

  const tableRegex = /export\s+const\s+(\w+)\s*=\s*sqliteTable\s*\(\s*['"]([^'"]+)['"]\s*,\s*\{([\s\S]*?)\n\}\s*[,)]/g;
  let match;

  while ((match = tableRegex.exec(content)) !== null) {
    const constName = match[1];
    const dbTableName = match[2];
    const tableBody = match[3];

    if (exemptTables.includes(dbTableName)) {
      continue;
    }

    const hasUserId = /userId:\s*text\(['"]user_id['"]\)/.test(tableBody) ||
                      /user_id:\s*text\(['"]user_id['"]\)/.test(tableBody);

    if (!hasUserId) {
      const upToMatch = content.slice(0, match.index);
      const lineNumber = upToMatch.split('\n').length;
      addViolation(
        schemaFile,
        lineNumber,
        'Multi-inquilino (user_id)',
        `A tabela '${dbTableName}' (${constName}) deve conter o campo 'userId' referenciando users.id para garantir isolamento multi-inquilino.`,
      );
    }
  }
}

// 4. Check Descriptive Migrations in Drizzle
function checkDescriptiveMigrations() {
  const drizzleDir = path.join(apiDir, 'drizzle');
  const journalFile = path.join(drizzleDir, 'meta', '_journal.json');

  if (!fs.existsSync(drizzleDir) || !fs.existsSync(journalFile)) {
    return;
  }

  // Exceções históricas criadas no bootstrap inicial antes da vigência de .agents/rules/descriptive-migrations.md
  const HISTORICAL_LEGACY_EXCEPTIONS = new Set([
    '0001_lean_hellfire_club',
    '0002_perfect_terror',
  ]);

  const descriptivePattern = /^\d{4}_(add|create|drop|alter|update|remove|fix|rename|init|carga_inicial)(_[a-z0-9]+)*$/;

  const journalRaw = fs.readFileSync(journalFile, 'utf-8');
  let journal;
  try {
    journal = JSON.parse(journalRaw);
  } catch (err) {
    addViolation(journalFile, 1, 'Nomenclatura de Migrações', `Erro ao parsear _journal.json: ${err.message}`);
    return;
  }

  const journalTags = new Set();
  const journalLines = journalRaw.split('\n');

  let previousWhen = -1;
  let previousTag = '';

  // Validar entradas do _journal.json
  (journal.entries || []).forEach((entry) => {
    const tag = entry.tag;
    journalTags.add(tag);

    const tagLineIdx = journalLines.findIndex((l) => l.includes(`"tag": "${tag}"`));
    const line = tagLineIdx >= 0 ? tagLineIdx + 1 : 1;

    if (entry.when !== undefined) {
      if (typeof entry.when !== 'number' || entry.when <= previousWhen) {
        addViolation(
          journalFile,
          line,
          'Ordem Cronológica de Migrações',
          `A migração '${tag}' possui timestamp 'when' (${entry.when}) menor ou igual ao da migração anterior '${previousTag}' (${previousWhen}). O migrador do Drizzle ORM para SQLite ignora migrações com timestamp menor que a última aplicada. Certifique-se de que os timestamps em _journal.json sejam estritamente crescentes.`,
        );
      }
      previousWhen = entry.when;
      previousTag = tag;
    }

    if (!HISTORICAL_LEGACY_EXCEPTIONS.has(tag) && !descriptivePattern.test(tag)) {
      addViolation(
        journalFile,
        line,
        'Nomenclatura de Migrações',
        `A tag '${tag}' no _journal.json possui nome aleatório ou não descritivo. Conforme .agents/rules/descriptive-migrations.md, utilize nomes semânticos em snake_case (ex: 0013_add_is_as_needed_to_medications) passando '--name=<nome_descritivo>' no Drizzle Kit ou renomeando a tag no meta/_journal.json.`,
      );
    }

    const sqlFilePath = path.join(drizzleDir, `${tag}.sql`);
    if (!fs.existsSync(sqlFilePath)) {
      addViolation(
        journalFile,
        line,
        'Nomenclatura de Migrações',
        `O arquivo SQL '${tag}.sql' referenciado no _journal.json não foi encontrado em apps/api/drizzle/.`,
      );
    }
  });

  // Validar arquivos .sql no disco
  const diskFiles = fs.readdirSync(drizzleDir, { withFileTypes: true });
  for (const file of diskFiles) {
    if (!file.isFile() || !file.name.endsWith('.sql')) continue;

    const baseName = file.name.replace(/\.sql$/, '');
    const sqlFilePath = path.join(drizzleDir, file.name);

    if (!HISTORICAL_LEGACY_EXCEPTIONS.has(baseName) && !descriptivePattern.test(baseName)) {
      addViolation(
        sqlFilePath,
        1,
        'Nomenclatura de Migrações',
        `O arquivo '${file.name}' possui codinome aleatório ou não descritivo. Conforme .agents/rules/descriptive-migrations.md, utilize nomes semânticos em snake_case (ex: 0013_add_is_as_needed_to_medications.sql) passando '--name=<nome_descritivo>' no Drizzle Kit ou renomeando o arquivo antes do commit.`,
      );
    }

    if (!journalTags.has(baseName)) {
      addViolation(
        sqlFilePath,
        1,
        'Nomenclatura de Migrações',
        `O arquivo '${file.name}' não possui uma tag correspondente registrada no manifesto apps/api/drizzle/meta/_journal.json.`,
      );
    }
  }
}

// Run all checks
console.log('\n🔍 \x1b[1mExecutando Auditoria de Arquitetura do Health Tracker...\x1b[0m\n');

checkBoundaries();
checkLocalFirstPremises();
checkSchemaMultiTenancy();
checkDescriptiveMigrations();

if (violations.length === 0) {
  console.log('  \x1b[32m✔\x1b[0m Monorepo Boundaries: OK (apps/web, apps/api e packages/shared isolados)');
  console.log('  \x1b[32m✔\x1b[0m Premissa 100% Local: OK (sem SDKs de nuvem ou telemetria externa)');
  console.log('  \x1b[32m✔\x1b[0m Multi-inquilino no Banco: OK (todas as tabelas relacionais possuem user_id)');
  console.log('  \x1b[32m✔\x1b[0m Nomenclatura de Migrações: OK (arquivos SQL e _journal.json seguem padrão descritivo)');
  console.log('\n\x1b[1m\x1b[32m🎉 Conformidade arquitetural validada com sucesso! Nenhum desvio encontrado.\x1b[0m\n');
  process.exit(0);
} else {
  console.error(`\x1b[1m\x1b[31m✖ Foram encontradas ${violations.length} violações arquiteturais:\x1b[0m\n`);
  for (const v of violations) {
    console.error(`  \x1b[31m•\x1b[0m [${v.rule}] \x1b[1m${v.file}:${v.line}\x1b[0m`);
    console.error(`    \x1b[90m${v.message}\x1b[0m\n`);
  }
  process.exit(1);
}
