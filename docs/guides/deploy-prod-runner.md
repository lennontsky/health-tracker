# 🤖 Guia de Deploy Seguro Zero-RCE (Repositório Privado de Ops + Self-Hosted Runner)

Este guia orienta como manter o **deploy automático pós-merge** no servidor doméstico **sem expor um self-hosted runner em um repositório público**.

> [!IMPORTANT]
> **Por que não registrar o self-hosted runner no repositório público?**
> Em repositórios públicos, qualquer usuário pode abrir Pull Requests ou editar workflows via fork. Se um runner self-hosted estiver acoplado ao repositório público, um PR malicioso (ou um erro de revisão) pode resultar em **Remote Code Execution (RCE)** direto no seu servidor doméstico.

> [!TIP]
> Para o roteiro completo de preparação do servidor doméstico (Auto-Logon, BIOS, energia, backup 3-2-1 e Tailscale), consulte também o [**Guia Mestre: Migração e Operação do Servidor Doméstico 24/7**](home-server-migration.md).

---

## 📌 Arquitetura Desacoplada Zero-RCE

```mermaid
flowchart LR
    subgraph PublicRepo["🌐 lennontsky/health-tracker (PÚBLICO)"]
        PR["Pull Request"] --> CI["ci.yml (ubuntu-latest)"]
        Main["main protegida (Ruleset)"] --> CI
        CI -->|"push em main + success"| Disp["deploy-prod.yml (ubuntu-latest, env: production)"]
    end

    subgraph PrivateOps["🔒 lennontsky/health-tracker-ops (PRIVADO)"]
        OpsWF["deploy-health-tracker.yml (repository_dispatch)"]
        Runner["Self-Hosted Runner [health-tracker-prod]"]
        OpsWF --> Runner
    end

    subgraph HomeServer["🏠 Servidor Doméstico (Tailscale)"]
        Script["scripts/deploy-prod.mjs"]
        Rollback["Rollback automático se falhar"]
        App["Caddy (:4242) + API/PWA (USER node) + PostgreSQL 17"]
        Runner --> Script --> App
        Script -.-> Rollback
    end

    Disp -->|"POST /dispatches (OPS_DISPATCH_TOKEN)"| OpsWF
```

1. **CI público 100% em `ubuntu-latest`:** `ci.yml`, `cleanup-branch.yml` e `release-changelog.yml` rodam apenas nos runners efêmeros do GitHub (gratuitos e ilimitados em repos públicos).
2. **Gatilho blindado no `deploy-prod.yml`:** só dispara quando o workflow `CI` termina com `success` em um evento **`push`** na branch **`main`** do **próprio repositório** (`head_repository.full_name == github.repository`), ou via `workflow_dispatch` manual.
3. **Environment `production`:** o segredo `OPS_DISPATCH_TOKEN` fica protegido pelo GitHub Environment `production` (restrito à branch `main`). Forks públicos nunca enxergam esse segredo.
4. **Execução isolada no repo privado (`health-tracker-ops`):** o runner `health-tracker-prod` fica vinculado **exclusivamente** ao repositório privado `lennontsky/health-tracker-ops`, que recebe o evento `repository_dispatch` (`deploy-prod`) e executa `scripts/deploy-prod.mjs` no servidor doméstico.

---

## 🔒 1. Configurar o Repositório Privado `health-tracker-ops`

1. Crie um repositório **PRIVADO** no GitHub chamado `health-tracker-ops`.
2. Crie o arquivo `.github/workflows/deploy-health-tracker.yml` nesse repositório privado:

```yaml
name: Deploy Health Tracker (Private Ops)

on:
  repository_dispatch:
    types: [deploy-prod]
  workflow_dispatch:
    inputs:
      dry_run:
        description: "Run deploy in simulation mode (--dry-run)"
        type: boolean
        required: false
        default: false

permissions:
  contents: read

jobs:
  deploy:
    name: Deploy to Home Server
    runs-on: [self-hosted, health-tracker-prod]

    steps:
      - name: Checkout health-tracker source
        uses: actions/checkout@v4
        with:
          repository: lennontsky/health-tracker
          ref: main

      - name: Setup Node.js
        uses: actions/setup-node@v4
        with:
          node-version: 22

      - name: Execute Production Deploy
        env:
          HT_PROD_DIR: ${{ vars.HT_PROD_DIR || '/opt/health-tracker' }}
          IS_DRY_RUN: ${{ github.event.client_payload.dry_run || github.event.inputs.dry_run || 'false' }}
        run: node scripts/deploy-prod.mjs

      - name: Add Job Summary
        if: always()
        env:
          JOB_STATUS: ${{ job.status }}
          IS_DRY_RUN: ${{ github.event.client_payload.dry_run || github.event.inputs.dry_run || 'false' }}
          EVENT_NAME: ${{ github.event_name }}
        run: node scripts/write-deploy-summary.mjs
```

