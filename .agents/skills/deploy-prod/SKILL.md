---
name: deploy-prod
description: Atualiza o ambiente de produção local (HT_PROD_DIR, /opt/health-tracker no Linux ou C:\health-tracker\prod no Windows) sincronizando a branch main, garantindo o daemon Docker ativo, fazendo backup do PostgreSQL 17 e uploads, recriando os containers (prod:down + prod:up) e executando rollback automático em caso de falha.
---

# Deploy e Atualização de Produção Local (`deploy-prod`)

O Health Tracker possui deploy automatizado pós-merge com arquitetura **Zero-RCE Desacoplada**: o workflow público (`.github/workflows/deploy-prod.yml`) roda em `ubuntu-latest` e dispara um `repository_dispatch` para um **repositório privado de operações** (`health-tracker-ops`), onde o **Self-Hosted Runner** local permanece isolado. O deploy também pode ser disparado manualmente via CLI ou pelo agente quando solicitado.

---

## 1. Fluxo Automatizado no CI/CD (Pós-Merge)

1. **Gatilho:** Conclusão com sucesso do workflow `CI` em um `push` na branch `main` do próprio repositório (ou disparo manual via `workflow_dispatch`).
2. **Dispatch seguro:** `deploy-prod.yml` (em `ubuntu-latest`, protegido por `environment: production`) envia `repository_dispatch` (`deploy-prod`) para `health-tracker-ops` usando `OPS_DISPATCH_TOKEN`.
3. **Execução:** O runner privado `[self-hosted, health-tracker-prod]` executa `node scripts/deploy-prod.mjs`. Consulte [docs/guides/deploy-prod-runner.md](../../../docs/guides/deploy-prod-runner.md).

---

## 2. Como Funciona o Script `scripts/deploy-prod.mjs`

O repositório possui dois scripts equivalentes apontando para `HT_PROD_DIR` (fallback: `/opt/health-tracker` no Linux ou `C:\health-tracker\prod` no Windows):

- **Via Node.js / pnpm:**
  ```bash
  pnpm prod:deploy
  ```
- **Via Shell Script (Git Bash / Bash):**
  ```bash
  bash scripts/deploy-prod.sh
  ```

### Etapas Executadas:
1. **Checagem do Docker Daemon**:
   - No Linux, valida o daemon Docker.
   - No Windows, se o **Docker Desktop** estiver fechado, tenta iniciá-lo automaticamente e aguarda até 90s.
2. **Validação Git & Registro de Versão Anterior**:
   - Salva o SHA do commit atual (`git rev-parse HEAD`) para rollback automático.
   - Sincroniza `main`: `git fetch origin main && git checkout main && git pull --ff-only origin main`.
3. **Backup Preventivo (PostgreSQL 17 + Uploads)**:
   - Gera dump binário via `pg_dump -Fc` e arquivo `.tar.gz` da pasta de uploads em `data/backups/` (mantendo os 10 mais recentes) e espelha em `HT_BACKUP_MIRROR_DIR` se configurado.
4. **Recriação dos Containers (`prod:down` + `prod:up`)**:
   - Executa `docker compose down` seguido de `docker compose up -d --build`.
5. **Health Check Pós-Deploy**:
   - Consulta `http://127.0.0.1:${PROD_PORT:-4242}/api/health` aguardando até 45s por resposta `status: "ok"`.
6. **Rollback Automático em Caso de Erro**:
   - Derruba os containers com falha, restaura o backup do PostgreSQL (`pg_restore --clean --if-exists`), reverte o commit anterior e sobe novamente os containers estáveis.

---

## 3. Procedimento Manual para o Agente

1. **Simulação (Opcional):**
   ```bash
   node scripts/deploy-prod.mjs --dry-run
   ```
2. **Execução do Deploy:**
   ```bash
   node scripts/deploy-prod.mjs
   ```
3. **Verificação Pós-Deploy:**
   - Confirme na saída do comando que o health check foi aprovado e informe ao usuário os links exibidos no banner.
