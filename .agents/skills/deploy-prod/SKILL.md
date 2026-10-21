---
name: deploy-prod
description: Atualiza o ambiente de produção local (C:\Users\clara\dev\pessoal\prod\health-tracker) sincronizando a branch main, iniciando o Docker Desktop automaticamente se estiver fechado, fazendo backup do banco SQLite, recriando os containers (prod:down + prod:up) e executando rollback automático em caso de falha.
---

# Deploy e Atualização de Produção Local (`deploy-prod`)

O Health Tracker possui deploy automatizado pós-merge acionado via GitHub Actions (`.github/workflows/deploy-prod.yml`) rodando em um **Self-Hosted Runner** local. Além disso, o deploy pode ser disparado manualmente via CLI ou pelo agente quando solicitado.

---

## 1. Fluxo Automatizado no CI/CD (Pós-Merge)

1. **Gatilho:** Merge de Pull Request na branch `main` e conclusão com sucesso do workflow `CI` (ou disparo manual via `workflow_dispatch`).
2. **Runner:** Etiquetado como `[self-hosted, health-tracker-prod]`. Para detalhes de instalação e migração de máquina, consulte [docs/guides/deploy-prod-runner.md](../../../docs/guides/deploy-prod-runner.md).
3. **Execução:** O runner executa `node scripts/deploy-prod.mjs`.

---

## 2. Como Funciona o Script `scripts/deploy-prod.mjs`

O repositório possui dois scripts equivalentes que automatizam todo o ciclo de atualização apontando para `C:\Users\clara\dev\pessoal\prod\health-tracker` (ou caminho definido em `HT_PROD_DIR`):

- **Via Node.js / pnpm (PowerShell, CMD ou Git Bash):**
  ```bash
  pnpm prod:deploy
  ```
- **Via Shell Script (Git Bash):**
  ```bash
  bash scripts/deploy-prod.sh
  ```

### Etapas Executadas:
1. **Auto-Start do Docker Desktop (Windows) / Detecção de Daemon (Linux)**:
   - Verifica se o daemon do Docker está ativo (`docker info`).
   - No Windows, se o **Docker Desktop estiver fechado**, inicia automaticamente `C:\Program Files\Docker\Docker\Docker Desktop.exe` e aguarda até 90 segundos o motor ficar pronto.
   - No Linux, valida o daemon do Docker via socket.
2. **Validação Git & Registro de Versão Anterior**:
   - Salva o hash do commit atual (`git rev-parse HEAD`) para permitir rollback automático se necessário.
   - Sincroniza a branch `main`: `git fetch origin main && git checkout main && git pull --ff-only origin main`.
3. **Backup Preventivo do SQLite**:
   - Copia `data/sqlite/health-tracker.db` para `data/backups/health-tracker-YYYYMMDD-HHMMSS.db` e mantém os 5 backups mais recentes.
4. **Recriação dos Containers (`prod:down` + `prod:up`)**:
   - Executa `docker compose down`.
   - Executa `docker compose up -d --build`.
5. **Health Check Pós-Deploy**:
   - Consulta `http://127.0.0.1/api/health` aguardando até 45s por resposta `status: "ok"`.
6. **Rollback Automático em Caso de Erro**:
   - Caso o build falhe ou o health check expire, o script automaticamente derruba os containers, restaura o backup do SQLite, desfaz o pull (`git checkout <commit_anterior>`) e reativa os containers com a versão estável anterior.

---

## 3. Procedimento Manual para o Agente

1. **Simulação (Opcional)**:
   - Para apenas validar o estado do diretório de produção sem derrubar os containers:
     ```bash
     node scripts/deploy-prod.mjs --dry-run
     ```
2. **Execução do Deploy**:
   - Execute:
     ```bash
     node scripts/deploy-prod.mjs
     ```
3. **Verificação Pós-Deploy**:
   - Confirme na saída do comando que o health check foi aprovado e informe ao usuário os links de acesso exibidos no banner.
