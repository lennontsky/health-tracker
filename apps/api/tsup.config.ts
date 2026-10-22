import { defineConfig } from 'tsup';

export default defineConfig({
  entry: {
    server: 'src/server.ts',
    etl: 'src/db/etl/sqlite-to-postgres.ts',
  },
  format: ['esm'],
  clean: true,
  noExternal: ['@health-tracker/shared'],
});
