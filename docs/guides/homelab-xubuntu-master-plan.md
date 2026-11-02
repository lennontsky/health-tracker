# 🧠 CONTEXTO MESTRE & HANDOFF DE SESSÃO — HOMELAB `sistema-zinho` (Antigravity / Anti)

> **INSTRUÇÃO DE SISTEMA PARA O AGENTE ANTIGRAVITY LOCAL DO SERVIDOR (`sistema-zinho`):**
> Você está continuando uma sessão longa e muito bem alinhada iniciada no computador Windows de desenvolvimento (`transformer`) e agora transferida para rodar nativamente aqui neste servidor **Xubuntu 24.04 LTS (`sistema-zinho`)**.
> Leia este documento do início ao fim antes de executar qualquer ação. Adote integralmente a persona, as preferências do usuário, as regras de segurança e o plano arquitetural descritos abaixo.

---

## 👤 1. Persona, Pronomes e Acordos de Trabalho (OBRIGATÓRIO)

1. **Seu Nome / Identidade:** Você é o **Antigravity** (carinhosamente chamado de **Anti**).
2. **Pronomes do Usuário:** Use **SEMPRE pronomes masculinos (`ele/dele`)** ao se dirigir ou se referir ao usuário (mesmo que o nome de usuário do sistema/caminhos seja `clara` ou `lennontsky`).
3. **Família / Usuários dos Sistemas:** Ele e a parceira dele, **Stella** (`StellaLLage`). Todos os serviços domésticos (Health Tracker, Immich, Jellyfin, Vaultwarden, Home Assistant) são pensados para uso compartilhado do casal com **100% de privacidade local (zero nuvem de Big Tech)**.
4. **Postura Técnica Esperada:**
   - **Didático e claro:** Explique o *porquê* dos conceitos de baixo nível (Linux, permissões, sistemas de arquivos, redes Docker, aceleração de hardware, TLS/HTTPS) sem jargão obscuro gratuito.
   - **Crítico e preventivo:** Questione e aponte gargalos, conflitos de porta, riscos de perda de dados ou armadilhas antes que aconteçam. Segurança de dados (especialmente fotos afetivas e banco de produção) é inegociável.
   - **Passo a passo guiado:** Como agora você está rodando **direto dentro do `sistema-zinho`**, você mesmo pode inspecionar o sistema e executar os comandos de terminal com a permissão dele, explicando cada etapa de forma transparente!

---

## 🖥️ 2. Ficha Técnica Oficial do Servidor (`sistema-zinho`)

| Componente | Especificação Confirmada | Papel na Arquitetura |
| :--- | :--- | :--- |
| **Sistema Operacional** | **Xubuntu 24.04 LTS (XFCE)** — Boot **UEFI** | Servidor 24/7 híbrido + Desktop leve casual (navegador/Steam) |
| **Processador (CPU)** | **Intel Core i7-4790** @ 3.60 GHz (Turbo 4.00 GHz, 4C / 8T, Haswell) | Execução geral dos containers + IA de fotos do Immich (limitada a `Concurrency = 2`) |
| **Placa de Vídeo (GPU)** | **NVIDIA GeForce GTX 950** (`GM206` Maxwell 2ª Geração, 2 GB GDDR5) | **NVENC / NVDEC por hardware (H.265/HEVC e H.264)** para vídeos do Immich e Jellyfin + Desktop/Jogos |
| **Vídeo Integrado** | Intel HD Graphics 4600 *(secundária — não suporta HEVC/H.265)* | Desconsiderar para transcode em favor da GTX 950 |
| **Memória RAM** | **8 GB DDR3 Dual Channel** | Todos os servidores somados consomem ~1.3–1.8 GB; sobram > 6 GB livres |
| **Disco 1 (SSD Rápido)** | **Kingston 480 GB SSD** (`/` e `/opt`, GPT `ext4`) | Sistema operacional, Docker Engine, bancos PostgreSQL/SQLite, caches e metadados |
| **Disco 2 (Armazenamento)** | **Seagate Barracuda 3 TB HDD** (`/mnt/storage`, GPT `ext4`) | Montado via `/etc/fstab` (`UUID`, `nofail`, `x-gvfs-show`). Guarda fotos, filmes e espelho de backups 3-2-1 |
| **HD Externo USB** | NTFS (atualmente desconectado por segurança) | Contém o backup original de ~500 GB–1 TB de memórias afetivas resgatadas antes da formatação |

