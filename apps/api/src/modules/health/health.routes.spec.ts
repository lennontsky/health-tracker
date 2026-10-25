import { describe, it, expect, beforeAll, afterAll, afterEach } from 'vitest';
import type { FastifyInstance } from 'fastify';
import { buildServer } from '../../app.js';
import { isDatabaseReachable } from '../../test/db-helper.js';
import { parseChangelogMarkdown, resolveAppEnvironment } from './health.routes.js';

const dbAvailable = await isDatabaseReachable();

describe('Health & Changelog Helpers (Unit)', () => {
  const originalAppEnv = process.env.APP_ENV;
  const originalNodeEnv = process.env.NODE_ENV;

  afterEach(() => {
    process.env.APP_ENV = originalAppEnv;
    process.env.NODE_ENV = originalNodeEnv;
  });

  it('resolveAppEnvironment deve distinguir development, staging e production', () => {
    process.env.APP_ENV = 'staging';
    expect(resolveAppEnvironment()).toBe('staging');

    process.env.APP_ENV = 'production';
    expect(resolveAppEnvironment()).toBe('production');

    process.env.APP_ENV = '';
    process.env.NODE_ENV = 'development';
    expect(resolveAppEnvironment()).toBe('development');
  });

  it('parseChangelogMarkdown deve extrair versoes, datas e secoes do CHANGELOG.md', () => {
    const sample = [
      '# Changelog',
      '---',
      '## [v1.2.0] - 2026-10-25',
      '### ✨ Novidades (Features)',
      '- **web:** nova etiqueta STAGING',
      '### 🐛 Correções (Bug Fixes)',
      '- **infra:** corrige git fetch',
    ].join('\n');

    const releases = parseChangelogMarkdown(sample);
    expect(releases).toHaveLength(1);
    expect(releases[0].version).toBe('1.2.0');
    expect(releases[0].date).toBe('2026-10-25');
    expect(releases[0].sections).toHaveLength(2);
    expect(releases[0].sections[0].title).toBe('✨ Novidades (Features)');
    expect(releases[0].sections[0].items).toEqual(['**web:** nova etiqueta STAGING']);
  });
});

describe.runIf(dbAvailable)('Health Routes', () => {
  let app: FastifyInstance;

  beforeAll(async () => {
    app = await buildServer();
    await app.ready();
  });

  afterAll(async () => {
    if (app) await app.close();
  });

  it('GET /api/health should return 200 with status ok, environment and version', async () => {
    const response = await app.inject({
      method: 'GET',
      url: '/api/health',
    });

    expect(response.statusCode).toBe(200);
    const body = response.json();
    expect(body.status).toBe('ok');
    expect(body).toHaveProperty('timestamp');
    expect(body).toHaveProperty('uptime');
    expect(typeof body.uptime).toBe('number');
    expect(['development', 'staging', 'production']).toContain(body.environment);
    expect(typeof body.version).toBe('string');
  });

  it('GET /api/changelog should return 200 with currentVersion, environment and releases list', async () => {
    const response = await app.inject({
      method: 'GET',
      url: '/api/changelog',
    });

    expect(response.statusCode).toBe(200);
    const body = response.json();
    expect(typeof body.currentVersion).toBe('string');
    expect(['development', 'staging', 'production']).toContain(body.environment);
    expect(Array.isArray(body.releases)).toBe(true);
    expect(body.releases.length).toBeGreaterThan(0);
    expect(body.releases[0]).toHaveProperty('version');
    expect(body.releases[0]).toHaveProperty('sections');
  });

  it('GET /api/ping should return 200 with status ok', async () => {
    const response = await app.inject({
      method: 'GET',
      url: '/api/ping',
    });

    expect(response.statusCode).toBe(200);
    const body = response.json();
    expect(body.status).toBe('ok');
    expect(body).toHaveProperty('timestamp');
  });

  it('GET /health should return 200 for Docker/container probes', async () => {
    const response = await app.inject({
      method: 'GET',
      url: '/health',
    });

    expect(response.statusCode).toBe(200);
    const body = response.json();
    expect(body.status).toBe('ok');
  });
});
