# 🤖 Guia de Configuração do GitHub Actions Self-Hosted Runner (Deploy Automático de Produção)

Este guia orienta como configurar o **GitHub Actions Self-Hosted Runner** para que qualquer merge na branch `main` atualize automaticamente o ambiente de produção local do **Health Tracker**, além de explicar como migrar o deploy para uma nova máquina dedicada (homelab/servidor Linux) sem alterar workflows.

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
   - Faz backup rotativo preventivo do banco SQLite (`data/backups/`).
   - Atualiza o código na branch `main` (`git pull --ff-only`).
   - Reinicia os containers via Docker Compose (`up -d --build`).
   - Realiza verificação de integridade (**health check** no `/api/health`).
   - Em caso de falha no build ou no health check, **executa rollback automático** restaurando o banco e o commit anterior.

---

## 💻 1. Configurando o Runner na Máquina Atual (Windows)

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

#### Opção A (Recomendada no Windows Desktop): Executar via terminal
No Windows Desktop, o Docker Desktop roda dentro da sessão do usuário logado. A forma mais estável e recomendada para garantir que o runner tenha acesso total ao daemon do Docker Desktop é rodar:

```powershell
.\run.cmd
```
*(Você verá `Connected to GitHub` e `Listening for Jobs`. O runner estará pronto e ouvindo o GitHub).*

> **💡 Dica de Automação:** Se quiser que o `run.cmd` abra automaticamente ao iniciar o Windows:
> 1. Pressione `Win + R`, digite `shell:startup` e dê Enter.
> 2. Crie um atalho apontando para `C:\Users\clara\actions-runner\run.cmd`.

#### Opção B: Instalar como Serviço do Windows (`--runasservice`)
Se preferir que o runner execute como serviço do sistema operacional:
```powershell
.\config.cmd --url https://github.com/lennontsky/health-tracker --token <TOKEN> --labels self-hosted,health-tracker-prod --name "ht-local-windows" --replace --runasservice
```

---

## 🔧 2. Resolução de Problemas Comuns (Troubleshooting)

### Erro: `.\svc.cmd : O termo não é reconhecido`
- **Causa:** O script `svc.cmd` não existe no Windows (o script `svc.sh` é exclusivo do Linux/macOS). No Windows, o serviço é configurado passando o parâmetro `--runasservice` no próprio `.\config.cmd`, ou executando `.\run.cmd` diretamente.

### Erro: `Invoke-WebRequest não é reconhecido`
- **Causa:** Você executou o comando no **CMD** em vez do **PowerShell**.
- **Solução:** Digite `powershell` no terminal antes de colar o comando, ou use `curl -L -o actions-runner.zip <URL>` e `tar -xf actions-runner.zip`.

### Erro: `Http response code: 404 (Not Found)` ou token inválido
- **Causa:** O token temporário do GitHub Actions expira em 60 minutos.
- **Solução:** Acesse novamente **Settings > Actions > Runners > New self-hosted runner** e copie o token fresco gerado no comando `config.cmd`.

### Erro: `A runner with the name ... already exists`
- **Causa:** O runner já foi configurado antes com esse nome.
- **Solução:** Adicione a flag `--replace` ao rodar o comando:
  ```powershell
  .\config.cmd --url https://github.com/lennontsky/health-tracker --token <NOVO_TOKEN> --labels self-hosted,health-tracker-prod --name "ht-local-windows" --replace
  ```

---

## 🐧 3. Migrando para um Novo Servidor Local (Linux / Mini PC / Homelab)

Quando você for subir a produção em outra máquina dedicada (ex: Raspberry Pi, Mini PC Debian/Ubuntu ou NAS):

### Vantagem da Arquitetura
O workflow do GitHub Actions referencia apenas a etiqueta:
```yaml
runs-on: [self-hosted, health-tracker-prod]
```
Você não precisará mexer em nenhum arquivo do repositório para trocar de servidor!

### Passo a Passo da Migração:

1. **No Novo Servidor Linux**:
   - Instale Docker, Docker Compose, Git e Node.js 22+:
     ```bash
     sudo apt update && sudo apt install -y docker.io docker-compose-v2 git nodejs
     sudo usermod -aG docker $USER
     ```
   - Clone o repositório no diretório de produção desejado (ex: `/opt/health-tracker` ou `~/prod/health-tracker`):
     ```bash
     mkdir -p ~/prod
     git clone https://github.com/lennontsky/health-tracker.git ~/prod/health-tracker
     ```
   - Restaure o banco SQLite atual (`health-tracker.db`) na pasta `data/sqlite/` do novo servidor.

2. **Instalar o Runner no Novo Servidor**:
   - Vá em **Settings** > **Actions** > **Runners** > **New self-hosted runner** e selecione **Linux**.
   - Baixe e extraia o runner (ex: em `~/actions-runner`).
   - Configure associando a mesma etiqueta:
     ```bash
     ./config.sh --url https://github.com/lennontsky/health-tracker --token <NOVO_TOKEN> --labels self-hosted,health-tracker-prod --name "ht-prod-linux-server"
     ```
   - Se o caminho da produção no novo servidor for diferente do padrão Windows, defina a variável de ambiente `HT_PROD_DIR`:
     - Adicione `HT_PROD_DIR="/home/usuario/prod/health-tracker"` no arquivo `.env` do runner ou nas variáveis de ambiente do repositório no GitHub (**Settings > Secrets and variables > Actions > Variables > HT_PROD_DIR**).
   - No Linux, o serviço nativo usa o script `svc.sh`:
     ```bash
     sudo ./svc.sh install
     sudo ./svc.sh start
     ```

3. **Desativar o Runner Antigo**:
   - Na máquina antiga (Windows):
     ```powershell
     .\config.cmd remove --token <TOKEN_DE_REMOCAO>
     ```
   - No GitHub (**Settings > Actions > Runners**), confirme que o runner antigo aparece como `Offline` ou remova-o.

4. **Pronto!**
   - O próximo merge na branch `main` será recebido e executado diretamente pelo novo servidor Linux!

---

## 🛡️ 4. Mecanismo de Rollback e Segurança

O script `scripts/deploy-prod.mjs` executa uma rotina preventiva e segura:
1. **Gravação do Commit Anterior**: Antes de rodar `git pull`, o SHA do commit em execução é salvo.
2. **Backup Preventivo do SQLite**: É feita uma cópia com timestamp em `data/backups/`.
3. **Detecção de Falha**:
   - Se o `docker compose up -d --build` falhar por erro de build, ou
   - Se o health check HTTP no endpoint `/api/health` não responder `200 OK` em até 45 segundos:
4. **Rollback Automático**:
   - Derruba os containers com erro (`docker compose down`).
   - Restaura o banco de dados `health-tracker.db` a partir do backup preventivo.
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
