import { defineConfig } from 'drizzle-kit';
import { fileURLToPath } from 'node:url';

export default defineConfig({
  dialect: 'sqlite',
  schema: './src/db/schema.ts',
  out: './drizzle',
  dbCredentials: {
    url: fileURLToPath(new URL('./data/health-tracker.db', import.meta.url)),
  },
  strict: true,
  verbose: true,
});
