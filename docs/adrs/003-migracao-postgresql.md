# ADR-003: Migração de SQLite para PostgreSQL 17

**Status:** Accepted  
**Date:** 2026-10-22  
**Decisores:** Lennon Miranda, Clara Anna Miranda  
**Épica:** [#240](https://github.com/lennontsky/health-tracker/issues/240) | **Tasks:** [#242](https://github.com/lennontsky/health-tracker/issues/242), [#243](https://github.com/lennontsky/health-tracker/issues/243), [#244](https://github.com/lennontsky/health-tracker/issues/244), [#245](https://github.com/lennontsky/health-tracker/issues/245)

---

## 📌 Contexto & Motivação

O Health Tracker nasceu como um aplicativo monousuário rodando sobre SQLite local com `better-sqlite3`. Com a evolução para a funcionalidade Multi-usuário Familiar (Issue #17) e uso concorrente simultâneo entre cônjuges, o SQLite apresentou limitações estruturais:
1. **Concorrência de Escrita:** Embora o WAL mode mitigue leituras bloqueadas, o SQLite impõe lock exclusivo de escrita a nível de banco de dados (`SQLITE_BUSY`), limitando a escalabilidade com múltiplos membros da família operando ao mesmo tempo.
2. **Tipagem e Constraints Nativas:** O SQLite possui tipagem fraca (Type Affinity) e armazena UUIDs, datas e booleanos como strings e inteiros. A ausência de suporte nativo a UUIDs e JSONB impedia índices otimizados e validações estruturais a nível de motor de banco.
3. **Backup e Rotação em Produção:** Backups em tempo de execução via cópia física de arquivo dependiam de consolidação manual de WAL (`.db-wal`), enquanto motores relacionais cliente-servidor oferecem ferramentas maduras como `pg_dump` com compressão e restore atômico.

---

## 🏛️ Decisão Arquitetural

Decidimos migrar o sistema de persistência da API de **SQLite** para **PostgreSQL 17** em contêineres Docker, estruturado em uma estratégia de 4 fases de baixo risco:

1. **Infraestrutura em Camadas (Fase 1 - #242):**
   - Criação do serviço `postgres:17-alpine` com healthcheck nativo (`pg_isready`) em `docker-compose.yml` (produção) e `docker-compose.dev.yml` (desenvolvimento).
   - Definição de credenciais via `.env` (`POSTGRES_USER`, `POSTGRES_PASSWORD`, `POSTGRES_DB`, `DATABASE_URL`).

2. **Desacoplamento de Paths e Queries (Fase 2 - #243):**
   - Extração do caminho de uploads para a variável de ambiente `UPLOADS_PATH`, desacoplando a pasta física de anexos da localização do arquivo SQLite.
   - Refatoração de queries dependentes de metadados SQLite (`result.changes`) para cláusulas SQL padrão `.returning()`.

3. **Motor de ETL com Dupla Validação (Fase 3 - #244):**
   - Implementação de um CLI de migração atômica (`sqlite-to-postgres.ts`) com snapshot consistente via `sqlite.backup()`.
   - Carga topológica respeitando Foreign Keys em transação única (`sql.begin`).
   - Validação dupla: contagem estrita de registros + verificação de integridade via hash determinístico SHA-256 por tabela.

4. **Cutover da Aplicação e Deploy Contínuo (Fase 4 - #245):**
   - Troca do driver Drizzle ORM para `drizzle-orm/postgres-js` e driver nativo `postgres` (`postgres.js`).
   - Transição das transações para padrão assíncrono `await db.transaction(async (tx) => ...)`.
   - Adição de advisory lock (`pg_advisory_lock`) em migrações para impedir condições de corrida entre workers paralelos.
   - Tratamento de erros específicos do PostgreSQL (ex: `22P02` para UUID inválido, `23503` para violação de FK, `23505` para duplicidade) no Fastify error handler.
   - Automação no script `deploy-prod.mjs`: detecção automática de banco SQLite não migrado, execução do ETL, criação do marcador `.migrated-to-postgres`, backup rotativo com `pg_dump -Fc` e rollback automatizado com `pg_restore`.

---

## ⚖️ Consequências

### Prós:
- **Alta Concorrência:** Suporte pleno a transações concorrentes simultâneas por linha (MVCC), sem risco de `SQLITE_BUSY`.
- **Integridade de Dados:** Validações de UUID, booleanos, JSONB e foreign keys aplicadas diretamente pela engine do PostgreSQL.
- **Zero Lock-in na Nuvem:** O PostgreSQL roda em contêiner local isolado no ambiente do usuário, mantendo a premissa fundamental do Health Tracker de ser 100% local e privado.
- **Resiliência e Recuperação:** Rotinas automáticas de backup binário (`.dump`) e restauração com `pg_restore --clean`.

### Contras / Trade-offs:
- **Consumo de Memória:** O container do PostgreSQL consome aproximadamente 30-50MB de RAM adicionais em relação ao processo SQLite in-process.
- **Assincronismo:** Todas as transações no código precisam obrigatoriamente aguardar promessas assíncronas (`await`), o que foi coberto e padronizado em 100% dos services da API.
