# 🤖 Guia de Configuração do GitHub Actions Self-Hosted Runner (Deploy Automático de Produção)

Este guia orienta como configurar o **GitHub Actions Self-Hosted Runner** para que qualquer merge na branch `main` atualize automaticamente o ambiente de produção local do **Health Tracker**, além de explicar como migrar o deploy para uma nova máquina dedicada (servidor doméstico Windows ou Linux) sem alterar workflows.

> [!TIP]
> Para o roteiro completo de preparação do servidor doméstico (Auto-Logon, BIOS, energia, backup 3-2-1 e Tailscale), consulte também o [**Guia Mestre: Migração e Operação do Servidor Doméstico 24/7**](home-server-migration.md).

---

## 📌 Como Funciona o Fluxo de Deploy Pós-Merge

```mermaid
flowchart LR
    A["Pull Request Merged na main"] --> B["Workflow CI (Testes & Build)"]
    B -->|"Sucesso"| C["Workflow Deploy Local Prod"]
    C -->|"runs-on: health-tracker-prod"| D["Self-Hosted Runner (Máquina Local / Servidor)"]
    D --> E["scripts/deploy-prod.mjs"]
    E --> F["Rollback automático se falhar"]
    E --> G["Produção Atualizada & Healthy"]
```

1. Quando um PR é aprovado e mergeado na `main`, o workflow `ci.yml` roda os testes, validação de arquitetura e build.
2. Com o CI verde (`success`), o workflow `deploy-prod.yml` é disparado automaticamente.
3. O GitHub despacha o job para o runner que tiver a etiqueta `health-tracker-prod`.
4. O runner executa `node scripts/deploy-prod.mjs`, que:
   - Faz backup rotativo preventivo do banco PostgreSQL (`.dump`) e da pasta de fotos (`uploads.tar.gz`) em `data/backups/` (e espelha em `HT_BACKUP_MIRROR_DIR` se configurado).
   - Atualiza o código na branch `main` (`git pull --ff-only`) de forma 100% não-interativa (`GIT_TERMINAL_PROMPT=0` e `GCM_INTERACTIVE=never`).
   - Reinicia os containers via Docker Compose (`up -d --build`).
   - Realiza verificação de integridade (**health check** no `/api/health`).
   - Em caso de falha no build ou no health check, **executa rollback automático** restaurando o banco e o commit anterior.

---

## 💻 1. Configurando o Runner no Windows (PC Local ou Servidor Doméstico)

### Passo 0: Vacinas de Permissão no Windows (Obrigatório antes de instalar!)
Abra o **PowerShell como Administrador** e execute os 3 comandos abaixo para evitar bloqueios de scripts, erros de `dubious ownership` do Git ou travamentos do Git Credential Manager rodando em segundo plano:

```powershell
# 1. Permite a execução de scripts PowerShell locais
Set-ExecutionPolicy -ExecutionPolicy RemoteSigned -Scope LocalMachine -Force

# 2. Autoriza a conta de serviço do Runner a operar repositórios Git em qualquer pasta
git config --system --add safe.directory "*"

# 3. Se a pasta de produção for diferente do padrão, defina HT_PROD_DIR no nível do Sistema
# [System.Environment]::SetEnvironmentVariable('HT_PROD_DIR', 'C:\health-tracker\prod', 'Machine')
```

### Passo 1: Obter o Token de Registro do GitHub
1. No repositório GitHub (`lennontsky/health-tracker`), acesse:
   **Settings** > **Actions** > **Runners** > **New self-hosted runner**.
2. Selecione o sistema operacional **Windows** e a arquitetura **x64**.
3. Copie o token de registro gerado pelo GitHub na linha do `./config.cmd`. *(Atenção: o token gerado expira em 1 hora; gere um novo na página se demorar para rodar).*

### Passo 2: Instalar o Runner
Abra um terminal PowerShell fora do repositório (ex: em `C:\actions-runner` ou `C:\Users\clara\actions-runner`):

```powershell
# 1. Crie a pasta do runner
mkdir C:\actions-runner
cd C:\actions-runner

# 2. Baixe o pacote do runner
Invoke-WebRequest -Uri https://github.com/actions/runner/releases/download/v2.337.0/actions-runner-win-x64-2.337.0.zip -OutFile actions-runner-win-x64-2.337.0.zip

# 3. Desbloqueie o arquivo contra restrições do Windows Defender / SmartScreen
Unblock-File actions-runner-win-x64-2.337.0.zip

# 4. Extraia o conteúdo
Expand-Archive -Path actions-runner-win-x64-2.337.0.zip -DestinationPath .
```

### Passo 3: Registrar com a Label `health-tracker-prod`
Execute o script de configuração adicionando a tag personalizada:

```powershell
.\config.cmd --url https://github.com/lennontsky/health-tracker --token <SEU_TOKEN_DO_GITHUB> --labels self-hosted,health-tracker-prod --name "ht-local-windows" --replace
```
*(Pressione ENTER para aceitar o grupo de runners padrão e o work folder `_work`).*

### Passo 4: Executar o Runner

#### Opção A: Instalar como Serviço do Windows (`--runasservice`)
Para que o runner inicie sozinho em background com o Windows (recomendado usar a conta `LocalSystem` / `NT AUTHORITY\SYSTEM` durante o prompt de conta de serviço para evitar erro de permissão de logon):
```powershell
.\config.cmd --url https://github.com/lennontsky/health-tracker --token <TOKEN> --labels self-hosted,health-tracker-prod --name "ht-local-windows" --replace --runasservice
```

