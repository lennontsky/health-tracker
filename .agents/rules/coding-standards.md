---
description: Padrões de código e contratos no monorepo Health Tracker
globs: apps/**/*,packages/**/*
---

# Padrões de Código e Arquitetura

## Regras Inegociáveis
1. **Contratos e Tipos Compartilhados:** NUNCA crie schemas Zod ou interfaces TypeScript duplicadas em `apps/api` ou `apps/web`. Importe obrigatoriamente do pacote `@health-tracker/shared`.
2. **Manipulação de Datas:**
   * No banco e na API, salve e transacione datas SEMPRE em UTC ISO-8601 (`YYYY-MM-DDTHH:mm:ss.sssZ`).
   * Converta para o fuso horário local do usuário apenas no front-end na hora de exibir.
3. **Multi-inquilino (Isolamento por Usuário):**
   * Todas as queries no Drizzle ORM e schemas do banco DEVEM conter a coluna `user_id`.
   * Na API, utilize o middleware para injetar o `user_id` padrão (`00000000-0000-0000-0000-000000000001`).
4. **Execução Local:**
   * Não adicione bibliotecas que exijam autenticação externa ou chamadas para APIs de terceiros na nuvem.
