import { fileURLToPath } from 'node:url';
import { dirname, join, resolve } from 'node:path';
import fs from 'node:fs';

export type UploadCategory = 'avatars' | 'meals' | 'appointments' | 'events' | 'plants';

export function resolveUploadsRoot(): string {
  if (process.env.UPLOADS_PATH) {
    return resolve(process.env.UPLOADS_PATH);
  }

  if (process.env.DATABASE_PATH) {
    return join(dirname(resolve(process.env.DATABASE_PATH)), 'uploads');
  }

  // Busca subindo na árvore de diretórios por data/uploads existente
  let currentDir = dirname(fileURLToPath(import.meta.url));
  for (let i = 0; i < 5; i++) {
    const candidate = join(currentDir, 'data', 'uploads');
    if (fs.existsSync(candidate)) {
      return candidate;
    }
    const parentDir = dirname(currentDir);
    if (parentDir === currentDir) break;
    currentDir = parentDir;
  }

  // Fallback caso a pasta ainda não exista no disco:
  // Em dist: apps/api/dist/server.js -> ../data/uploads
  // Em dev (src): apps/api/src/lib/uploads.ts -> ../../data/uploads
  const isDist = import.meta.url.includes('/dist/') || import.meta.url.includes('\\dist\\');
  return fileURLToPath(
    new URL(isDist ? '../data/uploads' : '../../data/uploads', import.meta.url),
  );
}

export function getUploadsDir(category?: UploadCategory): string {
  const root = resolveUploadsRoot();
  return category ? join(root, category) : root;
}

export async function ensureUploadsDir(category?: UploadCategory): Promise<string> {
  const dir = getUploadsDir(category);
  await fs.promises.mkdir(dir, { recursive: true });
  return dir;
}
