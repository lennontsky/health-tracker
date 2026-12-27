import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import {
  buildReleaseMarkdown,
  bumpVersion,
  determineSemverBump,
  parseChangelogMarkdown,
  parseConventionalCommit,
  prependReleaseToChangelog,
} from './generate-changelog.mjs';
import { resolveBackupSearchDirs, syncStagingUploads } from './staging-sync-data.mjs';

describe('scripts/generate-changelog & staging-sync-data', () => {
  let tmpDir: string;

  beforeEach(() => {
    tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), 'ht-changelog-test-'));
  });

  afterEach(() => {
    if (tmpDir && fs.existsSync(tmpDir)) {
      fs.rmSync(tmpDir, { recursive: true, force: true });
    }
  });

  it('parseConventionalCommit deve classificar escopo, tipo e breaking changes', () => {
    const feat = parseConventionalCommit('feat(web): adicionar modal de changelog', 'abc1234567');
    expect(feat).toEqual({
      type: 'feat',
      scope: 'web',
      breaking: false,
      description: 'adicionar modal de changelog',
      hash: 'abc1234',
      raw: 'feat(web): adicionar modal de changelog',
    });

    const breaking = parseConventionalCommit('feat(api)!: remover rota legada', 'def9876543');
    expect(breaking?.breaking).toBe(true);

    // Commits automaticos de release sao ignorados
    expect(parseConventionalCommit('chore(release): v1.2.0 [skip ci]')).toBeNull();
  });

  it('determineSemverBump e bumpVersion devem calcular major, minor e patch corretamente', () => {
    const patchCommits = [parseConventionalCommit('fix(api): corrigir erro 500')];
    expect(determineSemverBump(patchCommits)).toBe('patch');
    expect(bumpVersion('1.0.0', 'patch')).toBe('1.0.1');

    const minorCommits = [
      parseConventionalCommit('fix(api): corrigir erro 500'),
      parseConventionalCommit('feat(web): nova tela'),
    ];
    expect(determineSemverBump(minorCommits)).toBe('minor');
    expect(bumpVersion('1.0.1', 'minor')).toBe('1.1.0');

    const majorCommits = [parseConventionalCommit('feat(db)!: mudar schema')];
    expect(determineSemverBump(majorCommits)).toBe('major');
    expect(bumpVersion('1.1.0', 'major')).toBe('2.0.0');
  });

  it('buildReleaseMarkdown, prependReleaseToChangelog e parseChangelogMarkdown devem funcionar em conjunto', () => {
    const commits = [
      parseConventionalCommit('feat(web): exibir STAGING na badge', '1111111'),
      parseConventionalCommit('fix(infra): git nao interativo', '2222222'),
      parseConventionalCommit('docs(infra): guia do servidor domestico', '3333333'),
    ];

    const md = buildReleaseMarkdown({
      version: '1.1.0',
      date: '2026-10-25',
      commits,
    });

    expect(md).toContain('## [v1.1.0] - 2026-10-25');
    expect(md).toContain('### ✨ Novidades (Features)');
    expect(md).toContain('- **web:** exibir STAGING na badge (`1111111`)');
    expect(md).toContain('### 🐛 Correções (Bug Fixes)');
    expect(md).toContain('### 📚 Documentação');

    const existing = '# 📋 Changelog\n\n---\n\n## [v1.0.0] - 2026-10-20\n\n### ✨ Novidades (Features)\n- Inicial\n';
    const updated = prependReleaseToChangelog(existing, md);
    const parsed = parseChangelogMarkdown(updated);

    expect(parsed).toHaveLength(2);
    expect(parsed[0].version).toBe('1.1.0');
    expect(parsed[1].version).toBe('1.0.0');
  });

  it('resolveBackupSearchDirs e syncStagingUploads devem sincronizar fotos da producao para staging', () => {
    const prodDir = path.join(tmpDir, 'prod');
    const mirrorDir = path.join(tmpDir, 'mirror');
    const stagingUploadsDir = path.join(tmpDir, 'staging', 'uploads');

    const dirs = resolveBackupSearchDirs({
      customProdDir: prodDir,
      mirrorDir,
    });
    expect(dirs[0]).toBe(path.join(prodDir, 'data', 'backups'));
    expect(dirs[1]).toBe(path.resolve(mirrorDir));

    // Cria foto na producao simulada
    const prodAvatarDir = path.join(prodDir, 'data', 'sqlite', 'uploads', 'avatars');
    fs.mkdirSync(prodAvatarDir, { recursive: true });
    fs.writeFileSync(path.join(prodAvatarDir, 'member-b.webp'), 'avatar-member-b', 'utf8');

    const result = syncStagingUploads({
      prodDir,
      stagingUploadsDir,
      searchDirs: dirs,
    });

    expect(result.source).toBe('directory');
    expect(fs.existsSync(path.join(stagingUploadsDir, 'avatars', 'member-b.webp'))).toBe(true);
    expect(fs.readFileSync(path.join(stagingUploadsDir, 'avatars', 'member-b.webp'), 'utf8')).toBe('avatar-member-b');
  });
});
