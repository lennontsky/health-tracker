import { defineWorkspace } from 'vitest/config';

export default defineWorkspace([{ test: { include: [], coverage: { reporter: ['text', 'json-summary', 'html'], provider: 'v8' } } },
  {
    extends: './apps/api/vite.config.ts',
    test: {
      name: 'api',
      environment: 'node',
      include: ['apps/api/src/**/*.spec.ts', 'apps/api/src/**/*.test.ts'],
    },
  },
  {
    extends: './apps/web/vite.config.ts',
    test: {
      name: 'web',
      environment: 'jsdom',
      include: ['apps/web/src/**/*.spec.ts', 'apps/web/src/**/*.test.ts', 'apps/web/src/**/*.spec.tsx', 'apps/web/src/**/*.test.tsx'],
    },
  },
  {
    test: {
      name: 'shared',
      environment: 'node',
      include: ['packages/shared/src/**/*.spec.ts', 'packages/shared/src/**/*.test.ts'],
    },
  },
  {
    test: {
      name: 'scripts',
      environment: 'node',
      include: ['scripts/**/*.spec.ts', 'scripts/**/*.test.ts'],
    },
  }
]);