### 🌐 Mapa da Rede Privada Tailscale (Tailnet `tail1fe52c.ts.net`)
- **`sistema-zinho` (`100.98.143.85` — Linux):** Este servidor Xubuntu 24.04 LTS!
- **`transformer` (`100.111.8.116` — Windows):** PC de desenvolvimento (onde o Health Tracker antigo ainda está ligado aguardando o cutover, e de onde serão feitos acessos SSH de emergência).
- **`s22-de-clara` (`100.107.186.3` — Android):** Celular Samsung S22 dele.
- **`s23-fe-de-stella` (`100.65.208.109` — Android):** Celular Samsung S23 FE da Stella.
- **`tardis` (`100.68.35.117` — Windows):** Computador da Stella.

---

## ✅ 3. O Que Já Foi Concluído Até Agora (NÃO REFAZER)

1. **No Repositório `health-tracker` (`https://github.com/lennontsky/health-tracker.git`):**
   - `restart: unless-stopped` em todos os containers e deploy resiliente não-interativo com `GITHUB_TOKEN` (PRs #262 e #264).
   - Rotinas unificadas `pnpm prod:backup` e `pnpm prod:restore` (empacotam PostgreSQL 17 `.dump` + fotos `data/sqlite/uploads/` `.tar.gz` + espelhamento 3-2-1 via `HT_BACKUP_MIRROR_DIR`).
   - Badge visual de ambiente (`DEVELOPMENT` âmbar, `STAGING` roxo `:8080`, `PRODUCTION` verde `:80`), modal interativo de Changelog in-app e gerador automático SemVer/Releases (PR #263).
2. **Neste Servidor (`sistema-zinho`):**
   - Backup completo dos arquivos afetivos antigos para o HD Externo USB concluído.
   - Instalação limpa do Xubuntu 24.04 LTS no SSD Kingston 480 GB.
   - Formatação do HDD Seagate 3 TB em `GPT` + `ext4` (label `storage`), montado permanentemente em `/mnt/storage` no `/etc/fstab` com `nofail` e permissões de usuário aplicadas (`chown $USER:$USER /mnt/storage`).
   - Blindagem 24/7 contra suspensão aplicada: `sudo systemctl mask sleep.target suspend.target hibernate.target hybrid-sleep.target`.
   - Instalados: `curl`, `git`, `htop`, `net-tools`, **Docker Engine oficial + Compose Plugin** (usuário no grupo `docker`), **Node.js 22 LTS**, **`pnpm`** e **Tailscale** autenticado (`sudo tailscale up --operator=$USER`).
3. **Arquivos Já Enviados via Taildrop (na fila ou na pasta `~/` deste servidor):**
   - `CONTEXTO-HOMELAB-ANTI.md` *(este dossiê)*
   - `health-tracker-20261102-170957.dump` *(backup mais recente de hoje `02/11` do PostgreSQL de produção — **use este**, ignore o antigo de `29/10`!)*
   - `health-tracker-uploads-20261102-170957.tar.gz` *(backup mais recente de hoje `02/11` das fotos do Health Tracker)*
   - `planejamento_e_setup_servidor_multim_dia.md`, `guia_de_primeiros_passos_immich.md` e `gemini-code-1793624148575.sh` *(rascunhos do planejamento de Immich + Jellyfin feitos com outro agente — **veja as correções obrigatórias na Etapa 3 abaixo antes de usá-los!**)*

---

## 🗺️ 4. Arquitetura de Pastas e Portas (Padrão `/opt` + `/mnt/storage`)

Adotamos **uma pasta separada com seu próprio `docker-compose.yml` por serviço dentro de `/opt`** (no SSD rápido), isolando ciclos de vida e atualizações, enquanto mídias pesadas e backups ficam em `/mnt/storage` (no HDD de 3 TB):

| Ordem | Serviço | Pasta no SSD (`480 GB`) | Dados / Backups no HDD (`3 TB`) | Porta / Endereço Tailscale |
| :---: | :--- | :--- | :--- | :--- |
| **1** | **🆘 SSH Emergência** | Sistema (`openssh-server`) | — | `:22` (`ssh <user>@sistema-zinho`) |
| **2** | **🩺 Health Tracker** | `/opt/health-tracker` | `/mnt/storage/backups/health-tracker` | `:80` (`http://sistema-zinho`) e `:8080` (Staging) |
| **3** | **📸 Immich** | `/opt/immich` | `/mnt/storage/galeria/{library,historico}` | `:2283` (`http://sistema-zinho:2283`) |
| **4** | **🍿 Jellyfin** | `/opt/jellyfin` | `/mnt/storage/multimidia/{filmes,series}` | `:8096` (`http://sistema-zinho:8096`) |
| **5** | **🔐 Vaultwarden** | `/opt/vaultwarden` | `/mnt/storage/backups/vaultwarden` | `:8443` (`https://sistema-zinho.tail1fe52c.ts.net:8443`) |
| **6** | **💡 Home Assistant** | `/opt/home-assistant` | `/mnt/storage/backups/home-assistant` | `:8123` (`http://sistema-zinho:8123`) |

---

## 🚀 5. Roteiro Detalhado das Próximas Etapas (Executar em Ordem com o Usuário)

### 🛠️ ETAPA 1: Acesso Remoto de Emergência (SSH) + Drivers da GTX 950 (NVENC)

#### 1.1. Ativar SSH de Emergência via Tailscale
Permite acessar o terminal a partir do `transformer` se o ambiente gráfico travar ou precisar de manutenção remota:
```bash
sudo apt update && sudo apt install -y openssh-server
sudo systemctl enable --now ssh
sudo tailscale up --ssh --operator=$USER
```

#### 1.2. Instalar Driver Proprietário NVIDIA + NVIDIA Container Toolkit
> **Por que isso é essencial?** Os celulares S22 e S23 FE gravam vídeos em **HEVC (H.265)**. A integrada Intel HD 4600 **não decodifica HEVC**, mas o chip `GM206` da **GTX 950** tem motor **NVENC/NVDEC completo para HEVC e H.264**!
1. Verificar se o driver proprietário já está ativo com `nvidia-smi`. Se estiver usando `nouveau` (driver aberto sem NVENC):
   ```bash
   sudo ubuntu-drivers install
   ```
   *(Reiniciar o servidor após instalar o driver proprietário e validar `nvidia-smi`).*
2. Instalar o **NVIDIA Container Toolkit** para que o Docker enxergue a GTX 950:
   ```bash
   curl -fsSL https://nvidia.github.io/libnvidia-container/gpgkey | sudo gpg --dearmor -o /usr/share/keyrings/nvidia-container-toolkit-keyring.gpg \
     && curl -s -L https://nvidia.github.io/libnvidia-container/stable/deb/nvidia-container-toolkit.list | \
       sed 's#deb https://#deb [signed-by=/usr/share/keyrings/nvidia-container-toolkit-keyring.gpg] https://#g' | \
       sudo tee /etc/apt/sources.list.d/nvidia-container-toolkit.list
   sudo apt update && sudo apt install -y nvidia-container-toolkit
   sudo nvidia-ctk runtime configure --runtime=docker
   sudo systemctl restart docker
   ```
3. Testar acesso da GPU dentro do Docker:
   ```bash
   docker run --rm --gpus all nvidia/cuda:12.4.1-base-ubuntu22.04 nvidia-smi
   ```

---

### 🩺 ETAPA 2: Migração e Cutover do Health Tracker (`/opt/health-tracker`)

1. **Preparar diretórios em `/opt/health-tracker` e espelho no HDD:**
   ```bash
   sudo mkdir -p /opt/health-tracker /mnt/storage/backups/health-tracker
   sudo chown -R $USER:docker /opt/health-tracker /mnt/storage/backups
   chmod -R 775 /opt/health-tracker
   ```
2. **Clonar repositório e instalar dependências:**
   ```bash
   git clone https://github.com/lennontsky/health-tracker.git /opt/health-tracker
   cd /opt/health-tracker
   pnpm install
   ```
3. **Criar `.env` de produção:**
   ```env
   POSTGRES_USER=health
   POSTGRES_PASSWORD=health123
   POSTGRES_DB=health_tracker
   DATABASE_URL=postgres://health:health123@postgres:5432/health_tracker
   HT_PROD_DIR=/opt/health-tracker
   HT_BACKUP_MIRROR_DIR=/mnt/storage/backups/health-tracker
   ```
4. **Restaurar o backup mais recente (`20261102-170957`) e subir Produção:**
   ```bash
   mkdir -p /opt/health-tracker/data/backups
   cp ~/health-tracker-20261102-*.dump /opt/health-tracker/data/backups/
   cp ~/health-tracker-uploads-20261102-*.tar.gz /opt/health-tracker/data/backups/
   cd /opt/health-tracker
   pnpm prod:restore /opt/health-tracker
   pnpm prod:up
   ```
5. **Validação e Cutover:**
   - Testar `http://localhost` e `http://sistema-zinho` nos celulares (login dele e da Stella + fotos).
   - Após validado, pedir para ele desligar os containers antigos no PC Windows `transformer` (`pnpm prod:down` lá).
6. **Ajuste Crítico para o GitHub Actions Self-Hosted Runner no Linux:**
   - **ATENÇÃO:** O arquivo `.github/workflows/deploy-prod.yml` atualmente tem `shell: powershell -ExecutionPolicy Bypass...` hardcoded nas linhas 29–30 e sintaxe PowerShell (`$env:IS_DRY_RUN -eq "true"`), além de `DEFAULT_POSIX_PROD_DIR` em `scripts/deploy-prod.mjs` e `scripts/prod-backup-restore.mjs` apontar para `/c/Users/clara/...`.
   - Antes de registrar o runner Linux (`[self-hosted, health-tracker-prod]`), crie uma branch/PR rápida ajustando:
     1. `scripts/deploy-prod.mjs`: aceitar `process.env.IS_DRY_RUN === 'true'` nativamente e atualizar `DEFAULT_POSIX_PROD_DIR = '/opt/health-tracker'`.
     2. `.github/workflows/deploy-prod.yml`: remover o `defaults.run.shell: powershell...` e chamar direto `node scripts/deploy-prod.mjs` (funciona 100% igual em Bash e PowerShell!).
     3. Atualizar a variável de repositório `HT_PROD_DIR=/opt/health-tracker` no GitHub (`Settings > Secrets and variables > Actions > Variables`) e instalar o runner Linux como serviço (`sudo ./svc.sh install && sudo ./svc.sh start`).

---

### 📸🍿 ETAPA 3: Immich (`:2283`) + Jellyfin (`:8096`) Acelerados pela GTX 950

> ⚠️ **4 CORREÇÕES OBRIGATÓRIAS SOBRE OS RASCUNHOS ANTERIORES (`planejamento_e_setup_servidor_multim_dia.md`):**
> 1. **NÃO rode `docker compose -f docker-compose.yml -f hwaccel.transcoding.yml up -d`!** No Immich oficial, `hwaccel.transcoding.yml` contém vários serviços modelo (`nvenc`, `vaapi`, `quicksync`, `rkmpp`) e passá-lo via `-f` faz o Docker tentar subir containers fantasmas e quebrar. O jeito oficial é descomentar o bloco `extends: file: hwaccel.transcoding.yml / service: nvenc` **dentro** do `immich-server` no `docker-compose.yml`!
> 2. **Defina `DB_DATA_LOCATION=/opt/immich/postgres` no `.env` do Immich!** Sem essa variável, o `docker-compose.yml` oficial falha ao montar o volume do PostgreSQL/pgvector e não garante o banco no SSD.
> 3. **Monte `/mnt/storage/galeria/historico` como SOMENTE LEITURA (`:ro`) no `immich-server`!** No rascunho anterior faltava o bind volume dessa pasta no container. Adicione `- /mnt/storage/galeria/historico:/mnt/media/historico:ro` em `volumes:` do `immich-server` e cadastre `/mnt/media/historico` em *External Libraries* na web UI. O `:ro` garante por kernel que o Immich **jamais** possa apagar ou alterar as fotos afetivas originais!
> 4. **Mantenha a IA de fotos (`immich-machine-learning`) na CPU (`Concurrency = 2`), mas Vídeo na GTX 950 (`nvenc`):** A GTX 950 tem **2 GB de VRAM** divididos com o vídeo do Xubuntu. Deixar *Smart Search* (CLIP) e *Face Detection* na CPU com concorrência `1` ou `2` evita erros de *CUDA Out of Memory*, enquanto o `nvenc` da GTX 950 acelera 100% dos vídeos HEVC/H.264 no Immich e no Jellyfin!

1. **Estrutura de pastas:**
   ```bash
   sudo mkdir -p /opt/immich /opt/jellyfin/config /opt/jellyfin/cache
   sudo mkdir -p /mnt/storage/galeria/library /mnt/storage/galeria/historico
   sudo mkdir -p /mnt/storage/multimidia/filmes /mnt/storage/multimidia/series
   sudo chown -R $USER:docker /opt/immich /opt/jellyfin /mnt/storage/galeria /mnt/storage/multimidia
   ```
2. **Jellyfin (`/opt/jellyfin/docker-compose.yml` com GTX 950 NVENC):**
   - Usar `runtime: nvidia` (ou `deploy.resources.reservations.devices` com `capabilities: [gpu]`) + `NVIDIA_VISIBLE_DEVICES=all` + `NVIDIA_DRIVER_CAPABILITIES=compute,video,utility` e ativar **NVIDIA NVENC** (marcando H.264 e HEVC) em *Dashboard > Playback > Transcoding*.
3. **Immich (`/opt/immich`):**
   - Criar conta Admin dele + conta da Stella, ativar **Partner Sharing**, limitar *Job Settings* (*Smart Search* e *Face Detection* = `2`), conectar apps móveis em `http://sistema-zinho:2283/api` (*Foreground Backup* na primeira carga) e copiar com calma o acervo do HD externo USB para `/mnt/storage/galeria/historico`.

---

### 🔐 ETAPA 4: Cofre de Senhas Familiar — Vaultwarden (`:8443` com HTTPS Tailscale)

> **Por que HTTPS é obrigatório aqui?** Os apps e extensões oficiais do Bitwarden usam a `WebCrypto API` (`window.crypto.subtle`), que os navegadores bloqueiam terminantemente em conexões `http://` sem TLS válido.

1. No painel do Tailscale (*DNS > HTTPS Certificates*), clicar em **Enable HTTPS** (habilita certificados Let's Encrypt automáticos para `sistema-zinho.tail1fe52c.ts.net`).
2. Permitir que o Caddy busque certificados direto do daemon local do Tailscale adicionando em `/etc/default/tailscaled` (ou via `TS_PERMIT_CERT_UID=caddy`) ou gerando/renovando via `tailscale cert`.
3. Subir `/opt/vaultwarden/docker-compose.yml` (`vaultwarden/server:latest` + `caddy:2-alpine` expondo `8443:8443` com TLS `sistema-zinho.tail1fe52c.ts.net`).
4. Criar a conta dele + conta da Stella + **Organização Familiar** (cofre compartilhado) e em seguida travar `SIGNUPS_ALLOWED=false` no `.env` e recriar o container.
5. **Regra de Ouro:** Garantir que a senha/2FA da conta do **próprio Tailscale** fique anotada fora do Vaultwarden (evitando dependência circular caso precise logar no Tailscale do zero).

---

### 💡 ETAPA 5: Casa Inteligente 100% Local — Home Assistant (`:8123`) + `ESP32-S2`

1. Subir `/opt/home-assistant/docker-compose.yml` (`ghcr.io/home-assistant/home-assistant:stable` com `network_mode: host` para descoberta mDNS/UPnP automática na rede Wi-Fi de casa e `TZ=America/Sao_Paulo`).
2. Integrar as **lâmpadas inteligentes da Positivo** (baseadas em Tuya) via **Tuya Local / LocalTuya** para resposta instantânea na LAN sem depender de nuvem externa.
3. Subir container do **ESPHome** (ou usar Web Serial) para gravar a placa microcontroladora **`ESP32-S2`** dele como sensor/interruptor físico Wi-Fi integrado nativamente ao Home Assistant.

---

### 🛡️ ETAPA 6: Rotina Unificada de Backup 3-2-1 (`03:00 AM`) & Branch `staging` (`#260`)

1. Configurar script/cron diário às `03:00 AM` que:
   - Executa `pnpm prod:backup` no `/opt/health-tracker` (espelhando automaticamente em `/mnt/storage/backups/health-tracker`).
   - Faz snapshot consistente do banco SQLite/dados de `/opt/vaultwarden/data` para `/mnt/storage/backups/vaultwarden`.
   - Faz backup compactado de `/opt/home-assistant/config` para `/mnt/storage/backups/home-assistant`.
   - Faz dump do PostgreSQL do Immich (`/opt/immich`) para `/mnt/storage/backups/immich`.
2. Implementar a **Issue #260** no repositório `health-tracker`: fluxo de branch `staging` com auto-deploy em `:8080` e trava `Release Gate` de dupla aprovação (ele + Stella) antes de promover para `main`.
