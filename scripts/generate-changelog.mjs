import { execSync } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const SECTION_TITLES = {
  feat: '✨ Novidades (Features)',
  fix: '🐛 Correções (Bug Fixes)',
  improvements: '⚡ Melhorias & Refatorações',
  docs: '📚 Documentação',
  other: '🔧 Outras Alterações',
};

export function parseConventionalCommit(subject, hash = '') {
  const trimmed = (subject || '').trim();
  if (!trimmed) return null;

  // Ignora commits automaticos de release
  if (/^chore\(release\):/i.test(trimmed)) {
    return null;
  }

  const match = trimmed.match(/^([a-zA-Z]+)(?:\(([^)]+)\))?(!)?:\s*(.+)$/);
  if (!match) {
    return {
      type: 'other',
      scope: null,
      breaking: /BREAKING CHANGE/i.test(trimmed),
      description: trimmed,
      hash: hash ? hash.slice(0, 7) : '',
      raw: trimmed,
    };
  }

  const [, rawType, scope, bang, description] = match;
  const type = rawType.toLowerCase();
  return {
    type,
    scope: scope || null,
    breaking: Boolean(bang) || /BREAKING CHANGE/i.test(trimmed),
    description: description.trim(),
    hash: hash ? hash.slice(0, 7) : '',
    raw: trimmed,
  };
}

export function determineSemverBump(parsedCommits) {
  const valid = parsedCommits.filter(Boolean);
  if (valid.length === 0) return null;

  if (valid.some((c) => c.breaking)) {
    return 'major';
  }
  if (valid.some((c) => c.type === 'feat')) {
    return 'minor';
  }
  return 'patch';
}

export function bumpVersion(currentVersion = '1.0.0', bumpType = 'patch') {
  const clean = currentVersion.replace(/^v/, '').trim();
  const parts = clean.split('.').map((n) => Number.parseInt(n, 10) || 0);
  const [major = 1, minor = 0, patch = 0] = parts;

  if (bumpType === 'major') {
    return `${major + 1}.0.0`;
  }
  if (bumpType === 'minor') {
    return `${major}.${minor + 1}.0`;
  }
  return `${major}.${minor}.${patch + 1}`;
}

export function formatCommitLine(commit) {
  const scopePrefix = commit.scope ? `**${commit.scope}:** ` : '';
  const hashSuffix = commit.hash ? ` (\`${commit.hash}\`)` : '';
  return `- ${scopePrefix}${commit.description}${hashSuffix}`;
}

export function buildReleaseMarkdown({ version, date, commits }) {
  const cleanVersion = version.replace(/^v/, '');
  const groups = {
    feat: [],
    fix: [],
    improvements: [],
    docs: [],
    other: [],
  };

  for (const c of commits.filter(Boolean)) {
    if (c.type === 'feat') {
      groups.feat.push(formatCommitLine(c));
    } else if (c.type === 'fix') {
      groups.fix.push(formatCommitLine(c));
    } else if (['perf', 'refactor', 'improvements', 'style'].includes(c.type)) {
      groups.improvements.push(formatCommitLine(c));
    } else if (c.type === 'docs') {
      groups.docs.push(formatCommitLine(c));
    } else if (!['chore', 'ci', 'test', 'build'].includes(c.type)) {
      groups.other.push(formatCommitLine(c));
    }
  }

  // Se apenas commits de ci/chore/test entraram no lote, lista em Outras Alteracoes
  const totalLines = Object.values(groups).reduce((acc, arr) => acc + arr.length, 0);
  if (totalLines === 0 && commits.length > 0) {
    for (const c of commits.filter(Boolean)) {
      groups.other.push(formatCommitLine(c));
    }
  }

  const lines = [`## [v${cleanVersion}] - ${date}`, ''];

  for (const key of ['feat', 'fix', 'improvements', 'docs', 'other']) {
    if (groups[key].length > 0) {
      lines.push(`### ${SECTION_TITLES[key]}`);
      lines.push(...groups[key]);
      lines.push('');
    }
  }

  return lines.join('\n').trim();
}

export function prependReleaseToChangelog(existingChangelog, releaseMarkdown) {
  const headerMarker = '---\n';
  const idx = existingChangelog.indexOf(headerMarker);
  if (idx !== -1) {
    const before = existingChangelog.slice(0, idx + headerMarker.length);
    const after = existingChangelog.slice(idx + headerMarker.length).trimStart();
    return `${before}\n${releaseMarkdown}\n\n${after}`;
  }
  return `# 📋 Changelog — Health Tracker\n\n---\n\n${releaseMarkdown}\n\n${existingChangelog}`;
}

