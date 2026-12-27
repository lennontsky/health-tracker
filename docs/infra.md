# 🛠️ Guia de Infraestrutura, Acesso Remoto & Backup (Health Tracker)

Este documento descreve detalhadamente como configurar a rede privada de acesso remoto via **Tailscale & MagicDNS**, como realizar rotinas de **backup do PostgreSQL + Uploads**, e como **migrar a aplicação** para um servidor local dedicado 24/7.

> [!TIP]
> **Migrando para um Servidor Doméstico 24/7?** Consulte o passo a passo completo e didático no [**Guia Mestre: Migração e Operação do Servidor Doméstico 24/7**](guides/home-server-migration.md).

---

## 🔒 1. Configuração de Rede Privada (Tailscale + MagicDNS)

O **Health Tracker** foi desenhado para manter os dados de saúde da sua família 100% privados e locais. Para acessar a aplicação pelo celular fora de casa (no 4G/5G ou Wi-Fi externo) sem expor nenhuma porta do seu roteador para a internet pública, utilizamos a rede mesh privada **Tailscale**.

### 📋 Passo a Passo de Configuração

#### Passo 1: Instalação no Servidor / Computador Hospedeiro
1. Crie uma conta gratuita em [tailscale.com](https://tailscale.com/).
2. Baixe e instale o cliente Tailscale na máquina hospedeira do Docker (Windows, Linux ou macOS).
3. Faça login e conecte o computador à sua rede privada (Tailnet).

#### Passo 2: Definir o Hostname da Máquina (ex: `home-server`)
1. No computador hospedeiro ou no painel do Tailscale, defina o nome do dispositivo como **`home-server`** (ou o nome de sua preferência).
2. **Como alterar o Hostname no futuro:**
   - **No Painel Web (Tailscale Admin Console):** Vá na aba *Machines*, clique nos três pontos `...` ao lado da sua máquina, selecione *Edit machine name* e altere para o novo nome desejado.
   - **No Windows:** O Tailscale utiliza o nome do computador por padrão. Você pode renomear a máquina nas configurações do Windows (*Configurações > Sistema > Sobre > Renomear este computador*) ou ajustar a preferência no aplicativo do Tailscale.
   - **No Linux:** Execute `sudo tailscale up --hostname=novo-nome`.

#### Passo 3: Ativar o MagicDNS
1. Abra o [Tailscale Admin Console](https://login.tailscale.com/admin/dns).
2. Vá até a seção **DNS** e certifique-se de que a opção **MagicDNS** está **habilitada (Enabled)**.

#### Passo 4: Instalação e Acesso no Smartphone (Android / iOS)
1. Instale o aplicativo **Tailscale** na Play Store ou App Store no seu celular.
2. Faça login com a **mesma conta** utilizada no servidor.
3. Ligue a chave do Tailscale no celular.
4. Desconecte o celular do Wi-Fi (conecte ao 4G/5G) e abra o navegador no endereço:
   - 🔗 **`http://home-server:4242`** (ou `http://home-server.tailscale.net:4242` se configurado o sufixo DNS completo).
   - Como o Caddy está configurado na porta `4242` (configurável via `PROD_PORT`), você também pode usar `PROD_PORT=80` caso deseje omitir a porta da URL!

---

## 🔄 2. Atualização Automatizada de Produção (`prod:deploy`), Cutover e Backup Completo

O Health Tracker conta com deploy contínuo pós-merge usando o padrão **Zero-RCE Desacoplado**: o workflow público (`.github/workflows/deploy-prod.yml`) roda em `ubuntu-latest` e envia um `repository_dispatch` para um **repositório privado de operações** (`health-tracker-ops`), onde o **Self-Hosted Runner** local permanece isolado com segurança. Para configurar o runner ou migrar para uma nova máquina, consulte o [Guia de Configuração do Runner](guides/deploy-prod-runner.md).

A partir da versão com suporte a múltiplos usuários concorrentes (ADR-003), o Health Tracker utiliza **PostgreSQL 17** em contêiner Docker dedicado (`postgres:17-alpine`), com dados persistidos no volume Docker `pgdata` e mídias físicas salvas em `data/sqlite/uploads/`. O banco legado SQLite (`data/sqlite/health-tracker.db`) é automaticamente migrado para o PostgreSQL na primeira execução e preservado intacto como arquivo histórico junto ao marcador `data/sqlite/.migrated-to-postgres`.

### ⚡ Deploy e Backup em 1 Comando (`pnpm prod:deploy`)
Caso deseje atualizar o ambiente manualmente sem aguardar o workflow ou rodar um teste local de deploy na pasta de produção (`C:\health-tracker\prod` no Windows, `/opt/health-tracker` no Linux, ou definida em `HT_PROD_DIR`):

```bash
pnpm prod:deploy
```
*(ou `bash scripts/deploy-prod.sh` no Git Bash, ou pedindo `/deploy-prod` no chat do agente)*

O comando executa automaticamente:
1. **Auto-Start do Docker Desktop (Windows) / Checagem de Daemon (Linux)**: Garante que o motor do Docker esteja ativo.
2. **Sincronização Git Não-Interativa (`main`)**: Grava o commit anterior para rollback, valida que não há alterações pendentes e roda `git fetch origin main && git checkout main && git pull --ff-only origin main` com `GIT_TERMINAL_PROMPT=0` e `GCM_INTERACTIVE=never`.
3. **Backup Preventivo Completo com Rotação e Espelhamento Externo**:
   - Se o PostgreSQL estiver ativo: gera um dump binário consistente via `pg_dump -Fc` salvo em `data/backups/health-tracker-YYYYMMDD-HHMMSS.dump` e compacta todas as fotos de upload em `data/backups/health-tracker-uploads-YYYYMMDD-HHMMSS.tar.gz` (mantém os 10 mais recentes).
   - Se `HT_BACKUP_MIRROR_DIR` estiver configurado no `.env`, espelha o par de arquivos automaticamente para um pendrive ou pasta de rede (Regra 3-2-1).
4. **Cutover Automático Transparente**: Se detectar a existência de banco SQLite e ausência de `.migrated-to-postgres`, sobe o PostgreSQL, aguarda health check, executa o motor de ETL com validação cruzada de integridade e checksum SHA-256, e registra o marcador.
5. **Rebuild dos Containers**: Roda `docker compose down` seguido de `docker compose up -d --build`.
6. **Health Check & Rollback Automático**: Aguarda confirmação no endpoint `/api/health`. Se houver falha, reverte imediatamente para o commit anterior e restaura o banco de dados a partir do backup preventivo (`pg_restore --clean` ou restauração do SQLite).

> **Dica:** Use `pnpm prod:deploy --dry-run` para simular os passos sem reiniciar os containers.

### 📦 Backup e Restauração Completa (`prod:backup` & `prod:restore`)
Para gerar um pacote imediato de backup completo (PostgreSQL `.dump` + pacote de fotos `uploads.tar.gz` + espelhamento externo opcional):
```bash
pnpm prod:backup
```

Para restaurar o backup mais recente (ou um arquivo `.dump` específico) junto com todas as fotos de upload e marcador `.migrated-to-postgres`:
```bash
pnpm prod:restore
```

---

## 🚀 3. Guia de Migração para um Novo Servidor 24/7

Para o passo a passo completo (incluindo blindagem de energia/Auto-Logon no Windows 10/11, transferência do MagicDNS `home-server`, configuração do Runner e plano futuro para Linux Server), consulte o [**Guia Mestre: Migração e Operação do Servidor Doméstico 24/7**](guides/home-server-migration.md).

Resumo rápido em 3 passos:
1. **No PC antigo:** Rode `pnpm prod:backup` e copie os arquivos `.dump` e `.uploads.tar.gz` gerados em `data/backups/`.
2. **No Novo Servidor:** Clone o repositório, configure o `.env`, cole os arquivos em `data/backups/` e execute `pnpm prod:restore` seguido de `pnpm prod:up`.
3. **No Tailscale:** Transfira o nome `home-server` para a nova máquina para que os celulares continuem acessando a mesma URL sem reconfigurar nada!

---

## 🧪 4. Ambiente de Homologação Local (Staging) Pré-Merge

O **Health Tracker** oferece um stack Docker dedicado de homologação (`docker-compose.staging.yml`) que replica exatamente o ambiente de produção (Caddy reverse proxy, build de produção da imagem Docker e PostgreSQL 17), permitindo testar branches no computador e no celular pelo Wi-Fi **antes de mergear na branch `main`**.

O ambiente de homologação roda de forma **100% isolada e paralela à produção**:
- **Porta HTTP:** `8080` (configurável via `STAGING_PORT`), sem colidir com a porta `80` da produção.
- **Banco de Dados:** PostgreSQL isolado com volume próprio `pgdata_staging` e banco `health_tracker_staging` (porta host opcional `5433`).
- **Arquivos/Uploads:** Diretório isolado `./data/staging/uploads`.

### ⚡ Comandos Rápidos de Homologação

1. **Subir Homologação (com build da branch atual):**
   ```bash
   pnpm staging:up
   ```
   *Compila a imagem Docker da branch de trabalho, aplica migrações pendentes automaticamente e exibe o banner com os links de acesso.*

2. **Acessar a Homologação:**
   - 💻 **No Desktop:** `http://localhost:8080/`
   - 📱 **No Celular (Mesmo Wi-Fi):** `http://<seu-ip-local>:8080/`
   - 💓 **Health Check:** `http://localhost:8080/api/health`

3. **Espelhar Dados Reais de Produção (Opcional):**
   ```bash
   pnpm staging:sync-data
   ```
   *Gera um dump do banco de produção (ou lê o último backup) e restaura na base de homologação, permitindo validar telas e migrações com dados reais de forma totalmente segura.*

4. **Ver Logs e Encerrar:**
   ```bash
   pnpm staging:logs   # Acompanhar logs dos containers de homologação
   pnpm staging:down   # Parar e desmontar os containers de homologação
   ```
