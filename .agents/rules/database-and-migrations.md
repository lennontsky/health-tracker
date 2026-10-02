---
description: Diretrizes para alteração de esquemas e migrações do SQLite com Drizzle ORM
globs: apps/api/src/db/**/*
---

# Diretrizes do Banco de Dados

## Regras para Alteração de Schemas
1. **Modelagem:** Todas as novas tabelas em `apps/api/src/db/schema.ts` devem usar UUIDs como Chave Primária e conter a coluna `user_id`.
2. **Geração de Migrações:** Nunca altere o arquivo do banco SQLite diretamente. Sempre que modificar `schema.ts`, rode `pnpm db:generate` para criar o arquivo de migração.
3. **Drivers:** Utilize estritamente `better-sqlite3` para a conexão local do Fastify.
