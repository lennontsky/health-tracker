# 🏠 Guia Mestre: Migração e Operação do Servidor Doméstico 24/7 (Health Tracker)

Este guia foi escrito de forma **didática e passo a passo** para apoiar a migração da infraestrutura do **Health Tracker** do seu computador pessoal de desenvolvimento para um **Servidor Doméstico Dedicado 24/7**, garantindo **zero perda de dados**, **privacidade 100% familiar (sem nuvem de Big Tech)** e **alta disponibilidade**.

---

## ✅ Checklist Rápida de Acompanhamento (O Que Já Foi vs. O Que Falta)

### 🛠️ Fase 1 — Preparação no Repositório & Ferramentas (Concluída no Código!)
- [x] **Mapeamento da Épica e Sub-tarefas (`#259`):** 1 Épica + 7 issues criadas e organizadas no GitHub Projects.
- [x] **Auto-restart dos containers (`#255`):** Todos os serviços (`caddy`, `health-tracker` e `postgres`) configurados com `restart: unless-stopped` no `docker-compose.yml` e `docker-compose.staging.yml`.
- [x] **Deploy Git 100% não-interativo (`#255`):** Injeção de `GIT_TERMINAL_PROMPT=0` e `GCM_INTERACTIVE=never` no `scripts/deploy-prod.mjs` para nunca travar em background.
- [x] **Scripts unificados de Backup e Restore 3-2-1 (`#256`):** Criados `pnpm prod:backup` e `pnpm prod:restore` empacotando PostgreSQL (`.dump`) + pasta física de fotos (`uploads.tar.gz`) + espelhamento externo (`HT_BACKUP_MIRROR_DIR`).
- [x] **Sincronização completa de Homologação (`#257`):** `pnpm staging:sync-data` atualizado para copiar também todas as fotos da produção para `./data/staging/uploads`.
- [x] **Etiqueta `STAGING • vX.Y.Z` + Modal de Changelog In-App (`#253` & `#261`):** Diferenciação visual por cores (`DEVELOPMENT` âmbar, `STAGING` roxo, `PRODUCTION` verde), gerador automático de `CHANGELOG.md`/SemVer e modal interativo ao clicar na etiqueta.
- [x] **Teste real do `pnpm prod:backup` na máquina atual (`TRANSFORMER`):** Pacote `.dump` + `.uploads.tar.gz` validado em `data/backups/`.
- [ ] **Mergear o PR [#263](https://github.com/lennontsky/health-tracker/pull/263) na `main`** após validar a etiqueta roxa `STAGING • v1.0.0` em `http://localhost:8080/`.

### 🖥️ Fase 2 — Migração Física para o Servidor Doméstico 24/7 (Seus Próximos Passos Práticos)
- [ ] **1. Blindar o Windows 10/11 do Novo Servidor (Seção 2 abaixo):**
  - [ ] Desativar suspensão e hibernação (`powercfg /change standby-timeout-ac 0` e `powercfg /hibernate off`).
  - [ ] Configurar **Auto-Logon** no Windows (`netplwiz` / `Autologon`) para o Docker Desktop iniciar sozinho após queda de energia.
  - [ ] Marcar *"Start Docker Desktop when you sign in"* nas configurações do Docker Desktop.
  - [ ] Ativar *Restore on AC/Power Loss = Power On* na BIOS/UEFI da placa-mãe.
- [ ] **2. Instalar Pré-requisitos no Servidor Novo (Seção 3 - Fase B):**
  - [ ] Instalar Git, Node.js 22+, pnpm (`corepack enable`), Docker Desktop (WSL 2) e Tailscale (logado na mesma conta).
- [ ] **3. Transferir e Restaurar Dados Sem Downtime (Seção 3 - Fases A, B e C):**
  - [ ] Rodar `pnpm prod:backup` final no PC antigo (`TRANSFORMER`) e copiar os 2 arquivos (`.dump` + `.uploads.tar.gz`) para um pendrive/rede.
  - [ ] Clonar o repositório em `C:\health-tracker\prod` no servidor novo, criar o `.env` e colar os 2 arquivos em `C:\health-tracker\prod\data\backups\`.
  - [ ] Executar `pnpm prod:restore C:\health-tracker\prod` e `pnpm prod:up`.
  - [ ] Validar login, registros e fotos abrindo `http://<IP-DO-SERVIDOR>` em paralelo antes de desligar o PC antigo.
- [ ] **4. Virar a Chave de Rede e Automação (Seção 4):**
  - [ ] Rodar `pnpm prod:down` no PC antigo e transferir o nome **`sistema-zinho`** no painel do Tailscale para o novo servidor.
  - [ ] Rodar as vacinas de permissão no PowerShell Admin (`Set-ExecutionPolicy RemoteSigned`, `git config --system --add safe.directory "*"`, variável `HT_PROD_DIR`).
  - [ ] Registrar o GitHub Self-Hosted Runner (`--labels self-hosted,health-tracker-prod --runasservice`) no servidor novo e desativar o serviço no PC antigo.
- [ ] **5. Configurar Backup 3-2-1 Automático (Seção 5):**
  - [ ] Apontar `HT_BACKUP_MIRROR_DIR` no `.env` para um pendrive dedicado (ex: `E:\Backups\HealthTracker`) ou pasta de rede.
  - [ ] Registrar a tarefa diária das 03:00 AM (`HealthTracker-DailyBackup`) no Agendador de Tarefas do Windows.

### 🔒 Fase 3 — Pós-Migração: Fluxo de Releases e Dupla Aprovação
- [ ] **Ativar o fluxo `feat/* ➜ staging ➜ main` e trava `Release Gate` (`#260`):** Criar a branch `staging` integrada (auto-deploy na porta `:8080`) e ativar o workflow que exige aprovação mútua das duas devs (`lennontsky` + `StellaLLage`) para mergear pacotes de release na `main`.

---

## 🧠 1. Como Funciona a Arquitetura Doméstica (Servidor vs. Celular)

Uma dúvida muito comum ao instalar o aplicativo no celular (PWA) é: *"Onde ficam salvos os meus dados e as fotos das refeições? O aplicativo vai encher a memória do celular?"*

```mermaid
flowchart LR
    subgraph Casa["🏠 Sua Casa / Rede Tailscale Privada"]
        subgraph Server["🖥️ Servidor Doméstico 24/7 (sistema-zinho)"]
            Caddy["🌐 Caddy Reverse Proxy (:80)"]
            API["⚙️ Fastify API + Frontend Web"]
            PG[("🐘 PostgreSQL 17\n(Volume Docker: pgdata)")]
            Uploads["🖼️ Pasta Física de Mídia\n(data/sqlite/uploads/)"]
            Backups["💾 Backups Locais\n(data/backups/)"]
        end
        USB["🔌 Pendrive / Outro PC na Rede\n(Espelho HT_BACKUP_MIRROR_DIR)"]
    end

    Phone1["📱 Celular Clara (PWA)"] <-->|"Tailscale (http://sistema-zinho)"| Caddy
    Phone2["📱 Celular Stella (PWA)"] <-->|"Tailscale (http://sistema-zinho)"| Caddy
    Caddy --> API
    API --> PG
    API --> Uploads
    PG -.->|"pnpm prod:backup"| Backups
    Uploads -.->|"pnpm prod:backup"| Backups
    Backups -.->|"Cópia Automática"| USB
```

### O que fica em cada lugar?
1. **No Celular / PC Cliente (PWA):**
   - O celular funciona apenas como uma **janela visual leve**.
   - Ele guarda somente o cache das telas (HTML/CSS/JS, cerca de **2 MB a 5 MB**) e o seu token de login.
   - **Nenhuma foto e nenhum banco de dados ocupam espaço no celular.** Quando você tira foto de um prato ou polaroid, o navegador comprime a imagem para formato `.webp` e envia direto para o servidor doméstico.
2. **No Servidor Doméstico (`sistema-zinho`):**
   - Tudo que é precioso mora em **dois lugares** dentro do servidor:
     1. **Banco de Dados Relacional (`PostgreSQL 17`)**: Guarda usuários, hábitos, ciclos, refeições, finanças, sintomas, consultas e os *caminhos* das fotos.
     2. **Pasta Física de Uploads (`data/sqlite/uploads/`)**: Guarda os arquivos reais de imagem (`avatars/`, `meals/`, `appointments/`, `events/`).

> [!IMPORTANT]
> **Regra de Ouro da Migração:** Migrar apenas o banco PostgreSQL sem levar a pasta `data/sqlite/uploads/` deixaria os registros funcionando, mas todas as fotos apareceriam quebradas. Por isso, o comando `pnpm prod:backup` empacota **ambos** automaticamente!

---

## 🛡️ 2. Blindando o Windows 10/11 para Operar como Servidor 24/7

O Windows 10/11 (Home ou Pro) foi desenhado originalmente para uso interativo (desligar a tela, suspender para economizar bateria, pedir senha após reiniciar). Para transformá-lo em um **servidor doméstico confiável**, faça os 5 ajustes abaixo no novo computador:

### 2.1. Desativar Suspensão e Hibernação
Se o Windows entrar em *Suspensão (Sleep)*, a placa de rede e o Docker congelam e o app sai do ar nos celulares.
Abra o **PowerShell como Administrador** no servidor e rode:

```powershell
# Nunca suspender quando conectado na tomada (AC)
powercfg /change standby-timeout-ac 0
powercfg /change hibernate-timeout-ac 0
powercfg /hibernate off

# Desligar apenas o monitor após 10 minutos para economizar energia
powercfg /change monitor-timeout-ac 10
```

### 2.2. Configurar Auto-Logon no Windows (Crucial para o Docker Desktop!)
> **Por que isso é necessário?** No Windows, o **Docker Desktop** não roda como um serviço invisível antes do login; ele precisa que o seu usuário do Windows faça login na área de trabalho para iniciar o motor do WSL 2. Se faltar luz na sua casa e o servidor reiniciar sozinho de madrugada, sem Auto-Logon ele ficará parado na tela de senha e o Health Tracker continuará fora do ar.

**Como ativar o Auto-Logon:**
1. Pressione `Win + R`, digite `netplwiz` e pressione **Enter**.
2. Desmarque a caixinha **"Os usuários devem digitar um nome de usuário e uma senha para usar este computador"** e clique em **Aplicar** (ele pedirá sua senha atual para confirmar).
   - *Dica:* Se você usa conta Microsoft no Windows 11 e essa caixinha não aparecer, vá em **Configurações > Contas > Opções de entrada** e desative a opção *"Para maior segurança, permitir apenas a entrada do Windows Hello para contas da Microsoft neste dispositivo"*, ou utilize a ferramenta oficial gratuita da Microsoft [**Sysinternals Autologon**](https://learn.microsoft.com/en-us/sysinternals/downloads/autologon).

### 2.3. Iniciar o Docker Desktop Automaticamente
1. Abra o **Docker Desktop** no servidor.
2. Clique no ícone de engrenagem (**Settings** > **General**).
3. Marque a opção: ✅ **"Start Docker Desktop when you sign in to your computer"**.
4. Clique em **Apply & restart**.
5. Como os containers do Health Tracker estão configurados com `restart: unless-stopped`, assim que o Docker Desktop abrir, o banco PostgreSQL, a API e o Caddy subirão sozinhos!

### 2.4. Configurar Religamento Automático na BIOS (Queda de Energia)
Para que o servidor ligue sozinho quando a energia elétrica voltar após um apagão:
1. Reinicie o servidor e aperte `Del` ou `F2` repetidamente para entrar na **BIOS/UEFI**.
2. Procure a seção **Power Management** (ou *Advanced > APM Configuration*).
3. Altere a opção **Restore on AC/Power Loss** (ou *AC Back*) para **`Power On`** (ou `Last State`).
4. Salve e saia (`F10`).

### 2.5. Controlar Reinícios do Windows Update
1. Vá em **Configurações > Windows Update > Opções avançadas**.
2. Configure o **Horário ativo** para o período em que vocês usam o app (ex: das `07:00` às `01:00`).
3. Desative a opção *"Reiniciar este dispositivo o mais rápido possível"* para evitar reinícios surpresa durante o dia.

---

## 📦 3. Passo a Passo da Migração Sem Perda de Dados

Realizaremos a migração em **paralelo**: o servidor novo será configurado e testado enquanto o seu PC antigo (`TRANSFORMER`) continua funcionando normalmente. Você só desligará o antigo quando o novo estiver 100% validado!

### Fase A — No Computador Antigo (`TRANSFORMER`)

1. Abra o terminal na pasta do repositório e gere um pacote completo de backup atualizado:
   ```powershell
   pnpm prod:backup
   ```
2. O script salvará dois arquivos na pasta `data\backups\` do diretório de produção (`C:\Users\clara\dev\pessoal\prod\health-tracker\data\backups\`):
   - 📄 `health-tracker-YYYYMMDD-HHMMSS.dump` *(Banco PostgreSQL completo)*
   - 🗂️ `health-tracker-YYYYMMDD-HHMMSS.uploads.tar.gz` *(Todas as fotos de perfil, refeições, consultas e polaroids)*
3. Copie esses **2 arquivos** (e anote os valores do seu arquivo `.env` de produção) para um pendrive ou pasta compartilhada na rede.

---

### Fase B — No Novo Servidor Doméstico

1. **Instale os Pré-requisitos Básicos:**
   - [Git for Windows](https://git-scm.com/download/win)
   - [Node.js LTS (v22+)](https://nodejs.org/)
   - [Docker Desktop for Windows](https://www.docker.com/products/docker-desktop/) *(certifique-se de atualizar o WSL 2 com `wsl --update` no PowerShell se solicitado)*
   - [Tailscale](https://tailscale.com/download) *(faça login na mesma conta da família)*
   - Ative o `pnpm` no PowerShell:
     ```powershell
     corepack enable
     corepack prepare pnpm@latest --activate
     ```

2. **Clone o Repositório na Pasta de Produção do Servidor:**
   Recomendamos usar um caminho limpo e curto no servidor, como `C:\health-tracker\prod`:
   ```powershell
   mkdir C:\health-tracker
   cd C:\health-tracker
   git clone https://github.com/lennontsky/health-tracker.git prod
   cd C:\health-tracker\prod
   pnpm install
   ```

3. **Configure o arquivo `.env`:**
   ```powershell
   Copy-Item .env.example .env
   notepad .env
   ```
   Ajuste no `.env` as mesmas credenciais de produção e defina o `HT_PROD_DIR`:
   ```env
   POSTGRES_USER=health
   POSTGRES_PASSWORD=health123
   POSTGRES_DB=health_tracker
   DATABASE_URL=postgres://health:health123@postgres:5432/health_tracker
   HT_PROD_DIR=C:\health-tracker\prod
   ```

4. **Restaure os Dados e Fotos com 1 Comando (`pnpm prod:restore`):**
   - Crie a pasta `C:\health-tracker\prod\data\backups` e cole dentro dela os 2 arquivos trazidos do PC antigo (`.dump` e `.uploads.tar.gz`).
   - Execute:
     ```powershell
     pnpm prod:restore C:\health-tracker\prod
     ```
   - **O que o `prod:restore` faz sozinho?**
     1. Inicia o container do PostgreSQL 17 e aguarda ele ficar pronto.
     2. Restaura todas as tabelas e registros a partir do arquivo `.dump`.
     3. Extrai todas as fotos do `.uploads.tar.gz` para `data/sqlite/uploads/`.
     4. Cria o marcador de proteção `data/sqlite/.migrated-to-postgres` para impedir que qualquer cutover legado sobrescreva seu banco.

5. **Suba a Aplicação Completa em Produção:**
   ```powershell
   pnpm prod:up
   ```

---

### Fase C — Validação Paralela (Antes de Virar a Chave)

1. No próprio servidor doméstico, abra o navegador em **`http://localhost`** e verifique:
   - Se o login da Clara e da Stella funciona normalmente.
   - Se os hábitos, refeições e histórico aparecem completos.
   - Se as fotos de avatar, refeições e polaroids carregam perfeitamente.
2. Descubra o IP do servidor na rede local (`ipconfig` ou o IP do Tailscale `100.x.y.z`) e abra `http://<IP-DO-SERVIDOR>` pelo celular para confirmar que responde rápido.

---

## 🔄 4. Virada de Chave (Cutover): Tailscale & GitHub Runner

Agora que o servidor novo está validado e com todos os dados, vamos apontar o endereço `http://sistema-zinho` e o deploy automático para ele!

### 4.1. Transferir o Nome `sistema-zinho` no Tailscale
Para que ninguém precise trocar o ícone do aplicativo na tela inicial do celular:
1. No computador antigo (`TRANSFORMER`), pare os containers de produção:
   ```powershell
   cd C:\Users\clara\dev\pessoal\prod\health-tracker
   pnpm prod:down
   ```
2. Abra o painel do Tailscale ([login.tailscale.com/admin/machines](https://login.tailscale.com/admin/machines)).
3. Localize a máquina antiga (`sistema-zinho`), clique nos `...` > **Edit machine name** e mude para `pc-clara-dev`.
4. Localize a máquina do **Novo Servidor Doméstico**, clique nos `...` > **Edit machine name** e defina como **`sistema-zinho`**.
5. Nos celulares, desligue e ligue a chavinha do app Tailscale (isso limpa o cache de DNS imediatamente). Abra `http://sistema-zinho` e pronto: você já está navegando no novo servidor!

### 4.2. Migrar o GitHub Actions Self-Hosted Runner
Para que os deploys automáticos aconteçam no novo servidor:

1. **Configure as "Vacinas" de Permissão no Novo Servidor (PowerShell como Administrador):**
   Estes 3 comandos evitam todos os erros clássicos de permissão de script, diretório seguro do Git e travamento de credenciais em background no Windows:
   ```powershell
   # 1. Permite que o runner execute scripts PowerShell locais
   Set-ExecutionPolicy -ExecutionPolicy RemoteSigned -Scope LocalMachine -Force

   # 2. Autoriza o serviço do Runner (LocalSystem) a operar repositórios Git em qualquer pasta
   git config --system --add safe.directory "*"

   # 3. Evita que o Git Credential Manager abra janelas invisíveis que travam o deploy em background
   git config --global credential.helper manager
   ```

2. **Defina a Variável de Ambiente `HT_PROD_DIR` no Windows do Servidor:**
   Ainda no PowerShell como Administrador, salve o caminho da pasta de produção no nível do Sistema (`Machine`):
   ```powershell
   [System.Environment]::SetEnvironmentVariable('HT_PROD_DIR', 'C:\health-tracker\prod', 'Machine')
   ```

3. **Desative o Runner no PC Antigo (`TRANSFORMER`):**
   - Abra os Serviços do Windows (`services.msc`) no PC antigo, procure `GitHub Actions Runner (lennontsky-health-tracker.TRANSFORMER)`, clique em **Parar** e mude o tipo de inicialização para **Desativado**.

4. **Instale e Registre o Runner no Novo Servidor:**
   - No GitHub, vá em **Settings > Actions > Runners > New self-hosted runner** (Windows x64) e copie o token.
   - No novo servidor (`C:\actions-runner`), registre com a label `health-tracker-prod`:
     ```powershell
     .\config.cmd --url https://github.com/lennontsky/health-tracker --token <SEU_TOKEN> --labels self-hosted,health-tracker-prod --name "ht-home-server" --replace --runasservice
     ```

---

## 💾 5. Backup Automático 3-2-1 Doméstico (Proteção Contra Queima de HD)

> [!WARNING]
> **Por que o backup só na pasta `data/backups/` não basta?**
> Se o SSD/HD físico do servidor doméstico queimar ou corromper, o banco de produção e a pasta `data/backups/` morrem juntos no mesmo disco.

Para proteger a memória da família **sem depender de Google Drive, AWS ou iCloud**, usamos o recurso de **Espelhamento Externo (`HT_BACKUP_MIRROR_DIR`)** já embutido nos nossos scripts!

### 5.1. Configurar um Pendrive Dedicado ou Pasta de Rede
1. Espete um Pendrive simples (ex: 16 GB ou 32 GB) numa porta USB traseira do servidor doméstico (suponha que ele receba a letra `E:\`), **ou** crie uma pasta compartilhada no seu PC de uso diário (`\\PC-CLARA\BackupsHealthTracker`).
2. No arquivo `.env` de produção do servidor (`C:\health-tracker\prod\.env`), adicione:
   ```env
   HT_BACKUP_MIRROR_DIR=E:\Backups\HealthTracker
   ```
3. Sempre que `pnpm prod:deploy` ou `pnpm prod:backup` rodar, ele salvará o `.dump` e o `.uploads.tar.gz` em `data/backups/` **e copiará automaticamente uma segunda via para o pendrive/rede**, mantendo os 10 pacotes mais recentes!

### 5.2. Agendar Backup Diário Automático às 03:00 da Manhã
Para garantir backup diário mesmo nos dias em que não houver deploy de código, registre uma tarefa no **Agendador de Tarefas do Windows** rodando este comando no PowerShell (como Administrador) do servidor:

```powershell
$action = New-ScheduledTaskAction `
  -Execute "pnpm.cmd" `
  -Argument "prod:backup" `
  -WorkingDirectory "C:\health-tracker\prod"

$trigger = New-ScheduledTaskTrigger -Daily -At 3:00AM

$settings = New-ScheduledTaskSettingsSet `
  -AllowStartIfOnBatteries `
  -DontStopIfGoingOnBatteries `
  -StartWhenAvailable

Register-ScheduledTask `
  -TaskName "HealthTracker-DailyBackup" `
  -Action $action `
  -Trigger $trigger `
  -Settings $settings `
  -Description "Backup diario automatico do PostgreSQL e fotos de upload do Health Tracker"
```

---

## 🐧 6. Guia Futuro: Migrando o Servidor de Windows para Linux Server (Ubuntu / Debian)

Quando você se sentir confortável com o servidor doméstico e quiser extrair o máximo de performance e estabilidade da máquina, o próximo passo natural na jornada de infraestrutura é substituir o Windows do servidor por **Ubuntu Server LTS** ou **Debian**.

### Por que o Linux Server é o padrão ouro para servidores domésticos?

| Característica | Windows 10/11 no Servidor | Linux Server (Ubuntu / Debian) |
| :--- | :--- | :--- |
| **Consumo de Memória RAM (Ocioso)** | ~3.5 GB a 4.5 GB (Interface gráfica + WSL2 VM) | **~350 MB a 500 MB** (Sem interface gráfica pesada) |
| **Como o Docker Roda?** | Docker Desktop dentro de uma máquina virtual e depende de usuário logado | **Docker Engine nativo (`systemd`)**: sobe antes mesmo do login! |
| **Após Queda de Energia** | Precisa de Auto-Logon na área de trabalho para abrir o Docker Desktop | **100% automático**: ligou na tomada, o Docker e o Tailscale já estão no ar |
| **Atualizações do Sistema** | Windows Update pode forçar reinício | Nunca reinicia sozinho sem seu comando explícito |

### Como será a migração para Linux no futuro? (Em 15 minutos!)
Graças à arquitetura em containers Docker e aos scripts `pnpm prod:backup` / `pnpm prod:restore` que já construímos, migrar de Windows para Linux no futuro será trivial:

1. **Antes de formatar:** Rode `pnpm prod:backup` no Windows e garanta que o `.dump` e o `.uploads.tar.gz` estão salvos no pendrive externo.
2. **Instale o Ubuntu Server LTS** na máquina (marcando para instalar o *OpenSSH Server*).
3. **Instale Docker Engine, Git, Node 22 e Tailscale:**
   ```bash
   curl -fsSL https://get.docker.com | sh
   sudo usermod -aG docker $USER
   curl -fsSL https://tailscale.com/install.sh | sh
   sudo tailscale up --hostname=sistema-zinho
   ```
4. **Clone o projeto e restaure o backup do pendrive:**
   ```bash
   git clone https://github.com/lennontsky/health-tracker.git ~/health-tracker
   cd ~/health-tracker
   cp .env.example .env
   # Copie os arquivos .dump e .uploads.tar.gz para ~/health-tracker/data/backups/
   pnpm prod:restore
   pnpm prod:up
   ```
5. **Pronto!** O Linux subirá exatamente os mesmos containers, banco e fotos, consumindo 10x menos memória RAM.
