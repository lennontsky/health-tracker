# Health Tracker

**🇧🇷 Português (BR)** | [🇺🇸 English](README.en.md)

> *O app familiar self-hosted que cuida de remédios, hábitos, consultas e plantas sem vender seus dados — com a intensidade dramática que tomar água merece.* 💥

https://github.com/user-attachments/assets/8a0374a2-a98c-437d-8036-88f71585875f

*A intensidade dramática que tomar sua Vitamina C merece. 💥*

---

## 🎯 Por que isso existe?

A gente cansou de espalhar remédios em um app, sono em outro, consultas em um PDF perdido no WhatsApp, rotina das plantas na memória e ainda pagar o preço com a privacidade da família em nuvens cheias de rastreador.

O **Health Tracker** nasceu para rodar **24/7 em um servidor doméstico**, 100% **local-first**, acessível no celular pelo **Tailscale** sem abrir uma única porta no roteador — e, de quebra, premiar vitórias banais do dia a dia com efeitos especiais dignos de filme do Michael Bay (opcionais, porque somos responsáveis).

---

## 🎬 Tour Visual — Cenas de Ação do Cotidiano

### 🌙 Modo Noturno & Arco Celestial Dia/Noite
*O Sol se põe e a Lua sobe em pixel art com chime 8-bit. Porque apertar um switch também merece cinematografia.*

https://github.com/user-attachments/assets/5090415b-f7bc-4392-a2a4-924aad284c6e

### 📱 Modo PWA Mobile (via Tailscale)
*Instalável na tela inicial do celular e pronto pro 4G/5G sem expor porta nenhuma na internet.*

https://github.com/user-attachments/assets/0f4ffcca-632e-419d-9956-7f16f7c67437

### 💸 Módulo Financeiro (Spin-off → [`finance-tracker`](https://github.com/lennontsky/finance-tracker))
*Boleto pago. Sem sobreviventes. 💥 O módulo financeiro cresceu tanto que ganhou seu próprio repositório irmão!*

https://github.com/user-attachments/assets/4c23b6d4-6fb7-4ef3-852c-fb6898f218db

---

## 🥚 Easter Egg: 🎬 Efeitos Cinematográficos

Quer transformar marcar um hábito ou tomar um comprimido em uma cena de ação? Abra **`/configuracoes`** e ative o card **"🎬 Efeitos Cinematográficos"** (ele vem **desativado por padrão**, como um bom Easter Egg!):

- **3 estilos visuais:**
  - **Temático:** confete em remédios e consultas, *Level Up* retrô nos hábitos, fogos ao bater 100%, gotas/folhas nas plantas e explosões gigantes nas contas/listas.
  - **Michael Bay Total 💥:** 6 estilos aleatórios de explosão em tela cheia com flash e rotação em toda conquista.
  - **Festa / Ano Novo Total 🎆:** alterna confete e fogos de artifício coloridos em tudo.
- **Arco Celestial Dia ↔ Noite ☀️🌙:** sprites pixel art de Sol e Lua, véu de céu e estrelas/faíscas solares ao alternar o tema.
- **Extras opcionais:** brilho pixel art no cursor ✨ (desktop `pointer: fine`), *screen shake* curto e efeitos sonoros 8-bit sintetizados localmente via **Web Audio API**.
- **Acessibilidade em primeiro lugar:** respeita `prefers-reduced-motion: reduce` automaticamente.
- **100% local:** preferência salva apenas no `localStorage` do dispositivo, com todos os sprites servidos localmente em `apps/web/public/effects/` (zero CDN externa).

---

## 🧠 Por baixo do capô (Engenharia de Verdade)

A apresentação é divertida, mas a arquitetura é levada bem a sério:

