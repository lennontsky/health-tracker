import { describe, it, expect, beforeEach, afterEach, vi } from 'vitest';
import { resolveUploadsRoot, getUploadsDir, ensureUploadsDir } from './uploads.js';
import fs from 'node:fs';
import { join } from 'node:path';
import os from 'node:os';

describe('uploads helper', () => {
  const originalEnv = { ...process.env };

  beforeEach(() => {
    process.env = { ...originalEnv };
  });

  afterEach(() => {
    process.env = { ...originalEnv };
  });

  it('deve priorizar UPLOADS_PATH quando definido', () => {
    process.env.UPLOADS_PATH = '/custom/uploads';
    expect(resolveUploadsRoot()).toMatch(/[\\/]custom[\\/]uploads$/);
  });

  it('deve derivar uploads de DATABASE_PATH quando definido', () => {
    delete process.env.UPLOADS_PATH;
    process.env.DATABASE_PATH = '/app/apps/api/data/health-tracker.db';
    const root = resolveUploadsRoot();
    expect(root).toMatch(/[\\/]app[\\/]apps[\\/]api[\\/]data[\\/]uploads$/);
  });

  it('deve utilizar fallback para pasta local uploads quando UPLOADS_PATH e DATABASE_PATH estiverem ausentes', () => {
    delete process.env.UPLOADS_PATH;
    delete process.env.DATABASE_PATH;
    const root = resolveUploadsRoot();
    expect(root).toMatch(/[\\/]data[\\/]uploads$/);
  });

  it('deve retornar subdiretório de categoria correto', () => {
    process.env.UPLOADS_PATH = '/base/uploads';
    expect(getUploadsDir('avatars')).toMatch(/[\\/]base[\\/]uploads[\\/]avatars$/);
    expect(getUploadsDir('meals')).toMatch(/[\\/]base[\\/]uploads[\\/]meals$/);
    expect(getUploadsDir('appointments')).toMatch(/[\\/]base[\\/]uploads[\\/]appointments$/);
    expect(getUploadsDir('events')).toMatch(/[\\/]base[\\/]uploads[\\/]events$/);
  });

  it('deve criar pasta recursivamente com ensureUploadsDir', async () => {
    const tempDir = join(os.tmpdir(), `test-uploads-${Date.now()}`);
    process.env.UPLOADS_PATH = tempDir;

    const avatarsDir = await ensureUploadsDir('avatars');
    expect(fs.existsSync(avatarsDir)).toBe(true);

    // Limpeza
    fs.rmSync(tempDir, { recursive: true, force: true });
  });
});