3. Crie um **Fine-Grained Personal Access Token** (`OPS_DISPATCH_TOKEN`) com:
   - **Repository access:** *Only select repositories* → `health-tracker-ops`
   - **Permissions:** `Contents: Read and write`
4. No repositório **`health-tracker`**, adicione o secret `OPS_DISPATCH_TOKEN` dentro de **Settings → Environments → `production`** (restringindo *Deployment branches* para `main`).

---

## 💻 2. Registrar o Self-Hosted Runner no Repositório Privado

> [!CAUTION]
> **Pré-requisito Linux para container non-root (`USER node`):**
> A imagem de produção roda como usuário `node` (UID/GID `1000`). Antes do primeiro deploy com `USER node`, garanta no servidor Linux que a pasta de uploads pertence ao UID `1000`:
> ```bash
> sudo chown -R 1000:1000 /opt/health-tracker/data/sqlite
> ```
> *(Substitua `/opt/health-tracker` pelo valor do seu `HT_PROD_DIR`, se diferente.)*

### Linux (Recomendado)
1. Em **`health-tracker-ops`** → **Settings → Actions → Runners → New self-hosted runner**, copie o token.
2. No servidor doméstico:
   ```bash
   ./config.sh --url https://github.com/lennontsky/health-tracker-ops --token <TOKEN> --labels self-hosted,health-tracker-prod --name "ht-home-server" --replace
   sudo ./svc.sh install
   sudo ./svc.sh start
   ```

### Windows (Alternativo)
```powershell
Set-ExecutionPolicy -ExecutionPolicy RemoteSigned -Scope LocalMachine -Force
git config --system --add safe.directory "*"
# Ex: em C:\actions-runner
.\config.cmd --url https://github.com/lennontsky/health-tracker-ops --token <TOKEN> --labels self-hosted,health-tracker-prod --name "ht-home-server" --replace --runasservice
```

---

## 🛡️ 3. Mecanismo de Rollback e Fail-Fast

O `scripts/deploy-prod.mjs` e o `docker-compose.yml` aplicam proteções de produção:
1. **Fail-fast de credenciais:** o `docker-compose.yml` exige `POSTGRES_PASSWORD` explícito no `.env` (sem fallback fraco como `health123`).
2. **Container non-root + Healthcheck:** o container da API roda como `USER node` com `HEALTHCHECK` nativo consultando `http://127.0.0.1:4242/api/health`.
3. **Backup preventivo:** antes do rebuild, gera `.dump` do PostgreSQL 17 e pacote `uploads.tar.gz` em `data/backups/` (espelhando em `HT_BACKUP_MIRROR_DIR` se configurado).
4. **Rollback automático:** se o build ou o health check falharem, derruba os containers, restaura o banco via `pg_restore --clean --if-exists`, reverte o commit (`git checkout <previous_commit>`) e sobe novamente a versão estável.

---

## 🔧 4. Troubleshooting Comum

- **Erro `EACCES` em uploads no container Linux:** execute `sudo chown -R 1000:1000 <HT_PROD_DIR>/data/sqlite`.
- **Erro `POSTGRES_PASSWORD is required`:** adicione `POSTGRES_PASSWORD=<senha_forte>` ao arquivo `<HT_PROD_DIR>/.env`. *(Se trocar a senha de um banco existente, rode `ALTER USER health WITH PASSWORD '...';` no Postgres antes de atualizar o `.env`.)*
- **Push bloqueado pelo Ruleset no `release-changelog.yml`:** configure um Fine-Grained PAT de Admin (`Contents: Read and write` apenas no `health-tracker`) como secret `RELEASE_PAT`.
- **Dispatch ignorado (`OPS_DISPATCH_TOKEN is not configured`):** comportamento esperado em forks públicos; no repositório oficial, verifique se o secret está configurado no Environment `production`.