```mermaid
flowchart TB
    subgraph Monorepo["pnpm Monorepo"]
        Shared["packages/shared (Zod Schemas & Tipos)"]
        Web["apps/web (React 18 + Vite PWA + Tailwind + Recharts)"]
        API["apps/api (Fastify + Drizzle ORM + OpenAPI/Swagger)"]
        Web --> Shared
        API --> Shared
    end

    subgraph DataLayer["Dados & Migração (ADR-003)"]
        PG[("PostgreSQL 17 (postgres:17-alpine)")]
        Uploads["Volumes Persistentes de Mídia (uploads/)"]
        ETL["Pipeline ETL (SQLite -> PostgreSQL + SHA-256)"]
        API --> PG
        API --> Uploads
        ETL -.->|"Cutover"| PG
    end

    subgraph Environments["Docker Multi-Ambiente"]
        Dev["docker-compose.dev.yml (Hot-reload :5173 / :3333)"]
        Staging["docker-compose.staging.yml (Caddy :8080 + DB isolado)"]
        Prod["docker-compose.yml (Caddy :4242 + USER node + HEALTHCHECK)"]
    end

    subgraph CICD["CI/CD Zero-RCE & Auto-Deploy"]
        WF_CI["ci.yml (ubuntu-latest: arch check, build, Vitest)"]
        WF_Clean["cleanup-branch.yml (ubuntu-latest)"]
        WF_Rel["release-changelog.yml (ubuntu-latest: SemVer + CHANGELOG)"]
        WF_Deploy["deploy-prod.yml (ubuntu-latest, env: production)"]
        OpsRepo["Private Ops Repo (repository_dispatch -> Runner isolado)"]
        Systemd["systemd timer local (pull-based, custo zero)"]
        WF_CI -->|"push main + success"| WF_Deploy
        WF_Deploy -->|"OPS_DISPATCH_TOKEN"| OpsRepo
        Systemd -.->|"git fetch + deploy"| Prod
    end

    subgraph Tooling["Governança & Automação"]
        ADRs["docs/adrs/ (ADR-001 a ADR-003)"]
        Arch["scripts/check-architecture.mjs"]
        Backup["scripts/prod-backup-restore.mjs (Regra 3-2-1)"]
        Deploy["scripts/deploy-prod.mjs (Healthcheck + Auto-Rollback)"]
    end

    WF_CI -.-> Arch
    OpsRepo -.-> Deploy
    Deploy --> Backup
    Deploy --> Prod
```

### Destaques Técnicos
- **Fronteiras do monorepo auditadas em CI:** `pnpm check:architecture` verifica isolamento entre `packages/shared`, `apps/api` e `apps/web`, ausência de SDKs de nuvem/telemetria, isolamento multi-inquilino (`user_id`) e nomenclatura descritiva das migrações Drizzle.
- **PostgreSQL 17 + Drizzle ORM ([ADR-003](docs/adrs/003-migracao-postgresql.md)):** migrado de SQLite com pipeline ETL idempotente (`pnpm db:etl`) e validação por checksum SHA-256.
- **CI/CD Zero-RCE:** nenhum self-hosted runner acoplado ao repositório público! Todos os workflows públicos rodam em `ubuntu-latest` com `permissions:` mínimas, `environment: production` restrito à `main`, e deploy desacoplado via `repository_dispatch` para um repositório privado de ops (ou pull-based local via `systemd timer`).
- **Container Hardening:** `Dockerfile` multi-stage executando como usuário **non-root (`USER node`)** com `HEALTHCHECK` nativo e `docker-compose.yml` com credenciais **fail-fast** (`${POSTGRES_PASSWORD:?POSTGRES_PASSWORD is required}`).
- **Suíte de Testes:** **120 arquivos / 743 testes** automatizados passando em Vitest + Testing Library.
- **Backup 3-2-1 & Rollback Automático:** dumps binários do PostgreSQL (`pg_dump -Fc`) + pacote `uploads.tar.gz` com rotação e rollback automático caso o build ou `/api/health` falhem.

---

## 🛠️ Stack Principal

| Camada | Tecnologia |
| :--- | :--- |
| **Front-end** | React 18, TypeScript, Vite, VitePWA, Tailwind CSS (Claro/Escuro), TanStack Query, Recharts |
| **Back-end** | Fastify, TypeScript, Drizzle ORM, Swagger/OpenAPI (`/docs`), CORS restrito via `WEB_ORIGIN` |
| **Banco de Dados** | PostgreSQL 17 (`postgres:17-alpine`) |
| **Validação** | Schemas Zod & tipos compartilhados em `packages/shared` |
| **Testes** | Vitest + Testing Library + Coverage |
| **Infra & Rede** | Docker, Docker Compose, Caddy reverse proxy, Tailscale (MagicDNS) |
| **CI/CD** | GitHub Actions (`ubuntu-latest`), deploy desacoplado Zero-RCE & `systemd timer` local |

---

## 🚀 Como rodar em 3 minutos

### Pré-requisitos
- Node.js >= 22
- `pnpm` (`corepack enable` ou `npm i -g pnpm`)
- Docker e Docker Compose

### Desenvolvimento Local
```bash
git clone https://github.com/lennontsky/health-tracker.git
cd health-tracker
pnpm install
cp .env.example .env
pnpm db:up          # Sobe o PostgreSQL 17 de dev
pnpm db:migrate     # Aplica as migrações Drizzle
pnpm db:seed        # Opcional: popula perfis fictícios (editáveis em apps/api/src/db/seed.config.ts)
pnpm dev            # Web em :5173 e API/Swagger em :3333/docs
```

### Homologação Local (Staging — porta `8080`)
```bash
pnpm staging:up          # Compila e sobe staging com banco isolado
pnpm staging:sync-data   # Opcional: espelha o último backup de produção
pnpm staging:logs        # Acompanha os logs
pnpm staging:down        # Derruba os containers de staging
```

### Produção Local (Caddy — porta `4242`)
> **Importante:** em produção o `docker-compose.yml` exige um `POSTGRES_PASSWORD` forte definido explicitamente no `.env` (fail-fast).