#### Opção B: Executar via terminal interativo (`.\run.cmd`)
Se preferir rodar na sessão interativa do usuário logado:
```powershell
.\run.cmd
```
*(Você verá `Connected to GitHub` e `Listening for Jobs`. O runner estará pronto e ouvindo o GitHub).*

---

## 🔧 2. Resolução de Problemas Comuns (Troubleshooting Real)

### Erro: `Cannot configure the runner because it is already configured`
- **Causa:** A pasta `C:\actions-runner` já possui uma configuração anterior registrada.
- **Solução:** Remova a configuração antiga antes de reconfigurar:
  ```powershell
  .\config.cmd remove --token <TOKEN>
  ```
  *(Se o serviço antigo estiver travado no Windows, rode `Stop-Service "actions.runner.*" -Force` e `sc.exe delete "actions.runner.lennontsky-health-tracker.NOME"` no PowerShell como Administrador e apague os arquivos ocultos `.runner` e `.service`).*

### Erro: `Cannot start service 'actions.runner...' on computer '.'` ao usar `SERVIÇO DE REDE`
- **Causa:** Em instalações do Windows em Português (`AUTORIDADE NT\SERVIÇO DE REDE`), o instalador do Runner às vezes falha ao conceder permissão de inicialização de serviço para a conta de Serviço de Rede.
- **Solução:** Abra `services.msc`, clique com o botão direito no serviço **GitHub Actions Runner**, vá em **Propriedades > Logon**, selecione **Conta do sistema local (`LocalSystem`)**, clique em **Aplicar** e depois em **Iniciar**.

### Erro: `Terminate orphan process: pid (...) (git-credential-manager)` / Deploy travado no `git fetch`
- **Causa:** Quando o runner roda como serviço em background (`LocalSystem`), o Git Credential Manager pode tentar abrir uma janela invisível de autenticação e congelar o processo até sofrer timeout.
- **Solução:** O script `scripts/deploy-prod.mjs` já injeta automaticamente `GIT_TERMINAL_PROMPT=0` e `GCM_INTERACTIVE=never` em todos os comandos Git para impedir prompts interativos. Caso o repositório em `HT_PROD_DIR` peça autenticação, configure um Personal Access Token (PAT) na URL do remote ou configure as credenciais globais do sistema.

### Erro: `PSSecurityException: UnauthorizedAccess` no PowerShell
- **Causa:** Política de execução restritiva do Windows PowerShell.
- **Solução:** O workflow `.github/workflows/deploy-prod.yml` já utiliza `-ExecutionPolicy Bypass`, mas recomenda-se rodar `Set-ExecutionPolicy RemoteSigned -Scope LocalMachine` no servidor.

---

## 🐧 3. Migrando para um Novo Servidor Local (Windows ou Linux)

Quando você for subir a produção em outra máquina dedicada:

### Vantagem da Arquitetura
O workflow do GitHub Actions referencia apenas a etiqueta:
```yaml
runs-on: [self-hosted, health-tracker-prod]
```
Você não precisará mexer em nenhum arquivo de workflow para trocar de servidor!

### Passo a Passo Resumido da Migração:

1. **No Computador Antigo**:
   - Gere o backup completo: `pnpm prod:backup`.
   - Copie os arquivos `.dump` e `.uploads.tar.gz` gerados em `data/backups/` para o novo servidor.
2. **No Novo Servidor (Windows ou Linux)**:
   - Clone o repositório na pasta de produção (ex: `C:\health-tracker\prod` ou `~/prod/health-tracker`).
   - Configure o arquivo `.env` e cole os arquivos de backup em `data/backups/`.
   - Restaure banco + fotos + marcador de cutover com 1 comando:
     ```bash
     pnpm prod:restore
     pnpm prod:up
     ```
3. **Registrar o Novo Runner e Desativar o Antigo**:
   - Registre o runner no novo servidor com `--labels self-hosted,health-tracker-prod`.
   - Pare/remova o serviço do runner na máquina antiga.

---

## 🛡️ 4. Mecanismo de Rollback e Segurança

O script `scripts/deploy-prod.mjs` executa uma rotina preventiva e segura:
1. **Gravação do Commit Anterior**: Antes de rodar `git pull`, o SHA do commit em execução é salvo.
2. **Backup Preventivo do PostgreSQL e Uploads**: É gerado um `.dump` binário e um arquivo `.uploads.tar.gz` com timestamp em `data/backups/`.
3. **Detecção de Falha**:
   - Se o `docker compose up -d --build` falhar por erro de build, ou
   - Se o health check HTTP no endpoint `/api/health` não responder `200 OK` em até 45 segundos:
4. **Rollback Automático**:
   - Derruba os containers com erro (`docker compose down`).
   - Restaura o banco de dados PostgreSQL via `pg_restore --clean --if-exists` a partir do backup preventivo.
   - Retorna o repositório para o commit anterior estável (`git checkout <commit_anterior>`).
   - Reativa os containers com a versão estável (`docker compose up -d`).
   - Emite logs com a causa do erro e sinaliza falha no GitHub Actions.

---

## 🧪 5. Disparo Manual / Simulação

Você pode disparar o deploy a qualquer momento pela interface web do GitHub:
1. Acesse a aba **Actions** no repositório.
2. Selecione o workflow **Deploy Local Prod**.
3. Clique em **Run workflow**.
4. (Opcional) Marque a opção `Executar em modo simulação (--dry-run)` para validar os passos sem reiniciar os containers.