export function parseChangelogMarkdown(markdownContent) {
  if (!markdownContent || typeof markdownContent !== 'string') {
    return [];
  }

  const releases = [];
  let currentRelease = null;
  let currentSection = null;

  for (const rawLine of markdownContent.split('\n')) {
    const line = rawLine.trim();
    const releaseMatch = line.match(/^##\s+\[?v?([0-9]+\.[0-9]+\.[0-9]+[^\]]*)\]?\s*-\s*(\d{4}-\d{2}-\d{2})/);
    if (releaseMatch) {
      currentRelease = {
        version: releaseMatch[1].replace(/^v/, ''),
        date: releaseMatch[2],
        sections: [],
      };
      releases.push(currentRelease);
      currentSection = null;
      continue;
    }

    if (!currentRelease) continue;

    const sectionMatch = line.match(/^###\s+(.+)$/);
    if (sectionMatch) {
      currentSection = {
        title: sectionMatch[1].trim(),
        items: [],
      };
      currentRelease.sections.push(currentSection);
      continue;
    }

    if (line.startsWith('- ') && currentSection) {
      currentSection.items.push(line.slice(2).trim());
    }
  }

  return releases;
}

function getLatestReleaseRef(cwd) {
  try {
    const tag = execSync('git describe --tags --abbrev=0 --match "v*.*.*"', {
      cwd,
      encoding: 'utf8',
      stdio: ['ignore', 'pipe', 'ignore'],
    }).trim();
    if (tag) return tag;
  } catch {}

  try {
    const releaseCommit = execSync(
      'git log --grep="^chore(release):" -n 1 --format="%H"',
      { cwd, encoding: 'utf8', stdio: ['ignore', 'pipe', 'ignore'] }
    ).trim();
    if (releaseCommit) return releaseCommit;
  } catch {}

  return null;
}

function getCommitsSinceRef(cwd, fromRef, toRef = 'HEAD') {
  const range = fromRef ? `${fromRef}..${toRef}` : `${toRef}~1..${toRef}`;
  try {
    const raw = execSync(`git log ${range} --no-merges --format="%H|||%s"`, {
      cwd,
      encoding: 'utf8',
      stdio: ['ignore', 'pipe', 'ignore'],
    }).trim();
    if (!raw) return [];
    return raw
      .split('\n')
      .map((line) => {
        const [hash, subject] = line.split('|||');
        return parseConventionalCommit(subject, hash);
      })
      .filter(Boolean);
  } catch {
    return [];
  }
}

async function main() {
  const args = process.argv.slice(2);
  const isDryRun = args.includes('--dry-run');
  const rootDir = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
  const pkgPath = path.join(rootDir, 'package.json');
  const changelogPath = path.join(rootDir, 'CHANGELOG.md');

  const pkg = JSON.parse(fs.readFileSync(pkgPath, 'utf8'));
  const currentVersion = pkg.version || '1.0.0';
  const fromRef = getLatestReleaseRef(rootDir);
  const commits = getCommitsSinceRef(rootDir, fromRef, 'HEAD');

  if (commits.length === 0) {
    console.log('ℹ️  Nenhum commit novo elegível para geração de release.');
    if (process.env.GITHUB_OUTPUT) {
      fs.appendFileSync(process.env.GITHUB_OUTPUT, `bumped=false\nversion=${currentVersion}\n`, 'utf8');
    }
    return;
  }

  const bumpType = determineSemverBump(commits) || 'patch';
  const nextVersion = bumpVersion(currentVersion, bumpType);
  const today = new Date().toISOString().slice(0, 10);
  const releaseMarkdown = buildReleaseMarkdown({
    version: nextVersion,
    date: today,
    commits,
  });

  console.log(`\n🚀 Nova Release Calculada: v${currentVersion} ➜ v${nextVersion} (${bumpType.toUpperCase()})`);
  console.log('─────────────────────────────────────────────────────────────');
  console.log(releaseMarkdown);
  console.log('─────────────────────────────────────────────────────────────\n');

  if (isDryRun) {
    console.log('   [dry-run] Não alterou package.json nem CHANGELOG.md.');
    return;
  }

  pkg.version = nextVersion;
  fs.writeFileSync(pkgPath, JSON.stringify(pkg, null, 2) + '\n', 'utf8');

  const existingChangelog = fs.existsSync(changelogPath)
    ? fs.readFileSync(changelogPath, 'utf8')
    : '';
  const updatedChangelog = prependReleaseToChangelog(existingChangelog, releaseMarkdown);
  fs.writeFileSync(changelogPath, updatedChangelog, 'utf8');

  console.log(`✅ package.json e CHANGELOG.md atualizados para v${nextVersion}!`);

  if (process.env.GITHUB_OUTPUT) {
    const delimiter = `EOF_${Date.now()}`;
    const outputLines = [
      'bumped=true',
      `version=${nextVersion}`,
      `tag=v${nextVersion}`,
      `release_notes<<${delimiter}`,
      releaseMarkdown,
      delimiter,
      '',
    ].join('\n');
    fs.appendFileSync(process.env.GITHUB_OUTPUT, outputLines, 'utf8');
  }
}

const isDirectExecution =
  process.argv[1] &&
  fileURLToPath(import.meta.url) === path.resolve(process.argv[1]);

if (isDirectExecution) {
  main().catch((err) => {
    console.error('❌ Erro ao gerar changelog:', err?.message || err);
    process.exit(1);
  });
}
