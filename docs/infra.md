# 🛠️ Guia de Infraestrutura, Acesso Remoto & Backup (Health Tracker)

Este documento descreve detalhadamente como configurar a rede privada de acesso remoto via **Tailscale & MagicDNS**, como realizar rotinas de **backup do SQLite**, e como **migrar a aplicação** para um servidor local dedicado 24/7.

---

## 🔒 1. Configuração de Rede Privada (Tailscale + MagicDNS)

O **Health Tracker** foi desenhado para manter os dados de saúde da sua família 100% privados e locais. Para acessar a aplicação pelo celular fora de casa (no 4G/5G ou Wi-Fi externo) sem expor nenhuma porta do seu roteador para a internet pública, utilizamos a rede mesh privada **Tailscale**.

### 📋 Passo a Passo de Configuração

#### Passo 1: Instalação no Servidor / Computador Hospedeiro
1. Crie uma conta gratuita em [tailscale.com](https://tailscale.com/).
2. Baixe e instale o cliente Tailscale na máquina hospedeira do Docker (Windows, Linux ou macOS).
3. Faça login e conecte o computador à sua rede privada (Tailnet).

#### Passo 2: Definir o Hostname da Máquina (ex: `sistema-zinho`)
1. No computador hospedeiro ou no painel do Tailscale, defina o nome do dispositivo como **`sistema-zinho`** (ou o nome de sua preferência).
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
   - 🔗 **`http://sistema-zinho`** (ou `http://sistema-zinho.tailscale.net` se configurado o sufixo DNS completo).
   - Como o Caddy está configurado na porta `80`, não é necessário digitar porta alguma no final da URL!

---

## 🔄 2. Atualização Automatizada de Produção (`prod:deploy`) e Backup do SQLite

O Health Tracker conta com deploy contínuo pós-merge através de GitHub Actions (`.github/workflows/deploy-prod.yml`) rodando via **Self-Hosted Runner** local. Para configurar o runner ou migrar para uma nova máquina, consulte o [Guia de Configuração do Runner](guides/deploy-prod-runner.md).

O Health Tracker utiliza o **SQLite** através do Drizzle ORM. Todos os dados de registros, perfis, medicamentos, finanças e histórico ficam salvos no arquivo local:

```
./data/sqlite/health-tracker.db
```

### ⚡ Deploy e Backup em 1 Comando (`pnpm prod:deploy`)
Caso deseje atualizar o ambiente manualmente sem aguardar o workflow ou rodar um teste local de deploy na pasta de produção (`C:\Users\clara\dev\pessoal\prod\health-tracker` / `/c/Users/clara/dev/pessoal/prod/health-tracker`):

```bash
pnpm prod:deploy
```
*(ou `bash scripts/deploy-prod.sh` no Git Bash, ou pedindo `/deploy-prod` no chat do agente)*

O comando executa automaticamente:
1. **Auto-Start do Docker Desktop (Windows) / Checagem de Daemon (Linux)**: Garante que o motor do Docker esteja ativo.
2. **Sincronização Git (`main`)**: Grava o commit anterior para rollback, valida que não há alterações pendentes e roda `git fetch origin main && git checkout main && git pull --ff-only origin main`.
3. **Backup Preventivo com Rotação**: Copia `data/sqlite/health-tracker.db` para `data/backups/health-tracker-YYYYMMDD-HHMMSS.db` e mantém os 5 backups mais recentes.
4. **Rebuild dos Containers**: Roda `docker compose down` seguido de `docker compose up -d --build`.
5. **Health Check & Rollback Automático**: Aguarda confirmação no endpoint `/api/health`. Se houver falha, reverte imediatamente para a versão anterior estável e restaura o SQLite do backup preventivo.

> **Dica:** Use `pnpm prod:deploy --dry-run` para simular os passos sem reiniciar os containers.

### 📦 Backup Manual Simples
Para fazer um backup extra para fora da máquina:
1. Copie todo o conteúdo da pasta `./data/sqlite` para uma pasta de backup segura (ex: Pendrive, HD externo, Google Drive ou Dropbox).
2. No Linux/macOS/Git Bash:
   ```bash
   cp -r ./data/sqlite ./backup-sqlite-$(date +%Y%m%d)
   ```
3. No Windows (PowerShell):
   ```powershell
   Copy-Item -Recurse -Path .\data\sqlite -Destination .\backup-sqlite-(Get-Date -Format "yyyyMMdd")
   ```

### ⏱️ Automação de Backup Diário (Exemplo via Cron no Linux)
Para criar backups diários automáticos mantendo os últimos 7 dias:
```bash
# Adicionar ao crontab (crontab -e) para rodar às 03:00 da manhã:
0 3 * * * tar -czf /caminho/para/backups/health_db_$(date +\%F).tar.gz /caminho/do/projeto/data/sqlite
```

---

## 🚀 3. Guia de Migração para um Novo Servidor 24/7

Caso decida mover o **Health Tracker** do seu computador pessoal para uma máquina dedicada ligada 24/7 (ex: Raspberry Pi 4/5, Mini PC ou servidor NAS doméstico):

### Passo 1: Preparar o Novo Servidor
1. Instale o **Docker** e o **Docker Compose** no novo servidor.
2. Instale e conecte o **Tailscale** na mesma conta.

### Passo 2: Transferir o Repositório e o Banco de Dados
1. Clone o repositório no novo servidor:
   ```bash
   git clone https://github.com/lennontsky/health-tracker.git
   cd health-tracker
   ```
2. Crie a pasta `./data/sqlite` na raiz do repositório no novo servidor.
3. Copie o arquivo `health.db` (do backup da máquina antiga) para dentro de `./data/sqlite/health.db` no novo servidor.

### Passo 3: Iniciar a Produção no Novo Servidor
1. Execute o comando de inicialização:
   ```bash
   pnpm prod:up
   ```
   *(ou `docker compose up -d --build` se o pnpm não estiver instalado no host)*.
2. O Caddy e o container da aplicação subirão no novo servidor mantendo todos os dados e histórico intactos!
3. Se você transferiu o nome `sistema-zinho` no Tailscale para a nova máquina, seus dispositivos móveis continuarão acessando a mesma URL sem precisar reconfigurar nada!
