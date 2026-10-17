---
name: deploy-prod
description: Atualiza o ambiente de produção local (C:\Users\clara\dev\pessoal\prod\health-tracker) sincronizando a branch main, iniciando o Docker Desktop automaticamente se estiver fechado, fazendo backup do banco SQLite e recriando os containers (prod:down + prod:up).
---

# Deploy e Atualização de Produção Local (`deploy-prod`)

Use esta skill sempre que o usuário pedir para atualizar o ambiente de produção local com a branch `main` mais recente, fazer deploy local ou reiniciar os containers de produção.

---

## 1. Como Funciona o Fluxo Automatizado

O repositório possui dois scripts equivalentes que automatizam todo o ciclo de atualização apontando para `C:\Users\clara\dev\pessoal\prod\health-tracker` (`/c/Users/clara/dev/pessoal/prod/health-tracker`):

- **Via Node.js / pnpm (PowerShell, CMD ou Git Bash):**
  ```bash
  pnpm prod:deploy
  ```
- **Via Shell Script (Git Bash):**
  ```bash
  bash scripts/deploy-prod.sh
  ```

### Etapas Executadas pelo Script:
1. **Auto-Start do Docker Desktop**:
   - Verifica se o daemon do Docker está ativo (`docker info`).
   - Se o **Docker Desktop estiver fechado**, inicia automaticamente `C:\Program Files\Docker\Docker\Docker Desktop.exe` e aguarda até 90 segundos (checando a cada 3s) até o motor do Docker ficar pronto.
2. **Validação e Atualização Git (`main`)**:
   - Acessa `C:\Users\clara\dev\pessoal\prod\health-tracker` (ou o caminho definido em `HT_PROD_DIR`).
   - Verifica se não há alterações locais não commitadas (`git status --porcelain`).
   - Executa `git fetch origin main`, `git checkout main` e `git pull --ff-only origin main`.
3. **Backup Preventivo do SQLite**:
   - Copia `data/sqlite/health-tracker.db` para `data/backups/health-tracker-YYYYMMDD-HHMMSS.db` e mantém automaticamente os 5 backups mais recentes.
4. **Recriação dos Containers (`prod:down` + `prod:up`)**:
   - Executa `docker compose down`.
   - Executa `docker compose up -d --build` e exibe o banner com os endereços de acesso na rede local (`scripts/prod-banner.mjs`).

---

## 2. Procedimento para o Agente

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
   - Confirme na saída do comando que os containers `health-tracker` e `health_tracker_proxy` (Caddy) subiram sem erros e informe ao usuário os links exibidos no banner.

---

## 3. Procedimento de Rollback em Caso de Falha

Caso uma atualização apresente problema após o deploy:
1. No diretório `C:\Users\clara\dev\pessoal\prod\health-tracker`, pare os containers:
   ```bash
   docker compose down
   ```
2. Restaure o backup mais recente do SQLite em `data/backups/`:
   ```bash
   cp data/backups/health-tracker-<TIMESTAMP>.db data/sqlite/health-tracker.db
   ```
3. Volte para o commit anterior na `main` (`git checkout <commit_anterior>`) e suba novamente:
   ```bash
   docker compose up -d --build
   ```
