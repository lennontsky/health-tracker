import fs from 'node:fs';
import path from 'node:path';
import { FastifyInstance } from 'fastify';
import type {
  AppEnvironment,
  ChangelogRelease,
  ChangelogResponse,
  HealthCheckResponse,
} from '@health-tracker/shared';

function getCandidateRootDirs(): string[] {
  const cwd = process.cwd();
  return [
    cwd,
    path.resolve(cwd, '..'),
    path.resolve(cwd, '..', '..'),
  ];
}

export function resolveAppEnvironment(): AppEnvironment {
  const raw = (process.env.APP_ENV || '').trim().toLowerCase();
  if (raw === 'staging') return 'staging';
  if (raw === 'production') return 'production';
  if (raw === 'development') return 'development';
  if (process.env.NODE_ENV === 'production') return 'production';
  return 'development';
}

export function getAppVersion(): string {
  for (const dir of getCandidateRootDirs()) {
    const pkgPath = path.join(dir, 'package.json');
    if (fs.existsSync(pkgPath)) {
      try {
        const pkg = JSON.parse(fs.readFileSync(pkgPath, 'utf8'));
        if (pkg.name === 'health-tracker-monorepo' && pkg.version) {
          return String(pkg.version);
        }
      } catch {}
    }
  }
  return '1.0.0';
}

export function parseChangelogMarkdown(markdownContent: string): ChangelogRelease[] {
  if (!markdownContent) return [];

  const releases: ChangelogRelease[] = [];
  let currentRelease: ChangelogRelease | null = null;
  let currentSection: { title: string; items: string[] } | null = null;

  for (const rawLine of markdownContent.split('\n')) {
    const line = rawLine.trim();
    const releaseMatch = line.match(
      /^##\s+\[?v?([0-9]+\.[0-9]+\.[0-9]+[^\]]*)\]?\s*-\s*(\d{4}-\d{2}-\d{2})/,
    );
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

export function getChangelogReleases(): ChangelogRelease[] {
  for (const dir of getCandidateRootDirs()) {
    const changelogPath = path.join(dir, 'CHANGELOG.md');
    if (fs.existsSync(changelogPath)) {
      try {
        const raw = fs.readFileSync(changelogPath, 'utf8');
        const parsed = parseChangelogMarkdown(raw);
        if (parsed.length > 0) return parsed;
      } catch {}
    }
  }

  return [
    {
      version: getAppVersion(),
      date: new Date().toISOString().slice(0, 10),
      sections: [
        {
          title: '✨ Novidades (Features)',
          items: ['Versão inicial estabilizada do Health Tracker doméstico.'],
        },
      ],
    },
  ];
}

export async function healthRoutes(app: FastifyInstance) {
  const handler = async (): Promise<HealthCheckResponse> => {
    return {
      status: 'ok',
      timestamp: new Date().toISOString(),
      uptime: Math.floor(process.uptime()),
      environment: resolveAppEnvironment(),
      version: getAppVersion(),
    };
  };

  const schema = {
    tags: ['health'],
    summary: 'Health check da API local',
    description: 'Retorna status 200, ambiente ativo e versão da aplicação.',
    response: {
      200: {
        type: 'object',
        properties: {
          status: { type: 'string', example: 'ok' },
          timestamp: { type: 'string', format: 'date-time' },
          uptime: { type: 'number', example: 120 },
          environment: {
            type: 'string',
            enum: ['development', 'staging', 'production'],
            example: 'production',
          },
          version: { type: 'string', example: '1.0.0' },
        },
        required: ['status', 'timestamp', 'uptime'],
      },
    },
  };

  const changelogSchema = {
    tags: ['health'],
    summary: 'Histórico de versões e novidades (Changelog)',
    description: 'Retorna a versão atual, o ambiente ativo e a lista estruturada de releases do CHANGELOG.md.',
    response: {
      200: {
        type: 'object',
        properties: {
          currentVersion: { type: 'string', example: '1.0.0' },
          environment: {
            type: 'string',
            enum: ['development', 'staging', 'production'],
          },
          releases: {
            type: 'array',
            items: {
              type: 'object',
              properties: {
                version: { type: 'string' },
                date: { type: 'string' },
                sections: {
                  type: 'array',
                  items: {
                    type: 'object',
                    properties: {
                      title: { type: 'string' },
                      items: {
                        type: 'array',
                        items: { type: 'string' },
                      },
                    },
                  },
                },
              },
            },
          },
        },
      },
    },
  };

  app.get('/api/health', { schema }, handler);
  app.get('/api/ping', { schema }, handler);
  app.get('/health', { schema }, handler);

  app.get('/api/changelog', { schema: changelogSchema }, async (): Promise<ChangelogResponse> => {
    return {
      currentVersion: getAppVersion(),
      environment: resolveAppEnvironment(),
      releases: getChangelogReleases(),
    };
  });
}
