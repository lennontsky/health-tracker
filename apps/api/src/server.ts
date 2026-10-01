import cors from '@fastify/cors';
import multipart from '@fastify/multipart';
import fastifyStatic from '@fastify/static';
import swagger from '@fastify/swagger';
import swaggerUi from '@fastify/swagger-ui';
import Fastify from 'fastify';
import { mkdirSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { registerTenantMiddleware } from './middleware/tenant.js';
import { moodRoutes } from './routes/mood.js';
import { medicationRoutes } from './routes/medications.js';
import { symptomRoutes } from './routes/symptoms.js';
import { sleepRoutes } from './routes/sleep.js';
import { mealRoutes } from './routes/meals.js';
import { dashboardRoutes } from './routes/dashboard.js';
import { appointmentRoutes } from './routes/appointments.js';

const uploadsRoot = fileURLToPath(new URL('../data/uploads', import.meta.url));
const mealUploads = fileURLToPath(
  new URL('../data/uploads/meals', import.meta.url),
);

export async function buildServer() {
  mkdirSync(mealUploads, { recursive: true });

  const app = Fastify({ logger: true });

  registerTenantMiddleware(app);

  // Tolera requisições com Content-Type: application/json e corpo vazio (ex: DELETE)
  app.addContentTypeParser(
    'application/json',
    { parseAs: 'string' },
    (_req, body, done) => {
      const rawBody = (body as string | undefined)?.trim();
      if (!rawBody || rawBody.length === 0) {
        done(null, undefined);
        return;
      }
      try {
        done(null, JSON.parse(rawBody));
      } catch (err) {
        const error = err as Error & { statusCode?: number };
        error.statusCode = 400;
        done(error, undefined);
      }
    },
  );

  await app.register(swagger, {
    openapi: {
      info: {
        title: 'Health Tracker API',
        description:
          'API local para acompanhamento de humor, medicamentos, sintomas, sono e refeições.',
        version: '1.0.0',
      },
      tags: [
        { name: 'mood', description: 'Registros de humor' },
        { name: 'medications', description: 'Medicamentos e tomadas' },
        { name: 'symptoms', description: 'Catálogo e ocorrências de sintomas' },
        { name: 'sleep', description: 'Episódios de sono' },
        { name: 'meals', description: 'Refeições e fotos' },
        { name: 'appointments', description: 'Consultas médicas' },
        { name: 'dashboard', description: 'Dados agregados para o gráfico' },
      ],
    },
  });
  await app.register(swaggerUi, {
    routePrefix: '/docs',
    uiConfig: {
      docExpansion: 'list',
      deepLinking: false,
    },
  });

  await app.register(cors, {
    origin: process.env.WEB_ORIGIN?.split(',').map((origin) => origin.trim()) ?? [
      'http://localhost:5173',
      'http://127.0.0.1:5173',
    ],
  });
  await app.register(multipart, {
    limits: {
      fileSize: 10 * 1024 * 1024,
      files: 1,
    },
  });
  await app.register(fastifyStatic, {
    root: uploadsRoot,
    prefix: '/uploads/',
    decorateReply: false,
  });

  await app.register(moodRoutes);
  await app.register(medicationRoutes);
  await app.register(symptomRoutes);
  await app.register(sleepRoutes);
  await app.register(mealRoutes);
  await app.register(appointmentRoutes);
  await app.register(dashboardRoutes);
  app.get('/health', async () => ({ status: 'ok' }));

  return app;
}