```bash
pnpm prod:up       # Compila e sobe produção (USER node + HEALTHCHECK)
pnpm prod:deploy   # Atualiza main, faz backup, rebuild, healthcheck e rollback automático
pnpm prod:backup   # Gera dump PostgreSQL (.dump) + uploads.tar.gz (+ espelho 3-2-1 opcional)
pnpm prod:restore  # Restaura o backup mais recente + uploads
pnpm prod:down     # Para os containers de produção
```

---

## 📜 Scripts & Documentação

| Comando | O que faz |
| :--- | :--- |
| `pnpm check:architecture` | Audita fronteiras do monorepo, premissa local-first, `user_id` e migrações |
| `pnpm build` | Compila `packages/shared`, `apps/api` e `apps/web` |
| `pnpm test` | Executa a suíte Vitest com coverage |
| `pnpm db:etl` | Executa o pipeline ETL `SQLite -> PostgreSQL 17` |
| `pnpm release:changelog` | Calcula bump SemVer e atualiza o `CHANGELOG.md` |

- [Guia de Infraestrutura, Tailscale & Backup](docs/infra.md)
- [Guia de Deploy Zero-RCE (Private Ops Repo)](docs/guides/deploy-prod-runner.md)
- [Guia de Migração para Servidor Doméstico 24/7](docs/guides/home-server-migration.md)
- [ADRs (`docs/adrs/`)](docs/adrs/): [ADR-001](docs/adrs/001-filtro-global-subject.md) • [ADR-002](docs/adrs/002-calendario-e-sistema-de-tags.md) • [ADR-003](docs/adrs/003-migracao-postgresql.md)

---

## 🎨 Créditos & Assets Open Source

Todos os sprites e texturas visuais são **100% open-source** e servidos localmente em `apps/web/public/effects/` e `apps/web/public/boards/` (detalhes completos em [`effects/LICENSE.txt`](apps/web/public/effects/LICENSE.txt) e [`boards/LICENSE.txt`](apps/web/public/boards/LICENSE.txt)):

| Asset | Autor | Fonte | Licença |
| :--- | :--- | :--- | :--- |
| **Pixel Explosion (12 Frames)** | Joshua "JRob774" Robertson (`JROB774`) | [OpenGameArt](https://opengameart.org/content/pixel-explosion-12-frames) | CC-BY 3.0 |
| **2d Pixel Explosion (9 & 15 frames)** | Justin Dalessandro (`ColdOneK`) | [9 frames](https://opengameart.org/content/2d-pixel-explosion-9-frames) / [15 frames](https://opengameart.org/content/2d-pixel-explosion) | CC-BY 4.0 |
| **Pixel Explosion (15 frames)** | `CptDrunkBear` | [OpenGameArt](https://opengameart.org/content/pixel-explosion) | CC0 1.0 |
| **Explosion effects and more (03 & 21)** | `Soluna Software` | [OpenGameArt](https://opengameart.org/content/explosion-effects-and-more) | CC0 1.0 |
| **Confetti & Fireworks Spritesheets** | `jellyfizh` | [Confetti](https://opengameart.org/content/confetti-effect-spritesheet) / [Fireworks](https://opengameart.org/content/fireworks-effect-spritesheet) | CC0 1.0 |
| **Sun, Earth and Moon (`pixel-sun` & `pixel-moon`)** | `Umplix` | [OpenGameArt](https://opengameart.org/content/sun-earth-and-moon) | CC0 1.0 |
| **Hinoki Planks** | `Charlotte Baglioni` | [Poly Haven](https://polyhaven.com/a/hinoki_planks) | CC0 1.0 |
| **Raw Plank Wall** | `Dimitrios Savva` | [Poly Haven](https://polyhaven.com/a/raw_plank_wall) | CC0 1.0 |

*(Sons retrô sintetizados localmente em tempo real via Web Audio API — sem arquivos de áudio proprietários.)*

---

## 🌌 Universo Self-Hosted (Projetos Irmãos)

- 💸 **[finance-tracker](https://github.com/lennontsky/finance-tracker)** — *O spin-off financeiro onde cada boleto pago e cada meta batida recebe o tratamento pirotécnico devido.*
- 🤖 **[homelab-bot](https://github.com/lennontsky/homelab-bot)** — *O bot-mordomo 24/7 do servidor doméstico: monitora, alerta e executa comandos no homelab.*
- 🔎 **[tab-finder](https://github.com/lennontsky/tab-finder)** — *Porque ninguém merece procurar uma coisa importante no meio do caos.*

---

## 🛡️ Regras de Contribuição

- Siga **Conventional Commits** (`feat(modulo): ...`, `fix(modulo): ...`).
- Branches semânticas: `<tipo>/issue-<numero>/<nome-da-branch>`.
- Todo Pull Request para `main` deve referenciar sua issue (`Closes #<numero>`).
