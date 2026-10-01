import { buildServer } from './server.js';

const app = await buildServer();
const port = Number(process.env.PORT ?? 3333);
const host = process.env.HOST ?? '0.0.0.0';

if (!Number.isInteger(port) || port < 1 || port > 65535) {
  throw new Error(`Invalid PORT value: ${process.env.PORT}`);
}

await app.listen({ port, host });
